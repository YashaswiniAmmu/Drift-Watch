import { useState, useEffect, useRef } from "react";
import { C } from "../constants";
import { callAI } from "../ai";
import { Btn, Spinner } from "./UI";
import { Send, X, Bot, User, Sparkles } from "lucide-react";

export function AIChatbot({ user, subject, teacherOnLeave, onClose, isOpen }: any) {
  const [msgs, setMsgs] = useState([
    { 
      role: "assistant", 
      content: `Hi ${user.name}! 👋 I'm your AI learning tutor for **${subject || "all subjects"}**. ${teacherOnLeave ? "Your teacher is on leave today — I'm here to help!" : "" } Ask me anything!` 
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [msgs]);

  if (!isOpen) return null;

  async function send() {
    if (!input.trim() || loading) return;
    const um = { role: "user", content: input };
    setMsgs(m => [...m, um]); 
    setInput(""); 
    setLoading(true);
    
    try {
      const reply = await callAI(
        [...msgs, um].slice(-10),
        `You are DriftWatch AI Tutor helping student "${user.name}" with ${subject || "their studies"}. ${teacherOnLeave ? "Teacher is on leave — you are the primary instructor today." : "" } Be clear, encouraging, and concise. Use examples. Format your response with markdown if needed.`
      );
      setMsgs(m => [...m, { role: "assistant", content: reply }]);
    } catch (err) {
      setMsgs(m => [...m, { role: "assistant", content: "I'm sorry, I encountered an error. Please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="w-full max-w-lg h-[600px] bg-[#141417] border border-[#232328] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#232328] bg-[#1C1C1E] flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-12 h-12 bg-gradient-to-br from-[#007AFF] to-[#5856D6] rounded-2xl flex items-center justify-center text-white shadow-lg shadow-[#007AFF]30">
                <Bot size={28} />
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#34C759] border-4 border-[#1C1C1E] rounded-full"></div>
            </div>
            <div>
              <div className="font-black text-base tracking-tight">DriftWatch AI Tutor</div>
              <div className="flex items-center gap-1.5">
                <div className="text-[10px] font-black text-[#34C759] uppercase tracking-widest">Active Assistant</div>
              </div>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="flex items-center gap-2 px-3 py-2 bg-[#FF3B30]10 hover:bg-[#FF3B30]20 rounded-xl text-[#FF3B30] transition-all group border border-[#FF3B30]20"
          >
            <span className="text-[10px] font-black uppercase tracking-widest">Close</span>
            <X size={18} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {msgs.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                m.role === "user" ? "bg-[#2C2C2E] text-white" : "bg-[#007AFF] text-white"
              }`}>
                {m.role === "user" ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                m.role === "user" 
                  ? "bg-[#007AFF] text-white rounded-tr-none" 
                  : "bg-[#1C1C1E] border border-[#2C2C2E] text-[#E5E5EA] rounded-tl-none"
              }`}>
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#007AFF] text-white flex items-center justify-center">
                <Bot size={16} />
              </div>
              <div className="bg-[#1C1C1E] border border-[#2C2C2E] px-4 py-3 rounded-2xl rounded-tl-none">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-[#8E8E93] rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-[#8E8E93] rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-[#8E8E93] rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={scrollRef} />
        </div>

        {/* Suggestions */}
        <div className="px-6 py-3 flex gap-2 overflow-x-auto no-scrollbar border-t border-[#232328]">
          {["Explain concept drift", "How to improve scores?", "Quiz me on Physics", "Study tips"].map(s => (
            <button 
              key={s}
              onClick={() => setInput(s)}
              className="px-3 py-1.5 rounded-full bg-[#1C1C1E] border border-[#2C2C2E] text-[10px] font-bold text-[#8E8E93] hover:text-white hover:border-[#007AFF] transition-all whitespace-nowrap"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="p-6 pt-0">
          <div className="relative">
            <input 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && send()}
              placeholder="Ask your AI tutor anything..."
              className="w-full bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl py-4 pl-5 pr-14 text-sm focus:outline-none focus:border-[#007AFF] transition-all placeholder:text-[#48484A]"
            />
            <button 
              onClick={send}
              disabled={!input.trim() || loading}
              className="absolute right-2 top-2 bottom-2 w-10 bg-[#007AFF] text-white rounded-xl flex items-center justify-center hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 transition-all"
            >
              <Send size={18} />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] font-bold text-[#48484A] uppercase tracking-widest">
            <Sparkles size={10} />
            Powered by Gemini AI
          </div>
        </div>
      </div>
    </div>
  );
}
