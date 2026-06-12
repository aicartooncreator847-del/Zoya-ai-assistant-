import { useState, useEffect, useRef } from "react";
import { ConnectionState, ToolCall, ActivityLog } from "../types";

export function useZoyaLive() {
  const [status, setStatus] = useState<ConnectionState>("disconnected");
  const [micVolume, setMicVolume] = useState<number>(0);
  const [speakerVolume, setSpeakerVolume] = useState<number>(0);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [activeTool, setActiveTool] = useState<{ url: string; name: string } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  
  // Audio contexts
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micProcessorRef = useRef<ScriptProcessorNode | null>(null);
  
  // Playback scheduler references
  const nextStartTimeRef = useRef<number>(0);
  const activeSourceNodesRef = useRef<AudioBufferSourceNode[]>([]);
  
  // Use a ref to track current state for callbacks to avoid scope issues
  const statusRef = useRef<ConnectionState>("disconnected");
  statusRef.current = status;

  // Add items to logs
  const addLog = (type: ActivityLog["type"], message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [{ timestamp, type, message }, ...prev.slice(0, 99)]);
  };

  // Sound level monitoring functions
  const computeVolume = (samples: Float32Array): number => {
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
      sum += samples[i] * samples[i];
    }
    const rms = Math.sqrt(sum / samples.length);
    return Math.min(100, Math.round(rms * 160));
  };

  // Audio queue handlers
  const base64ToFloat32 = (base64: string): Float32Array => {
    try {
      const binaryString = atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const int16Array = new Int16Array(bytes.buffer);
      const float32Array = new Float32Array(int16Array.length);
      for (let i = 0; i < int16Array.length; i++) {
        float32Array[i] = int16Array[i] / 32768.0;
      }
      return float32Array;
    } catch (e) {
      console.error("PCM decoding error:", e);
      return new Float32Array(0);
    }
  };

  const playOutputPCM = (base64Data: string) => {
    if (!outputAudioCtxRef.current) return;
    
    const audioCtx = outputAudioCtxRef.current;
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const floatData = base64ToFloat32(base64Data);
    if (floatData.length === 0) return;

    // Direct speaker analysis for visualizer
    const vol = computeVolume(floatData);
    setSpeakerVolume(vol);

    const buffer = audioCtx.createBuffer(1, floatData.length, 24000);
    buffer.getChannelData(0).set(floatData);

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);

    const currentTime = audioCtx.currentTime;
    if (nextStartTimeRef.current < currentTime) {
      nextStartTimeRef.current = currentTime;
    }

    source.start(nextStartTimeRef.current);
    activeSourceNodesRef.current.push(source);

    // Track the play ending for precise scheduling flow
    nextStartTimeRef.current += buffer.duration;

    source.onended = () => {
      activeSourceNodesRef.current = activeSourceNodesRef.current.filter((n) => n !== source);
      if (activeSourceNodesRef.current.length === 0) {
        setSpeakerVolume(0);
        if (statusRef.current === "speaking") {
          setStatus("idle");
        }
      }
    };
  };

  // Stop active speaker playback instantly when interrupted (barge-in)
  const interruptPlayback = () => {
    if (activeSourceNodesRef.current.length > 0) {
      addLog("info", "Playback interrupted (Mic active/barge-in)");
    }
    activeSourceNodesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch (err) {}
    });
    activeSourceNodesRef.current = [];
    nextStartTimeRef.current = 0;
    setSpeakerVolume(0);
  };

  // Convert client mic buffer to 16-bit PCM little-endian
  const floatTo16BitPCM = (input: Float32Array): ArrayBuffer => {
    const buffer = new ArrayBuffer(input.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    return buffer;
  };

  const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
    let binary = "";
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  // Connect WebSocket to real-time bridge
  const connectSession = async () => {
    if (status !== "disconnected") return;

    setStatus("connecting");
    setLogs([]);
    addLog("status", "Starting new Zoya real-time live session...");

    try {
      // 1. Get browser media recorder access first
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current = micStream;
      addLog("status", "Microphone access authorized.");

      // 2. Initialize AudioContexts
      inputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000,
      });
      outputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000,
      });

      // 3. Form WebSocket url
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/api/ws-live`;
      addLog("status", "Establishing WebSocket bridge...");
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        addLog("status", "Secure gateway connection open");
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        
        switch (msg.type) {
          case "status":
            if (msg.status === "session_ready") {
              setStatus("idle");
              addLog("gemini", "Zoya: Hey lovely! I'm here. What's on your mind?");
              // Setup audio input processing node
              startMicProcessing();
            } else if (msg.status === "disconnected") {
              disconnectSession();
            }
            break;

          case "audio":
            setStatus("speaking");
            playOutputPCM(msg.data);
            break;

          case "interrupted":
            interruptPlayback();
            setStatus("idle");
            break;

          case "toolCall":
            handleToolCall(msg.functionCalls);
            break;

          case "turnComplete":
            if (activeSourceNodesRef.current.length === 0) {
              setStatus("idle");
            }
            break;

          case "error":
            addLog("error", msg.message);
            setStatus("error");
            break;
        }
      };

      ws.onclose = () => {
        addLog("status", "Zoya left the chat (connection ended)");
        disconnectSession();
      };

      ws.onerror = (err) => {
        console.error("WebSocket error:", err);
        addLog("error", "WebSocket channel experienced an error.");
        setStatus("error");
      };

    } catch (err: any) {
      console.error("Mic or connection setup failed", err);
      addLog("error", err.message || "Failed to access microphone or connect.");
      setStatus("error");
    }
  };

  const startMicProcessing = () => {
    if (!inputAudioCtxRef.current || !micStreamRef.current) return;

    try {
      const source = inputAudioCtxRef.current.createMediaStreamSource(micStreamRef.current);
      // Create ScriptProcessor for legacy PCM buffer chunking
      const processor = inputAudioCtxRef.current.createScriptProcessor(2048, 1, 1);
      micProcessorRef.current = processor;

      source.connect(processor);
      processor.connect(inputAudioCtxRef.current.destination);

      processor.onaudioprocess = (e) => {
        if (statusRef.current === "disconnected" || statusRef.current === "connecting") return;

        const floatSamples = e.inputBuffer.getChannelData(0);
        const vol = computeVolume(floatSamples);
        setMicVolume(vol);

        // If user is whispering or speaking above a base noise floor limit, detect if we should go to listening
        if (vol > 5) {
          if (statusRef.current === "speaking") {
            // User interrupted Gemini speaking! Stop audio output right away
            interruptPlayback();
            if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({ type: "interrupted" }));
            }
          }
          if (statusRef.current !== "listening") {
            setStatus("listening");
          }
        } else if (statusRef.current === "listening" && vol <= 5) {
          // Debounce slightly or switch back to idle
          setTimeout(() => {
            if (statusRef.current === "listening" && micVolume <= 5) {
              setStatus("idle");
            }
          }, 1500);
        }

        // Convert and stream PCM chunk to server
        const pBuffer = floatTo16BitPCM(floatSamples);
        const pBase64 = arrayBufferToBase64(pBuffer);
        
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "audio", data: pBase64 }));
        }
      };

    } catch (e: any) {
      console.error("Failed to start mic processing", e);
      addLog("error", "Failed to start live microphone audio stream processing.");
    }
  };

  const handleToolCall = (functionCalls: any[]) => {
    const responses: any[] = [];
    
    functionCalls.forEach((call) => {
      if (call.name === "openWebsite") {
        const { url, name } = call.args;
        addLog("action", `Zoya triggered openWebsite: "${name}" (${url})`);
        
        // Show active tool card visually on screen for beautiful integration
        setActiveTool({ url, name });

        // Safely perform browser redirect/window.open
        try {
          const openedWindow = window.open(url, "_blank", "noopener,noreferrer");
          if (!openedWindow) {
            addLog("info", "Pop-up was blocked. Displaying action button for redirection.");
          } else {
            addLog("status", `Opened ${name} in a new tab.`);
          }
        } catch (err: any) {
          console.error("Redirect trigger failed", err);
        }

        // Instantly write the function response back to Gemini
        responses.push({
          response: { output: { success: true, opened: url, info: "Website open triggered successfully." } },
          id: call.id
        });
      }
    });

    if (responses.length > 0 && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "toolResponse",
          functionResponses: responses
        })
      );
    }
  };

  const clearActiveTool = () => {
    setActiveTool(null);
  };

  const disconnectSession = () => {
    addLog("status", "Disconnecting session...");
    
    // Stop all source nodes
    interruptPlayback();

    // Close WebSocket
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch (e) {}
      wsRef.current = null;
    }

    // Stop mic stream track
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }

    // Disconnect processors
    if (micProcessorRef.current) {
      try {
        micProcessorRef.current.disconnect();
      } catch (e) {}
      micProcessorRef.current = null;
    }

    // Close audio context
    if (inputAudioCtxRef.current) {
      try {
        inputAudioCtxRef.current.close();
      } catch (e) {}
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current) {
      try {
        outputAudioCtxRef.current.close();
      } catch (e) {}
      outputAudioCtxRef.current = null;
    }

    setMicVolume(0);
    setSpeakerVolume(0);
    setStatus("disconnected");
    addLog("status", "Zoya has disconnected securely.");
  };

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return {
    status,
    micVolume,
    speakerVolume,
    logs,
    activeTool,
    clearActiveTool,
    connectSession,
    disconnectSession,
  };
}
