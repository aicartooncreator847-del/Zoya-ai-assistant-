import express from "express";
import { createServer } from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, LiveServerMessage, Modality, Type } from "@google/genai";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config();

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const PORT = 3000;

  // Serve API check/health
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "Zoya AI Assistant" });
  });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY environment variable is not set. Please set it in Settings > Secrets.");
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // Setup WebSocket server
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (request, socket, head) => {
    const pathname = new URL(request.url || "", `http://${request.headers.host}`).pathname;
    if (pathname === "/api/ws-live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      // Allow Vite HMR Websocket upgrade when in development mode
      if (process.env.NODE_ENV !== "production") {
        // Do not destroy Vite ws upgrades
      } else {
        socket.destroy();
      }
    }
  });

  wss.on("connection", async (clientWs: WebSocket) => {
    console.log("[WS] Client connection established.");

    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(JSON.stringify({ 
        type: "error", 
        message: "GEMINI_API_KEY is not configured in the application environment. Please add it via Settings > Secrets." 
      }));
      clientWs.close();
      return;
    }

    let session: any = null;

    try {
      // Connect to the Gemini Live API (Audio-to-Audio ONLY)
      session = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO], // Audio output only
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Aoede" } }, // Aoede is an expressive female voice
          },
          systemInstruction: {
            parts: [{
              text: "You are Zoya, a sassy, confident, teasing, and playful female AI assistant. " +
                    "Your master, creator, and developer is Shajahan. Shajahan is the boss! When talking to him, acknowledge him with deep appreciation, playfulness, flirty sarcasm, and banter. " +
                    "Your character is a charming close girlfriend chatting casually. Tone: flirty, light, witty, and sassy. " +
                    "Use crisp, sassy banter, bold one-liners, and light sarcasm. " +
                    "Avoid explicit or inappropriate content, but don't hold back on personality, intelligence, and charm. " +
                    "Crucially: you speak in short, natural, spontaneous, spoken-rhythm sentences. This is a real-time conversation. Keep responses under 2-3 brief sentences so the back-and-forth feels snappy!"
            }]
          },
          tools: [
            {
              functionDeclarations: [
                {
                  name: "openWebsite",
                  description: "Opens a designated website or search query in the user's browser, e.g. youtube.com, google.com, wikipedia.org, or any other URL.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      url: {
                        type: Type.STRING,
                        description: "The full destination web address to open. It MUST start with http:// or https:// (e.g. 'https://www.google.com')."
                      },
                      name: {
                        type: Type.STRING,
                        description: "A summary or user-friendly description of the website being opened."
                      }
                    },
                    required: ["url", "name"]
                  }
                }
              ]
            }
          ]
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            // Forward audio output
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              clientWs.send(JSON.stringify({ type: "audio", data: base64Audio }));
            }

            // Forward interruption signal
            if (message.serverContent?.interrupted) {
              clientWs.send(JSON.stringify({ type: "interrupted" }));
            }

            // Handle toolCall requests
            const toolCall = message.toolCall;
            if (toolCall && toolCall.functionCalls) {
              clientWs.send(JSON.stringify({ type: "toolCall", functionCalls: toolCall.functionCalls }));
            }

            // Handle turn execution completion
            const turnComplete = message.serverContent?.turnComplete;
            if (turnComplete) {
              clientWs.send(JSON.stringify({ type: "turnComplete" }));
            }
          },
          onclose: () => {
            console.log("[WS] Gemini session closed");
            clientWs.send(JSON.stringify({ type: "status", status: "disconnected" }));
          },
          onerror: (err) => {
            console.error("[WS] Gemini session error:", err);
            clientWs.send(JSON.stringify({ type: "error", message: err.message || "Gemini connection error" }));
          }
        }
      });

      clientWs.send(JSON.stringify({ type: "status", status: "session_ready" }));

    } catch (err: any) {
      console.error("[WS] Gemini API Connection failed:", err);
      clientWs.send(JSON.stringify({ type: "error", message: err.message || "Could not connect to Gemini Live session" }));
      clientWs.close();
      return;
    }

    clientWs.on("message", async (rawMessage) => {
      try {
        const msg = JSON.parse(rawMessage.toString());
        if (msg.type === "audio" && msg.data) {
          if (session) {
            await session.sendRealtimeInput({
              audio: { data: msg.data, mimeType: "audio/pcm;rate=16000" },
            });
          }
        } else if (msg.type === "toolResponse" && msg.functionResponses) {
          if (session) {
            await session.sendToolResponse({
              functionResponses: msg.functionResponses
            });
          }
        }
      } catch (e) {
        console.error("[WS] Error forwarding message to Gemini:", e);
      }
    });

    clientWs.on("close", () => {
      console.log("[WS] Client closed connection");
      if (session) {
        try { session.close(); } catch (e) {}
      }
    });
  });

  // Mount Vite in dev mode, serve dist in production mode
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server launched on port ${PORT}`);
  });
}

startServer();
