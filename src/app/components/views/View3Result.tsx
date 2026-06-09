"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Lock,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  X,
} from "lucide-react";
import DonutChart from "@/app/components/DonutChart";
import { useTypingAnimation } from "@/app/hooks/useTypingAnimation";
import type { AnalysisResult, ExpenseItem } from "@/lib/types";
import { fmt } from "@/lib/utils";
import { pageVariants, PERSONAS, CATEGORY_COLORS } from "@/lib/constants";

export default function View3Result({
  result,
  expenditure,
  selectedPersona,
  totalIncome,
  onRetry,
  onApply,
}: {
  result: AnalysisResult;
  expenditure: ExpenseItem[];
  selectedPersona: string;
  totalIncome: number;
  onRetry: () => void;
  onApply: () => void;
}) {
  const [roastSkipped, setRoastSkipped] = useState(false);
  const displayedRoast = useTypingAnimation(result.roast);

  const persona = PERSONAS.find((p) => p.id === selectedPersona);
  const totalExpense = expenditure.reduce((s, e) => s + e.amount, 0);
  const isDeficit = totalExpense > totalIncome;

  const chartSegments = expenditure
    .filter((e) => e.amount > 0)
    .map((e) => ({
      label: e.category,
      amount: e.amount,
      color: CATEGORY_COLORS[e.category] ?? "#888",
    }));

  const nextBudgetSegments = result.nextMonthBudget
    .filter((b) => b.amount > 0)
    .map((b) => ({
      label: b.category,
      amount: b.amount,
      color: CATEGORY_COLORS[b.category] ?? "#888",
    }));

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="in"
      exit="out"
      className="space-y-8 pb-28"
    >
      <header className="flex justify-between items-end border-b border-white/10 pb-4">
        <div>
          <h2 className="text-2xl font-bold">청문회 결과</h2>
          <p className="text-white/50 text-sm">
            AI의 분석과 예산 구조조정안입니다.
          </p>
        </div>
        <span className="px-3 py-1 bg-neon-green/10 text-neon-green border border-neon-green/20 rounded-full text-xs font-bold whitespace-nowrap">
          {persona?.emoji} {selectedPersona}
        </span>
      </header>

      {/* 적자 경고 */}
      {isDeficit && (
        <div className="bg-neon-red/10 border border-neon-red/30 rounded-xl p-4 flex gap-3 text-neon-red items-start neon-glow-red">
          <AlertTriangle className="shrink-0 mt-0.5" size={18} />
          <div className="text-sm">
            <strong className="block mb-1">적자 경고!</strong>
            총 지출({fmt(totalExpense)}원)이 총 수입({fmt(totalIncome)}원)을
            초과했습니다. 이번 달은 이월 없음.
          </div>
        </div>
      )}

      {/* 잔소리 박스 */}
      <div
        className="glass-panel p-5 relative overflow-hidden cursor-pointer group"
        onClick={() => setRoastSkipped(true)}
      >
        <div className="absolute top-0 left-0 w-1 h-full bg-neon-green" />
        <p className="text-sm leading-relaxed text-white/90 font-mono whitespace-pre-wrap">
          &ldquo;{roastSkipped ? result.roast : displayedRoast || result.roast}&rdquo;
        </p>
        {!roastSkipped && displayedRoast.length < result.roast.length && (
          <div className="mt-3 flex items-center gap-1 text-white/30 text-xs">
            <X size={12} /> 클릭하여 스킵
          </div>
        )}
      </div>

      {/* 사치세 압류 */}
      {result.luxurySeizeAmount > 0 && (
        <div className="relative glass-panel p-6 border-neon-purple/50 bg-gradient-to-br from-neon-purple/10 to-transparent neon-glow-purple flex items-center gap-4 overflow-hidden">
          <Lock className="text-neon-purple w-10 h-10 shrink-0" />
          <div>
            <h3 className="font-bold text-neon-purple flex items-center gap-2">
              사치세 20% 강제 압류
              <span className="px-1.5 py-0.5 bg-neon-purple text-black text-[10px] rounded-sm font-bold">
                Penalty
              </span>
            </h3>
            <p className="text-xs text-white/70 mt-1">
              사치성 지출 과다로 인해{" "}
              <strong className="text-neon-purple">
                {fmt(result.luxurySeizeAmount)}원
              </strong>
              이 비상금으로 동결되었습니다.
            </p>
          </div>
        </div>
      )}

      {/* 도넛 차트 */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-panel p-4 flex flex-col items-center gap-2">
          <div className="text-xs font-semibold text-white/80 mb-1">
            이번 달 지출
          </div>
          <DonutChart segments={chartSegments} size={100} />
          <div className="text-sm font-mono font-bold">{fmt(totalExpense)}원</div>
        </div>
        <div className="glass-panel p-4 flex flex-col items-center gap-2">
          <div className="text-xs font-semibold text-white/80 mb-1">
            제안 예산
          </div>
          <DonutChart segments={nextBudgetSegments} size={100} />
          <div className="text-sm font-mono font-bold text-neon-green">
            {fmt(result.nextMonthBudget.reduce((s, b) => s + b.amount, 0))}원
          </div>
        </div>
      </div>

      {/* 범례 */}
      <div className="flex flex-wrap gap-2 px-1">
        {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
          <div key={cat} className="flex items-center gap-1.5 text-xs text-white/60">
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: color }}
            />
            {cat}
          </div>
        ))}
      </div>

      {/* 예산 재조정안 */}
      {result.nextMonthBudget.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white/80 mb-3 flex items-center gap-2">
            <RefreshCw size={16} /> 다음 달 예산 구조조정안
          </h3>
          <div className="space-y-3">
            {result.nextMonthBudget.map((b) => {
              const current =
                expenditure.find((e) => e.category === b.category)?.amount ?? 0;
              const delta = b.amount - current;
              return (
                <div
                  key={b.category}
                  className="glass-panel p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-bold">{b.category}</div>
                    <div className="text-xs text-white/50 mt-1">
                      {fmt(current)}원 → {fmt(b.amount)}원
                    </div>
                  </div>
                  <div
                    className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-mono ${
                      delta <= 0
                        ? "text-neon-green bg-neon-green/10"
                        : "text-neon-red bg-neon-red/10"
                    }`}
                  >
                    {delta <= 0 ? (
                      <TrendingDown size={14} />
                    ) : (
                      <TrendingUp size={14} />
                    )}
                    {fmt(Math.abs(delta))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 잉여금 요약 */}
      <div className="glass-panel p-5 bg-white/5 border border-white/20">
        <div className="space-y-2 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-white/60">기본 예산 잉여금</span>
            <span className="font-mono">{fmt(result.baseSurplus)}원</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-white/60">추가 수입 잉여금</span>
            <span className="font-mono">{fmt(result.additionalSurplus)}원</span>
          </div>
        </div>
        <hr className="border-white/20 mb-4" />
        <div className="flex justify-between items-end mb-4">
          <span className="font-semibold text-white/80">전체 잉여금</span>
          <span
            className={`text-2xl font-mono font-bold ${
              result.totalSurplus >= 0 ? "text-neon-green" : "text-neon-red"
            }`}
          >
            {fmt(result.totalSurplus)}원
          </span>
        </div>
        {result.totalSurplus > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/5 p-3 rounded-lg text-center">
              <div className="text-[10px] text-white/50 mb-1">저축 권장분 (50%)</div>
              <div className="text-sm font-mono text-neon-blue">
                {fmt(result.savingsRecommended)}원
              </div>
            </div>
            <div className="bg-white/5 p-3 rounded-lg text-center">
              <div className="text-[10px] text-white/50 mb-1">보상 예산 (50%)</div>
              <div className="text-sm font-mono text-neon-purple">
                {fmt(result.rewardBudget)}원
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 보상 제안 */}
      {result.rewardSuggestion && result.rewardBudget > 0 && (
        <div className="glass-panel p-5 border-neon-blue/30 relative neon-glow-blue">
          <Sparkles className="absolute top-4 right-4 text-neon-blue/40" />
          <h3 className="text-sm font-semibold text-neon-blue mb-2">
            AI 맞춤 보상 제안
          </h3>
          <p className="text-sm text-white/80">&ldquo;{result.rewardSuggestion}&rdquo;</p>
        </div>
      )}

      {/* 패널티 경고 */}
      {result.penaltyTriggered && (
        <div className="bg-neon-red/10 border border-neon-red/30 rounded-xl p-3 flex gap-2 items-center text-neon-red text-sm">
          <AlertTriangle size={16} className="shrink-0" />
          다음 달 수입 입력 시 추가 수입 과소비 경고가 표시됩니다.
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background/80 to-transparent pt-12">
        <div className="max-w-md md:max-w-2xl mx-auto flex gap-3">
          <button
            onClick={onRetry}
            className="flex-1 py-4 rounded-xl glass-panel text-white/70 font-semibold text-sm hover:bg-white/10 transition-colors"
          >
            다시 입력하기
          </button>
          <button
            onClick={onApply}
            className="flex-[2] py-4 rounded-xl bg-neon-green text-black font-bold text-sm hover:bg-[#2ae00e] transition-colors shadow-[0_0_15px_rgba(57,255,20,0.4)] flex items-center justify-center gap-2"
          >
            다음 달 예산 확정 <CheckCircle2 size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
