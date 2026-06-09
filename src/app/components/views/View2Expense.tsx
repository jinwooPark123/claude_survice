"use client";

import React, { useState, useRef } from "react";
import { motion } from "framer-motion";
import {
  Upload,
  Sparkles,
  AlertTriangle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import NumInput from "@/app/components/NumInput";
import type { ExpenseItem } from "@/lib/types";
import { fmt } from "@/lib/utils";
import { pageVariants, PERSONAS } from "@/lib/constants";

export default function View2Expense({
  expenditure,
  setExpenditure,
  selectedPersona,
  setSelectedPersona,
  excuse,
  setExcuse,
  isAnalyzing,
  analyzeError,
  onStartAnalysis,
  onPrev,
}: {
  expenditure: ExpenseItem[];
  setExpenditure: (v: ExpenseItem[]) => void;
  selectedPersona: string;
  setSelectedPersona: (v: string) => void;
  excuse: string;
  setExcuse: (v: string) => void;
  isAnalyzing: boolean;
  analyzeError: string;
  onStartAnalysis: () => void;
  onPrev: () => void;
}) {
  const [isParsingImages, setIsParsingImages] = useState(false);
  const [parseError, setParseError] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [sourceMonth, setSourceMonth] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files);
    }
  };

  const updateExpense = (idx: number, amount: number) => {
    setExpenditure(
      expenditure.map((e, i) => (i === idx ? { ...e, amount } : e))
    );
  };

  const handleFileChange = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const selected = Array.from(files).slice(0, 5);
    setUploadedFiles(selected);
    setParseError("");
    setSourceMonth(null);
    setIsParsingImages(true);

    try {
      const formData = new FormData();
      selected.forEach((f) => formData.append("files", f));
      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        if (err.error === "PARSE_FAILED") {
          setParseError(
            err.message ?? "자동 파싱에 실패했습니다. 직접 입력해주세요."
          );
        } else if (err.error === "QUOTA_EXCEEDED") {
          setParseError(
            "AI 분석 한도 초과: 잠시 후 다시 시도하거나, 아래에서 직접 입력해주세요."
          );
        } else {
          throw new Error(err.message ?? "파싱 오류");
        }
        return;
      }

      const data = await res.json();
      if (data.parsed) {
        setExpenditure(
          data.parsed.map(
            (p: { category: string; amount: number; type: "생존" | "사치성" }) => ({
              category: p.category,
              amount: p.amount,
              type: p.type,
            })
          )
        );
        if (data.sourceMonth) setSourceMonth(data.sourceMonth);
      }
    } catch (err: unknown) {
      setParseError(
        err instanceof Error ? err.message : "파싱 중 오류가 발생했습니다."
      );
    } finally {
      setIsParsingImages(false);
    }
  };

  const totalExpense = expenditure.reduce((s, e) => s + e.amount, 0);

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="in"
      exit="out"
      className="space-y-8 pb-28"
    >
      <header>
        <h2 className="text-2xl font-bold mb-1">지출 내역 입력</h2>
        <p className="text-white/50 text-sm">
          스크린샷, JSON, CSV 파일로 지출 내역을 불러오세요.
        </p>
      </header>

      {/* 파일 업로드 */}
      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.json,.csv"
          multiple
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files)}
        />
        <motion.div
          onClick={() => fileInputRef.current?.click()}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          initial={{ scale: 1 }}
          animate={{ scale: isDragging ? 1.02 : 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={[
            "border-2 border-dashed rounded-2xl p-8",
            "flex flex-col items-center justify-center text-center cursor-pointer",
            "relative overflow-hidden backdrop-blur-md",
            "transition-colors duration-200",
            isDragging
              ? "bg-neon-green/10 border-neon-green/80 shadow-[0_0_30px_rgba(57,255,20,0.4)]"
              : "bg-white/5 border-white/20 shadow-xl",
          ].join(" ")}
        >
          {isDragging && (
            <motion.div
              className="absolute inset-0 bg-neon-green/20 pointer-events-none"
              animate={{ opacity: [0.2, 0.6, 0.2] }}
              transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
            />
          )}
          <div className="relative z-10 flex flex-col items-center pointer-events-none">
            {isParsingImages ? (
              <>
                <Loader2 className="text-neon-blue animate-spin mb-3" size={32} />
                <p className="font-semibold text-white/80">
                  {uploadedFiles[0]?.name.endsWith(".json") ||
                  uploadedFiles[0]?.name.endsWith(".csv")
                    ? "파일 파싱 중..."
                    : "Vision AI 분석 중..."}
                </p>
                <p className="text-xs text-white/40 mt-1">
                  {uploadedFiles.length}개 처리 중
                </p>
              </>
            ) : uploadedFiles.length > 0 ? (
              <>
                <CheckCircle2 className="text-neon-green mb-3" size={32} />
                <p className="font-semibold text-white/80">
                  {uploadedFiles.length}개 파일 업로드됨
                </p>
                <p className="text-xs text-white/50 mt-1 max-w-[220px] truncate">
                  {uploadedFiles.map((f) => f.name).join(", ")}
                </p>
                {sourceMonth && (
                  <p className="text-xs text-neon-blue mt-1">
                    {sourceMonth} 데이터 적용됨
                  </p>
                )}
                <p className="text-xs text-white/30 mt-2">클릭하여 다시 업로드</p>
              </>
            ) : (
              <>
                <Upload className="text-white/30 mb-3" size={32} />
                <p className="font-semibold text-white/80">
                  지출 내역 파일 업로드
                </p>
                <p className="text-xs text-white/40 mt-1">
                  이미지, JSON, CSV 지원
                </p>
                <div className="flex gap-2 mt-3">
                  {["PNG/JPG", "JSON", "CSV"].map((t) => (
                    <span
                      key={t}
                      className="text-[10px] px-2 py-0.5 rounded-full border border-white/10 text-white/30"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </motion.div>
        {parseError && (
          <div className="mt-2 flex items-center gap-2 text-neon-red text-xs px-1">
            <AlertTriangle size={14} /> {parseError}
          </div>
        )}
      </div>

      {/* 지출 입력 폼 */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-white/80 flex items-center gap-2">
          <Sparkles size={16} className="text-neon-blue" />
          카테고리별 지출 확인 및 수정
        </h3>
        <div className="glass-panel p-4 space-y-3">
          {expenditure.map((e, i) => (
            <React.Fragment key={e.category}>
              {i === 3 && <hr className="border-white/10" />}
              <div className="flex items-center gap-3">
                <div className="w-14 shrink-0">
                  <span
                    className={`text-[10px] px-2 py-1 rounded-md border ${
                      e.type === "생존"
                        ? "bg-neon-green/10 text-neon-green border-neon-green/20"
                        : "bg-neon-red/10 text-neon-red border-neon-red/20"
                    }`}
                  >
                    {e.type}
                  </span>
                </div>
                <div className="w-20 text-sm shrink-0">{e.category}</div>
                <div className="relative flex-1">
                  <NumInput
                    value={e.amount}
                    onChange={(v) => updateExpense(i, v)}
                    className={`w-full bg-black/50 border rounded-lg p-2 text-right font-mono text-sm focus:outline-none transition-colors pr-8 ${
                      e.type === "생존"
                        ? "border-white/10 focus:border-neon-green"
                        : "border-white/10 focus:border-neon-red"
                    }`}
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 text-xs pointer-events-none">
                    원
                  </span>
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
        <div className="flex justify-end text-sm text-white/60 pr-1">
          합계:{" "}
          <span className="font-mono font-bold text-white ml-2">
            {fmt(totalExpense)}원
          </span>
        </div>
      </div>

      {/* 페르소나 선택 */}
      <div>
        <h3 className="text-sm font-semibold text-white/80 mb-3">
          잔소리 담당관 선택
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedPersona(p.id)}
              className={`glass-panel p-3 text-left transition-all ${
                selectedPersona === p.id
                  ? "border-neon-green/50 bg-neon-green/5"
                  : "opacity-50 hover:opacity-100"
              }`}
            >
              <div className="text-2xl mb-1">{p.emoji}</div>
              <div className="font-bold text-sm">{p.id}</div>
              <div className="text-[10px] text-white/50 mt-1">{p.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 변명 입력 */}
      <div>
        <h3 className="text-sm font-semibold text-white/80 mb-3">변명 타임</h3>
        <textarea
          rows={3}
          value={excuse}
          onChange={(e) => setExcuse(e.target.value)}
          placeholder="이번 달, 왜 이렇게 썼나요? 솔직하게 적어보세요."
          className="w-full glass-panel bg-black/30 p-4 text-sm focus:outline-none focus:border-neon-green transition-colors resize-none rounded-2xl"
        />
      </div>

      {analyzeError && (
        <div className="bg-neon-red/10 border border-neon-red/30 rounded-xl p-3 flex gap-2 items-start text-neon-red text-sm">
          <AlertTriangle className="shrink-0 mt-0.5" size={16} />
          {analyzeError}
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background/80 to-transparent pt-12">
        <div className="max-w-md md:max-w-2xl mx-auto flex gap-3">
          <button
            onClick={onPrev}
            disabled={isAnalyzing}
            className="flex-1 py-4 rounded-xl glass-panel text-white/70 font-semibold text-sm hover:bg-white/10 transition-colors disabled:opacity-40"
          >
            이전 화면
          </button>
          <button
            onClick={onStartAnalysis}
            disabled={isAnalyzing || totalExpense === 0 || !excuse.trim()}
            className="flex-[2] py-4 rounded-xl bg-neon-red text-white font-bold text-sm hover:bg-red-600 transition-colors shadow-[0_0_15px_rgba(255,7,58,0.4)] flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="animate-spin" size={18} /> AI 심판 중...
              </>
            ) : (
              <>
                심판의 청문회 시작 <AlertTriangle size={18} />
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
