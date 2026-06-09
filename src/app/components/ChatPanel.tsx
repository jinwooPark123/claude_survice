"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Send, X, Bot, CheckCircle2, TrendingDown, TrendingUp } from "lucide-react";
import { WELCOME_MESSAGES } from "@/lib/personas";
import { fmt } from "@/lib/utils";

// ==========================================
// Interfaces (Props & Data)
// ==========================================
export interface Adjustment {
  category: string;
  newAmount: number;
  delta: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  adjustments?: Adjustment[];
  timestamp: Date;
}

export interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  persona: string;
  currentBudget: {
    category: string;
    amount: number;
  }[];
  income: number;
  onAdjust: (adjustments: { category: string; newAmount: number }[]) => void;
}

// ==========================================
// Utilities
// ==========================================
function generateId() {
  return Math.random().toString(36).substring(2, 11);
}

// ==========================================
// ChatPanel Component
// ==========================================
export default function ChatPanel({
  isOpen,
  onClose,
  persona,
  currentBudget,
  income,
  onAdjust,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 자동 스크롤
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          id: generateId(),
          role: "assistant",
          text: WELCOME_MESSAGES[persona] ?? `${persona} 담당관입니다. 이번 달 지출 내역을 확인했습니다. 질문이나 변명이 있으면 말씀해주세요.`,
          timestamp: new Date(),
        },
      ]);
    }
  }, [isOpen, persona, messages.length]);

  const handleSend = async () => {
    if (!inputValue.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: generateId(),
      role: "user",
      text: inputValue.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona,
          currentBudget,
          income,
          messages: messages.map(m => ({ role: m.role, text: m.text })),
          userMessage: userMsg.text,
        }),
      });

      if (!res.ok) throw new Error("Chat API error");
      const data = await res.json();

      const aiMsg: ChatMessage = {
        id: generateId(),
        role: "assistant",
        text: data.reply ?? "오류가 발생했습니다.",
        adjustments: data.adjustments?.map((a: { category: string; newAmount: number }) => ({
          ...a,
          delta: a.newAmount - (currentBudget.find(b => b.category === a.category)?.amount ?? 0),
        })),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [...prev, {
        id: generateId(),
        role: "assistant",
        text: "오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
        timestamp: new Date(),
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleApplyAdjustment = (adjustments: Adjustment[]) => {
    // 부모의 콜백 호출
    onAdjust(
      adjustments.map((a) => ({
        category: a.category,
        newAmount: a.newAmount,
      }))
    );
    // 피드백 메시지 추가
    setMessages((prev) => [
      ...prev,
      {
        id: generateId(),
        role: "assistant",
        text: "좋아, 예산이 성공적으로 강제 조정되었다. 다음 달엔 꼭 지켜라!",
        timestamp: new Date(),
      },
    ]);
  };

  // 패널 애니메이션 variants
  const panelVariants: Variants = {
    hidden: { x: "100%", opacity: 0 },
    visible: { x: 0, opacity: 1, transition: { type: "spring", stiffness: 300, damping: 30 } },
    exit: { x: "100%", opacity: 0, transition: { ease: "easeInOut", duration: 0.3 } },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* 백그라운드 오버레이 (모바일에서 유용) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          />

          {/* 메인 패널 */}
          <motion.div
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed top-0 right-0 h-full w-full sm:w-[400px] bg-[#0a0a0a]/95 border-l border-white/10 shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <header className="flex items-center justify-between p-4 border-b border-white/10 bg-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-neon-green/20 flex items-center justify-center border border-neon-green/50 neon-glow-green">
                  <Bot size={20} className="text-neon-green" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">{persona}</h3>
                  <div className="flex items-center gap-1 text-[10px] text-neon-green">
                    <span className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" />
                    Online
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div className="flex items-end gap-2 max-w-[85%]">
                    {msg.role === "assistant" && (
                      <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0 mb-1">
                        <Bot size={14} className="text-white/70" />
                      </div>
                    )}
                    <div
                      className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-md ${
                        msg.role === "user"
                          ? "bg-neon-blue/10 border border-neon-blue/20 text-white rounded-br-none neon-glow-blue"
                          : "bg-white/10 border border-white/5 text-white/90 rounded-bl-none"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>

                  {/* Adjustments Card */}
                  {msg.role === "assistant" && msg.adjustments && msg.adjustments.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-3 ml-10 w-[85%] bg-black/60 border border-white/10 rounded-xl p-4 shadow-lg relative overflow-hidden"
                    >
                      <div className="absolute top-0 left-0 w-1 h-full bg-neon-green" />
                      <h4 className="text-xs font-semibold text-white/70 mb-3 flex items-center gap-1">
                        <CheckCircle2 size={14} className="text-neon-green" />
                        AI 예산 조정 제안
                      </h4>
                      <div className="space-y-2 mb-4">
                        {msg.adjustments.map((adj, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between text-sm bg-white/5 p-2 rounded-lg"
                          >
                            <span className="text-white/80">{adj.category}</span>
                            <div className="flex items-center gap-2 font-mono">
                              <span className="text-white font-bold">
                                {fmt(adj.newAmount)}원
                              </span>
                              {adj.delta < 0 ? (
                                <span className="flex items-center text-xs text-neon-green">
                                  <TrendingDown size={12} className="mr-0.5" />
                                  {fmt(Math.abs(adj.delta))}
                                </span>
                              ) : adj.delta > 0 ? (
                                <span className="flex items-center text-xs text-neon-red">
                                  <TrendingUp size={12} className="mr-0.5" />
                                  {fmt(adj.delta)}
                                </span>
                              ) : (
                                <span className="text-xs text-white/40">-</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() => handleApplyAdjustment(msg.adjustments!)}
                        className="w-full py-2.5 bg-neon-green/20 hover:bg-neon-green border border-neon-green/50 hover:border-neon-green text-neon-green hover:text-black font-bold text-sm rounded-lg transition-all duration-300 shadow-[0_0_10px_rgba(57,255,20,0.1)] hover:shadow-[0_0_20px_rgba(57,255,20,0.4)]"
                      >
                        적용하기
                      </button>
                    </motion.div>
                  )}
                </div>
              ))}

              {/* Typing Indicator */}
              {isTyping && (
                <div className="flex items-end gap-2">
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0 mb-1">
                    <Bot size={14} className="text-white/70" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/5 rounded-bl-none flex items-center gap-1.5">
                    <motion.div
                      animate={{ y: [0, -5, 0] }}
                      transition={{ repeat: Infinity, duration: 0.6, ease: "easeInOut", delay: 0 }}
                      className="w-1.5 h-1.5 bg-white/50 rounded-full"
                    />
                    <motion.div
                      animate={{ y: [0, -5, 0] }}
                      transition={{ repeat: Infinity, duration: 0.6, ease: "easeInOut", delay: 0.15 }}
                      className="w-1.5 h-1.5 bg-white/50 rounded-full"
                    />
                    <motion.div
                      animate={{ y: [0, -5, 0] }}
                      transition={{ repeat: Infinity, duration: 0.6, ease: "easeInOut", delay: 0.3 }}
                      className="w-1.5 h-1.5 bg-white/50 rounded-full"
                    />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-white/10 bg-[#0a0a0a]/95 backdrop-blur-md">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="담당관에게 변명하기..."
                  className="w-full bg-white/5 border border-white/10 rounded-full py-3 pl-4 pr-12 text-sm text-white focus:outline-none focus:border-neon-green/50 focus:ring-1 focus:ring-neon-green/50 transition-all placeholder:text-white/30"
                />
                <button
                  onClick={handleSend}
                  disabled={!inputValue.trim() || isTyping}
                  className="absolute right-2 p-2 bg-neon-green text-black rounded-full hover:bg-[#2ae00e] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-[0_0_10px_rgba(57,255,20,0.3)]"
                >
                  <Send size={16} className="ml-0.5" />
                </button>
              </div>
              <p className="text-center text-[10px] text-white/30 mt-2 font-mono">
                Powered by Claude
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
