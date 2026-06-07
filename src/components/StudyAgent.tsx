import React, { useState, useEffect, useRef } from "react";
import { 
  Send, Sparkles, Globe, Paperclip, Terminal, BookOpen, Clock, 
  CornerDownLeft, ShieldCheck, AlertCircle, RefreshCw, Lock, Unlock 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Message, ChatSession } from "../types";

interface StudyAgentProps {
  customPrompt: string;
  setCustomPrompt: (prompt: string) => void;
  gainPoints: (points: number) => void;
  onLogActivity: (type: string, title: string, details?: string) => void;
}

export default function StudyAgent({
  customPrompt,
  setCustomPrompt,
  gainPoints,
  onLogActivity,
}: StudyAgentProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "ai",
      content: "Hello! I am your personal **AI Scholar Tutor**, synchronized with the latest syllabus materials. How can I assist you with your revision modules today?",
      timestamp: new Date().toISOString()
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [useSearchGrounding, setUseSearchGrounding] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [fileAttached, setFileAttached] = useState<string | null>(null);
  
  const [activePersona, setActivePersona] = useState<"default" | "socratic">("default");
  const [isSocraticUnlocked, setIsSocraticUnlocked] = useState(false);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cachedUnlocked = localStorage.getItem("unlocked_rewards_cache");
    if (cachedUnlocked) {
      try {
        const list = JSON.parse(cachedUnlocked);
        if (list.includes("persona_socratic")) {
          setIsSocraticUnlocked(true);
        }
      } catch (e) {
        console.warn("Could not parse rewards cache:", e);
      }
    }
  }, []);

  useEffect(() => {
    // If a custom prompt was set from the dashboard or search overlay, capture it
    if (customPrompt) {
      setInputMessage(customPrompt);
      setCustomPrompt("");
    }
  }, [customPrompt, setCustomPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const handleSend = async (textToSend: string = inputMessage) => {
    if (!textToSend.trim() && !fileAttached) return;

    const userMsgText = fileAttached 
      ? `[File Attached: ${fileAttached}]\n${textToSend}` 
      : textToSend;

    const userMessage: Message = {
      id: Math.random().toString(36).substring(7),
      sender: "user",
      content: userMsgText,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setFileAttached(null);
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsgText,
          history: messages.slice(-8), // Send context window of last 8 messages
          useGrounding: useSearchGrounding,
          persona: activePersona
        })
      });

      if (!response.ok) {
        throw new Error("Tutor communications offline.");
      }

      const data = await response.json();
      
      const aiMessage: Message = {
        id: Math.random().toString(36).substring(7),
        sender: "ai",
        content: data.content,
        timestamp: new Date().toISOString(),
        groundingSources: data.groundingSources || []
      };

      setMessages(prev => [...prev, aiMessage]);
      gainPoints(20); // Gain XP for asking tutor questions!
      onLogActivity("chat", `Asked: "${textToSend.substring(0, 30)}..."`, "Gained 20 XP");
    } catch (err: any) {
      console.error(err);
      const errorMsg: Message = {
        id: Math.random().toString(36).substring(7),
        sender: "system",
        content: "Error: Unstable gateway. Running offline diagnostic simulation.",
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSuggestClick = (prompt: string) => {
    setInputMessage(prompt);
  };

  const handleAttachFile = () => {
    // Simulative syllabus file selection
    const mockFiles = ["Lecture_Notes_Quantum_Mechanics.pdf", "Diagnostic_Computer_Science_Algorithm.txt", "Art_Renaissance_Revision.docx"];
    const chosen = mockFiles[Math.floor(Math.random() * mockFiles.length)];
    setFileAttached(chosen);
  };

  const suggestPrompts = [
    "List the major steps of standard QuickSort algorithm",
    "What is quantum entanglement in simple terms?",
    "Review Renaissance frescoes oil paint attributes",
    "How does the Krebs cycle synthesize ATP?"
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 h-[calc(100vh-12rem)] min-h-[500px]">
      
      {/* Messages Feed Viewport (Left Columns) */}
      <div className="lg:col-span-3 flex flex-col glass-card overflow-hidden h-full">
        
        {/* Tutor Stream Header */}
        <div className="flex items-center justify-between border-b border-gray-200/40 px-6 py-4 dark:border-white/10 bg-white/30 dark:bg-white/5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 text-white font-bold shadow-lg shadow-blue-500/20">
                T
              </div>
              <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#050507]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Active AI Scholar Tutor</h3>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1 font-semibold">
                <ShieldCheck className="h-3 w-3 text-emerald-500" />
                Gemini Pro Active Classmate
              </p>
            </div>
          </div>
          
          <button 
            onClick={() => setMessages(prev => [prev[0]])}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-gray-500 hover:text-gray-900 hover:bg-white/20 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/5 transition-colors border border-gray-200/45 dark:border-white/10"
          >
            <RefreshCw className="h-3 w-3" />
            Clear Chat
          </button>
        </div>

        {/* Scrollable messages zone */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.sender === "user";
            const isSys = msg.sender === "system";
            
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${isUser ? "ml-auto flex-row-reverse" : ""}`}
              >
                {!isUser && !isSys && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-xs font-bold text-indigo-600">
                    AI
                  </div>
                )}
                
                <div
                  className={`rounded-2xl px-4 py-3 text-sm ${
                    isUser
                      ? "bg-gradient-to-tr from-blue-600 to-purple-600 text-white rounded-tr-none shadow-lg shadow-blue-500/10"
                      : isSys
                      ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20 backdrop-blur-xs flex items-center gap-2"
                      : "bg-white/60 text-gray-800 dark:bg-white/5 dark:text-gray-200 rounded-tl-none border border-gray-205/50 dark:border-white/10 backdrop-blur-xs"
                  }`}
                >
                  {isSys && <AlertCircle className="h-4 w-4 shrink-0" />}
                  
                  {/* Markdown or pure text format */}
                  <div className="prose prose-sm dark:prose-invert leading-relaxed max-w-none">
                    {msg.content.split("\n\n").map((para, pIdx) => {
                      return (
                        <p key={pIdx}>
                          {para.split("**").map((text, tIdx) => {
                            if (tIdx % 2 !== 0) {
                              return <strong key={tIdx} className="font-extrabold text-indigo-600 dark:text-indigo-400">{text}</strong>;
                            }
                            return text;
                          })}
                        </p>
                      );
                    })}
                  </div>

                  {/* Rendering Google Search Grounding Sources */}
                  {!isUser && msg.groundingSources && msg.groundingSources.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200/40 dark:border-white/10 space-y-1.5">
                      <span className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider text-blue-600 dark:text-blue-400 font-mono">
                        <Globe className="h-3.5 w-3.5 animate-spin-slow" />
                        Search Grounding facts:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.groundingSources.map((source, sIdx) => (
                          <a
                            key={sIdx}
                            href={source.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            referrerPolicy="no-referrer"
                            className="inline-flex items-center gap-1 rounded bg-blue-500/10 hover:bg-blue-500/20 dark:bg-white/10 dark:hover:bg-white/20 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300 transition-colors"
                          >
                            {source.title.length > 20 ? source.title.substring(0, 20) + "..." : source.title}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isSending && (
            <div className="flex gap-3 max-w-[80%]">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-xs font-bold text-indigo-600 animate-spin">
                <RefreshCw className="h-4 w-4" />
              </div>
              <div className="rounded-2xl px-4 py-3 text-sm bg-gray-50 text-gray-500 dark:bg-gray-850 dark:text-gray-400 rounded-tl-none animate-pulse">
                AI Scholar is synthesizing response using search facts...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Textbox Area */}
        <div className="border-t border-gray-200/40 p-4 dark:border-white/10 bg-white/20 dark:bg-black/10 backdrop-blur-md">
          {fileAttached && (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-blue-500/10 py-2 px-3 text-xs text-blue-750 dark:text-blue-300 border border-blue-500/25">
              <span className="flex items-center gap-1.5 font-bold">
                <Paperclip className="h-3.5 w-3.5" />
                Attached: {fileAttached}
              </span>
              <button 
                onClick={() => setFileAttached(null)}
                className="text-gray-400 hover:text-gray-650 dark:hover:text-white"
              >
                ✕
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={handleAttachFile}
              id="chat-attach-btn"
              title="Attach study papers"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200/50 text-gray-500 bg-white/40 hover:bg-white/80 dark:border-white/10 dark:text-gray-400 dark:bg-white/5 dark:hover:bg-white/10 transition-colors shrink-0"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isSending) handleSend();
              }}
              placeholder="Ask academic topics, explain equations, or discuss details..."
              className="glass-input h-11 px-4 text-xs"
            />

            <button
              id="chat-send-btn"
              onClick={() => handleSend()}
              disabled={isSending || (!inputMessage.trim() && !fileAttached)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25 hover:scale-105 active:scale-95 disabled:hover:scale-100 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>

      </div>

      {/* Tutor Configurations Panel (Right Rail Column) */}
      <div className="space-y-6 lg:h-full lg:overflow-y-auto">
        
        {/* Tutor Persona Selector */}
        <div className="glass-card p-5 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-405 dark:text-gray-500">
            Active Tutor Persona
          </h4>
          <p className="text-[10px] text-gray-400 mt-1 leading-normal">
            Choose the pedagogy style for tutor responses:
          </p>

          <div className="mt-4 space-y-3 text-left">
            {/* Persona 1: Default */}
            <button
              onClick={() => setActivePersona("default")}
              className={`w-full text-left p-3 rounded-xl border transition-all text-xs flex items-center justify-between cursor-pointer ${
                activePersona === "default"
                  ? "bg-blue-500/10 border-blue-500/30 text-blue-900 dark:text-blue-300 font-bold"
                  : "bg-white/40 border-gray-205 hover:bg-white/80 dark:bg-white/5 dark:border-white/5 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300"
              }`}
            >
              <div>
                <span className="block font-bold">Standard Scholar AI</span>
                <span className="text-[9px] text-gray-400 font-normal">Direct, informative explanations</span>
              </div>
              <Unlock className="h-3.5 w-3.5 text-blue-500 shrink-0" />
            </button>

            {/* Persona 2: Socratic */}
            <button
              onClick={() => {
                if (isSocraticUnlocked) {
                  setActivePersona("socratic");
                }
              }}
              disabled={!isSocraticUnlocked}
              className={`w-full text-left p-3 rounded-xl border transition-all text-xs flex items-center justify-between ${
                isSocraticUnlocked
                  ? activePersona === "socratic"
                    ? "bg-purple-500/10 border-purple-500/30 text-purple-905 dark:text-purple-300 font-bold cursor-pointer"
                    : "bg-white/40 border-gray-205 hover:bg-white/80 dark:bg-white/5 dark:border-white/5 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300 cursor-pointer"
                  : "bg-gray-100/50 border-transparent dark:bg-white/[0.02] dark:border-transparent text-gray-400 dark:text-gray-500 cursor-not-allowed"
              }`}
            >
              <div>
                <span className="block font-bold flex items-center gap-1.5 text-gray-800 dark:text-slate-200">
                  Socratic Coach
                  {!isSocraticUnlocked && <span className="text-[8px] bg-amber-500/15 text-amber-600 border border-amber-500/20 px-1 py-0.2 rounded font-mono uppercase font-black tracking-wide leading-none">100 XP</span>}
                </span>
                <span className="text-[9px] text-gray-400 font-normal">Coaches you with interactive questioning prompts</span>
              </div>
              {isSocraticUnlocked ? (
                <Unlock className="h-3.5 w-3.5 text-purple-500 shrink-0" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-gray-400 dark:text-gray-600 shrink-0" />
              )}
            </button>

            {!isSocraticUnlocked && (
              <p className="text-[9px] text-slate-450 font-medium italic mt-1 text-center">
                🔒 Purchase Socratic style inside the Rewards Store!
              </p>
            )}
          </div>
        </div>

        {/* Grounding Toggle Container */}
        <div className="glass-card p-5 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Augmentation Engine
          </h4>
          
          <div className="mt-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-blue-500" />
                <div>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 block">Web Grounding</span>
                  <span className="text-[10px] text-gray-400 font-mono">Real-time fact checks</span>
                </div>
              </div>
              <button
                id="search-grounding-toggle"
                onClick={() => setUseSearchGrounding(!useSearchGrounding)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                  useSearchGrounding ? "bg-blue-600 dark:bg-blue-500" : "bg-gray-200 dark:bg-gray-800"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    useSearchGrounding ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="rounded-xl bg-blue-550/10 border border-blue-500/20 p-3 text-[10px] text-blue-900 dark:bg-blue-950/20 dark:text-blue-300">
              <p className="font-bold leading-relaxed">
                When Web Grounding is active, Gemini queries live facts using Google Search, helping avoid hallucinated revision tips.
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Contextual suggestions list */}
        <div className="glass-card p-5 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Contextual suggestions
          </h4>
          <p className="text-[10px] text-gray-400 mt-1 leading-normal">
            Suggested revision questions to review with your tutor:
          </p>
          
          <div className="mt-4 space-y-2">
            {suggestPrompts.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestClick(prompt)}
                className="w-full text-left p-2.5 text-[11px] font-bold text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 border border-gray-250/30 rounded-xl bg-white/40 hover:bg-white/80 dark:bg-white/5 dark:hover:bg-white/10 glass-card-interactive transition-all"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
