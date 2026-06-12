import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Power, 
  Mic, 
  MicOff, 
  Terminal, 
  ExternalLink, 
  Sparkles, 
  Volume2, 
  HelpCircle,
  X,
  VolumeX,
  Network,
  Cpu,
  Info
} from "lucide-react";
import { useZoyaLive } from "./hooks/useZoyaLive";

export default function App() {
  const {
    status,
    micVolume,
    speakerVolume,
    logs,
    activeTool,
    clearActiveTool,
    connectSession,
    disconnectSession,
  } = useZoyaLive();

  const [showConsole, setShowConsole] = useState<boolean>(false);
  const [showSassQuotes, setShowSassQuotes] = useState<boolean>(true);

  // Suggested conversational phrases
  const promptSuggestions = [
    { text: "Can you open YouTube for me?", icon: "🎥" },
    { text: "Zoya, open Wikipedia!", icon: "📖" },
    { text: "Tell me a sassy, flirty joke.", icon: "✨" },
    { text: "Open Google to search for cute kittens", icon: "🐱" }
  ];

  // Map state to human-readable label
  const getStatusLabel = () => {
    switch (status) {
      case "disconnected":
        return "Wake me up, darling...";
      case "connecting":
        return "Tuning neural frequencies...";
      case "idle":
        return "Go ahead, I'm listening...";
      case "listening":
        return "Hearing you...";
      case "speaking":
        return "Teasing back...";
      case "error":
        return "Neural interface crashed!";
      default:
        return "Standing by";
    }
  };

  // Compute heights for the speaking waveform visualization inside the glass core
  const barHeights = [
    Math.max(6, Math.min(60, speakerVolume * 0.75)),
    Math.max(10, Math.min(80, speakerVolume * 1.10)),
    Math.max(6, Math.min(50, speakerVolume * 0.55)),
    Math.max(14, Math.min(100, speakerVolume * 1.40)),
    Math.max(12, Math.min(90, speakerVolume * 1.20)),
    Math.max(6, Math.min(55, speakerVolume * 0.60)),
    Math.max(10, Math.min(75, speakerVolume * 1.00)),
    Math.max(5, Math.min(45, speakerVolume * 0.45)),
  ];

  return (
    <div 
      id="zoya-root-viewport" 
      className="relative flex flex-col justify-between w-full min-h-screen bg-[#050505] text-white p-6 md:p-8 overflow-hidden font-sans select-none"
    >
      {/* 1. Ambient Mesh Background Glows from Frosted Glass Theme */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-[#FF007F] opacity-[0.14] blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#4F46E5] opacity-[0.18] blur-[120px]" />
        <div className="absolute top-[30%] left-[40%] w-[40%] h-[40%] rounded-full bg-[#00D4FF] opacity-[0.08] blur-[100px]" />
        
        {/* Subtle decorative grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:48px_48px]" />
      </div>

      {/* Decorative vertical crosshairs line on left and right */}
      <div className="hidden lg:block absolute left-12 top-[50%] h-[1px] w-12 bg-white/20 z-10"></div>
      <div className="hidden lg:block absolute right-12 top-[50%] h-[1px] w-12 bg-white/20 z-10"></div>

      {/* Top Navigation Bar with Frosted Glass effect */}
      <nav id="zoya-app-header" className="relative z-20 w-full max-w-5xl mx-auto flex justify-between items-center py-4 px-6 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-md shadow-lg shadow-pink-500/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF007F] to-[#4F46E5] flex items-center justify-center shadow-lg shadow-pink-500/25">
            <span className="text-xl font-bold italic tracking-tighter">Z</span>
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight uppercase font-display">
              ZOYA<span className="text-[#FF007F]">.</span>
            </span>
            <p className="text-[9px] font-mono tracking-widest text-[#FF007F] font-bold uppercase">BY SHAJAHAN</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="backdrop-blur-md bg-white/5 border border-white/10 px-4 py-1.5 rounded-full flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${
              status === "disconnected" ? "bg-red-500" :
              status === "connecting" ? "bg-yellow-400 animate-pulse" :
              "bg-green-400 animate-pulse"
            }`} />
            <span className="text-[10px] font-semibold tracking-widest text-white/80 uppercase">
              {status === "disconnected" ? "Session Inactive" : "Gemini Live Active"}
            </span>
          </div>

          {/* Toggle Console Logs Drawer */}
          <button
            id="btn-toggle-console"
            onClick={() => setShowConsole(!showConsole)}
            aria-label="Toggle console drawer stream"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all bg-white/5 border border-white/10 ${
              showConsole 
                ? "bg-[#FF007F]/20 border-[#FF007F]/40 text-[#FF007F] shadow-[0_0_15px_rgba(255,0,127,0.3)]" 
                : "text-white/60 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Terminal size={16} />
          </button>
        </div>
      </nav>

      {/* Main Interface Content Area */}
      <main id="zoya-vocal-stage" className="relative z-10 flex-grow w-full max-w-4xl mx-auto flex flex-col items-center justify-center py-6 md:py-10">
        
        {/* Voice Status Label with light styled tracking */}
        <div className="mb-8 text-center">
          <p className="text-[#FF007F] font-bold tracking-[0.3em] uppercase text-[11px] mb-2 font-display">
            CURRENT STATE
          </p>
          <h2 className="text-3xl md:text-5xl font-light tracking-tight text-white/95 max-w-md mx-auto leading-tight transition-all">
            &ldquo;{getStatusLabel()}&rdquo;
          </h2>
        </div>

        {/* Central Interaction Core with Concentric Waveform Rings */}
        <div className="relative flex items-center justify-center w-80 h-80 my-2">
          
          {/* Aesthetic Waveform Rings from theme */}
          <div className="absolute w-[440px] h-[440px] border border-pink-500/10 rounded-full scale-100 pointer-events-none hidden md:block" />
          <div className="absolute w-[360px] h-[360px] border border-indigo-500/5 rounded-full pointer-events-none hidden md:block" />
          <div className="absolute w-[280px] h-[280px] border border-white/5 rounded-full pointer-events-none" />

          {/* Inner Glowing Core holding current session feedback */}
          <div className="relative w-64 h-64 rounded-full backdrop-blur-2xl bg-white/5 border border-white/15 flex items-center justify-center shadow-[0_0_80px_rgba(255,0,127,0.12)]">
            
            <AnimatePresence mode="wait">
              {/* 1. DISCONNECTED FLOW */}
              {status === "disconnected" && (
                <motion.div
                  key="core-disconnected"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute inset-0 flex flex-col justify-center items-center p-6 text-center"
                >
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={connectSession}
                    id="core-power-circle"
                    className="w-24 h-24 rounded-full bg-gradient-to-br from-[#FF007F] to-[#4F46E5] flex items-center justify-center text-white cursor-pointer shadow-lg shadow-pink-500/30"
                    aria-label="Wake Zoya"
                  >
                    <Power size={36} className="animate-pulse" />
                  </motion.button>
                  <p className="mt-3 text-[10px] font-mono tracking-widest text-[#FF007F] uppercase font-bold animate-pulse">WAKE ZOYA</p>
                </motion.div>
              )}

              {/* 2. CONNECTING FLOW */}
              {status === "connecting" && (
                <motion.div
                  key="core-connecting"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col justify-center items-center"
                >
                  <div className="w-14 h-14 rounded-full border-2 border-white/10 flex items-center justify-center relative">
                    <div className="w-8 h-8 rounded-full border-4 border-[#FF007F] border-t-transparent animate-spin" />
                  </div>
                  <p className="mt-3 text-[10px] font-mono tracking-widest text-indigo-400 uppercase">SYNCING CHANNEL</p>
                </motion.div>
              )}

              {/* 3. IDLE / CASUAL STANDBY FLOW */}
              {status === "idle" && (
                <motion.div
                  key="core-idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col justify-center items-center"
                >
                  <motion.div 
                    animate={{ scale: [1, 1.12, 1] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                    className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#FF007F]/10 to-indigo-500/10 flex items-center justify-center border border-white/10"
                  >
                    <Sparkles className="text-indigo-400 animate-pulse" size={24} />
                  </motion.div>
                  <p className="mt-4 text-[10px] font-mono tracking-widest text-white/50 uppercase">STANDBY</p>
                </motion.div>
              )}

              {/* 4. ACTIVE USER LISTENING FLOW */}
              {status === "listening" && (
                <motion.div
                  key="core-listening"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col justify-center items-center"
                >
                  <div className="relative">
                    <motion.div 
                      animate={{ scale: [1, 1.3, 1] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                      className="absolute inset-0 rounded-full border border-pink-400/30 w-16 h-16 -m-2"
                    />
                    <div className="w-12 h-12 rounded-full bg-[#FF007F]/20 border border-[#FF007F] flex items-center justify-center">
                      <Mic className="text-[#FF007F] animate-bounce" size={20} />
                    </div>
                  </div>
                  <p className="mt-4 text-[10px] font-mono tracking-widest text-[#FF007F] uppercase animate-pulse">REC STREAMING</p>
                </motion.div>
              )}

              {/* 5. ZOYA OUTWARD SPEAKING WITH VISUALIZER SPECTRUM */}
              {status === "speaking" && (
                <motion.div
                  key="core-speaking"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col justify-center items-center"
                >
                  {/* Dynamic Waveform Visualizer */}
                  <div className="flex items-center gap-1.5 h-16">
                    {barHeights.map((ht, idx) => (
                      <motion.div
                        key={`core-bar-${idx}`}
                        animate={{ height: ht }}
                        transition={{ type: "spring", stiffness: 300, damping: 20 }}
                        className={`w-1.5 rounded-full ${
                          idx % 2 === 0 ? "bg-[#FF007F]" : "bg-indigo-400"
                        } shadow-[0_0_12px_rgba(255,0,127,0.4)]`}
                      />
                    ))}
                  </div>
                  <p className="mt-4 text-[10px] font-mono tracking-widest text-pink-300 uppercase flex items-center gap-1">
                    <Volume2 size={10} className="animate-pulse" /> ZOYA SPEAKING
                  </p>
                </motion.div>
              )}

              {/* 6. SYSTEM ERROR STATE */}
              {status === "error" && (
                <motion.div
                  key="core-error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col justify-center items-center text-center p-4"
                >
                  <div className="w-12 h-12 rounded-full bg-red-950/40 border border-red-500 flex items-center justify-center text-red-400">
                    <VolumeX size={20} />
                  </div>
                  <p className="mt-3 text-[10px] font-mono tracking-widest text-red-400 uppercase">SYS_ERR_HALT</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Glowing neon dot at the bottom from the Frosted Glass specification */}
            <div className="absolute bottom-8 flex flex-col items-center">
              <div className={`w-1.5 h-1.5 rounded-full shadow-[0_0_10px_#ff007f] transition-colors duration-500 ${
                status === "disconnected" ? "bg-red-500 shadow-red-500" :
                status === "listening" ? "bg-cyan-400 shadow-cyan-400" :
                "bg-[#FF007F] shadow-[#ff007f]"
              }`} />
            </div>

          </div>
        </div>

        {/* Personality Hint Bar directly styled after the Design Spec */}
        <div className="mt-8 backdrop-blur-xl bg-white/5 border border-white/10 px-8 py-4 rounded-2xl flex items-center gap-4 w-full max-w-lg shadow-md shadow-black/40">
          <span className="text-xs font-bold uppercase tracking-widest text-[#FF007F] italic shrink-0">
            Zoya says:
          </span>
          <span className="text-xs md:text-sm text-white/80 italic font-light tracking-wide leading-relaxed">
            {status === "disconnected" && `"Try not to say anything too boring, darling. I have a low threshold for dullness."`}
            {status === "connecting" && `"I'm adjusting my sassy response circuits, sweetheart... hang in there."`}
            {status === "idle" && `"Go ahead, whisper me sweet code or demand things of me. Try to keep up with my wit."`}
            {status === "listening" && `"Mhmm... I'm listening very, very closely to what you're trying to say."`}
            {status === "speaking" && `"My answers are as flawless as I am. Better memorise every sound I make."`}
            {status === "error" && `"Ugh, some generic network packet threw a tantrum. Tap the trigger to reconnect!"`}
          </span>
        </div>

        {/* Suggestion Starter Phrases Overlay */}
        <AnimatePresence>
          {status === "idle" && showSassQuotes && (
            <motion.div
              id="suggestions-overlay"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-6 w-full max-w-lg px-4"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono tracking-widest text-white/30 uppercase flex items-center gap-1.5">
                  <HelpCircle size={11} /> SUGGESTED INTERACTIONS
                </span>
                <button 
                  onClick={() => setShowSassQuotes(false)} 
                  className="text-white/30 hover:text-white/60 p-1"
                  aria-label="Hide starters suggestions"
                >
                  <X size={12} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 w-full">
                {promptSuggestions.map((sug, i) => (
                  <div
                    key={`suggestion-${i}`}
                    className="bg-white/[0.02] border border-white/[0.04] p-3 rounded-xl text-left hover:bg-white/[0.06] transition-all cursor-help"
                  >
                    <div className="text-base mb-1">{sug.icon}</div>
                    <p className="text-[11px] text-white/75 leading-snug">💬 &ldquo;{sug.text}&rdquo;</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </main>

      {/* Floating Tool Activation Banner Overlay */}
      <AnimatePresence>
        {activeTool && (
          <motion.div
            id="active-tool-overlay"
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm bg-gradient-to-b from-[#1b1728] to-[#0c0a15] border-2 border-cyan-400 p-5 rounded-2xl shadow-[0_0_30px_rgba(6,182,212,0.30)] backdrop-blur-lg"
          >
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-2 text-cyan-400">
                <Sparkles size={16} />
                <h3 className="font-display font-semibold text-sm tracking-wide">Zoya Triggered website link</h3>
              </div>
              <button 
                onClick={clearActiveTool}
                className="text-white/40 hover:text-white/80 p-0.5 rounded"
                aria-label="Close tool banner"
              >
                <X size={14} />
              </button>
            </div>
            
            <p className="text-xs text-white/85 mb-4 font-sans leading-relaxed">
              Zoya executed <span className="font-mono text-cyan-300 font-bold">&rdquo;openWebsite&rdquo;</span> to redirect you to: <span className="text-cyan-200 underline">{activeTool.name}</span>.
            </p>

            <div className="flex gap-2">
              <a 
                href={activeTool.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-black py-2 px-3 rounded-lg text-xs font-bold font-sans transition-all shadow-[0_2px_8px_rgba(6,182,212,0.4)]"
              >
                Launch URL <ExternalLink size={12} />
              </a>
              <button 
                onClick={clearActiveTool}
                className="bg-white/10 hover:bg-white/15 px-3 py-2 rounded-lg text-xs font-medium text-white/80 transition-all"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tray of System Console Logs (Glassmorphism Drawer) */}
      <AnimatePresence>
        {showConsole && (
          <motion.div
            id="logs-shelf-drawer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "30%", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 z-40 bg-[#06050a]/90 border-t border-white/10 backdrop-blur-2xl flex flex-col p-4 shadow-[0_-12px_40px_rgba(0,0,0,0.9)] max-w-lg mx-auto rounded-t-3xl"
          >
            <div className="flex justify-between items-center pb-2 border-b border-white/[0.08] mb-3">
              <div className="flex items-center gap-2 text-white/50">
                <Terminal size={14} />
                <span className="text-[10px] font-mono tracking-widest uppercase">Zoya Live Gateway Log</span>
              </div>
              <button 
                onClick={() => setShowConsole(false)}
                className="text-white/40 hover:text-white/80 p-0.5 rounded-full"
                aria-label="Minimize console"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-2 font-mono text-[11px] select-text scrollbar-thin">
              {logs.length === 0 ? (
                <p className="text-white/20 italic text-center pt-8">No real-time voice packets exchanged yet.</p>
              ) : (
                logs.map((log, index) => (
                  <div key={`log-${index}`} className="flex items-start gap-2 leading-relaxed border-b border-white/[0.02] pb-1.5">
                    <span className="text-[9px] text-white/30 shrink-0">{log.timestamp}</span>
                    <span className={`shrink-0 text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                      log.type === "status" ? "bg-cyan-500/10 text-cyan-400" :
                      log.type === "action" ? "bg-purple-500/10 text-purple-300" :
                      log.type === "gemini" ? "bg-[#FF007F]/10 text-pink-300 font-sans" :
                      log.type === "error" ? "bg-red-500/10 text-red-400" :
                      "bg-white/5 text-white/50"
                    }`}>
                      {log.type}
                    </span>
                    <span className={`flex-1 text-white/70 ${log.type === "gemini" ? "text-pink-100 font-sans italic" : ""}`}>
                      {log.message}
                    </span>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Controls & Custom Peripherals indicators (Theme Specifications) */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center md:items-end gap-6 pt-6 mt-4 border-t border-white/[0.08]">
        
        {/* Left: Active Peripherals block */}
        <div className="flex flex-col gap-3 items-center md:items-start">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Active Peripherals</p>
          <div className="flex gap-3">
            
            {/* Peripheral 1: Web Logic tool execution status */}
            <div className="p-3 rounded-2xl backdrop-blur-md bg-white/5 border border-white/10 flex flex-col items-center gap-1.5 w-24">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <Network size={10} className="text-green-300" />
              </div>
              <span className="text-[9px] uppercase font-bold text-white/60 tracking-wider">Web Logic</span>
            </div>

            {/* Peripheral 2: Microphone & Speaker Audio stream IO status */}
            <div className={`p-3 rounded-2xl backdrop-blur-md border flex flex-col items-center gap-1.5 w-24 transition-all duration-300 ${
              status !== "disconnected" ? "bg-[#FF007F]/10 border-[#FF007F]/30" : "bg-white/5 border-white/10"
            }`}>
              <div className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${status !== "disconnected" ? "bg-[#FF007F]" : "bg-white/20"}`} />
                <Volume2 size={10} className="text-pink-300" />
              </div>
              <span className="text-[9px] uppercase font-bold text-white/60 tracking-wider">Voice IO</span>
            </div>

            {/* Peripheral 3: Gemini Intelligence Core */}
            <div className="p-3 rounded-2xl backdrop-blur-md bg-white/5 border border-white/10 flex flex-col items-center gap-1.5 w-24">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                <Cpu size={10} className="text-indigo-300" />
              </div>
              <span className="text-[9px] uppercase font-bold text-white/60 tracking-wider">Intelligence</span>
            </div>

          </div>
        </div>

        {/* Right: Master Control Switch & Duration Info */}
        <div className="flex items-center gap-6">
          
          <div className="text-center md:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 mb-1">ZOYA PROTOCOL</p>
            <p className="text-sm font-mono tracking-widest text-[#00D4FF]">SECURE REAL-TIME</p>
          </div>

          {/* Master trigger button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            id="btn-master-awake"
            onClick={status === "disconnected" ? connectSession : disconnectSession}
            className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all cursor-pointer ${
              status === "disconnected" 
                ? "bg-gradient-to-tr from-[#FF007F] to-[#4F46E5] text-white shadow-pink-500/20" 
                : "bg-white text-black hover:bg-white/90 shadow-white/10"
            }`}
            aria-label={status === "disconnected" ? "Wake Zoya" : "Turn off Zoya session"}
          >
            {status === "disconnected" ? (
              <Power size={24} />
            ) : (
              <X size={26} />
            )}
          </motion.button>

        </div>
      </footer>

    </div>
  );
}
