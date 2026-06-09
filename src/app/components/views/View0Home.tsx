"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, ArrowRight, ChevronRight, X } from "lucide-react";
import NumInput from "@/app/components/NumInput";
import type { AdditionalItem, MonthRecord } from "@/lib/types";
import { fmt, formatMonth } from "@/lib/utils";
import { pageVariants } from "@/lib/constants";

export default function View0Home({
  records,
  onNext,
  onReset,
  additionalItems,
  setAdditionalItems,
  additionalCarriedOver,
  additionalTotal,
  selectedMonth,
  setSelectedMonth,
}: {
  records: MonthRecord[];
  onNext: () => void;
  onReset: () => void;
  additionalItems: AdditionalItem[];
  setAdditionalItems: (v: AdditionalItem[]) => void;
  additionalCarriedOver: number;
  additionalTotal: number;
  selectedMonth: string;
  setSelectedMonth: (v: string) => void;
}) {
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const addAdditional = () =>
    setAdditionalItems([...additionalItems, { label: "", amount: 0 }]);
  const removeAdditional = (i: number) =>
    setAdditionalItems(additionalItems.filter((_, idx) => idx !== i));
  const updateAdditional = (i: number, patch: Partial<AdditionalItem>) =>
    setAdditionalItems(
      additionalItems.map((it, idx) => (idx === i ? { ...it, ...patch } : it))
    );

  const currentRecord = records.find(
    (r) => r.month === selectedMonth && r.applied
  );
  const recentRecords = [...records].reverse().slice(0, 12);

  const last3 = records.slice(-3);
  const maxSpending = Math.max(...last3.map((r) => r.spending.total), 1);

  const summaryIncome = currentRecord
    ? currentRecord.income.baseTotal + currentRecord.income.additionalTotal
    : null;
  const summarySpending = currentRecord ? currentRecord.spending.total : null;
  const summarySurplus =
    summaryIncome !== null && summarySpending !== null
      ? summaryIncome - summarySpending
      : null;

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="in"
      exit="out"
      className="space-y-6 pb-28"
    >
      <header className="text-center py-6 relative">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          내돈내산{" "}
          <span className="text-neon-green neon-text-green">방구석 청문회</span>
        </h1>
        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
          style={{ colorScheme: "dark" }}
          className="mt-1 bg-black/40 border border-white/20 rounded-lg px-3 py-1.5 text-sm text-white/70 focus:outline-none focus:border-neon-green transition-colors"
        />

        <div className="absolute top-4 right-0">
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="p-2 text-white/30 hover:text-neon-red/80 hover:bg-neon-red/10 rounded-full transition-all"
              title="모든 기록 초기화"
            >
              <Trash2 size={18} />
            </button>
          ) : (
            <div className="absolute top-0 right-0 flex items-center gap-2 bg-black/80 border border-white/10 p-2 rounded-xl shadow-lg whitespace-nowrap z-10">
              <span className="text-[10px] text-neon-red/80 font-bold">
                전체 기록 삭제?
              </span>
              <button
                onClick={() => {
                  onReset();
                  setConfirmReset(false);
                }}
                className="text-[10px] px-2 py-1 bg-neon-red text-white font-bold rounded hover:bg-red-600 transition-colors"
              >
                네
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="text-[10px] px-2 py-1 bg-white/10 text-white/80 rounded hover:bg-white/20 transition-colors"
              >
                아니오
              </button>
            </div>
          )}
        </div>
      </header>

      {/* 요약 카드 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass-panel p-4 text-center">
          <div className="text-xs text-white/50 mb-1">총 수입</div>
          <div className="text-base font-mono font-bold truncate">
            {summaryIncome !== null ? `${fmt(summaryIncome)}` : "-"}
          </div>
        </div>
        <div className="glass-panel p-4 text-center">
          <div className="text-xs text-white/50 mb-1">총 지출</div>
          <div
            className={`text-base font-mono font-bold truncate ${
              summarySpending ? "text-neon-red" : ""
            }`}
          >
            {summarySpending !== null ? `${fmt(summarySpending)}` : "-"}
          </div>
        </div>
        <div className="glass-panel p-4 text-center">
          <div className="text-xs text-white/50 mb-1">잉여금</div>
          <div
            className={`text-base font-mono font-bold truncate ${
              summarySurplus !== null && summarySurplus >= 0
                ? "text-neon-green"
                : "text-neon-red"
            }`}
          >
            {summarySurplus !== null ? `${fmt(summarySurplus)}` : "-"}
          </div>
        </div>
      </div>
      {records.length === 0 && (
        <p className="text-center text-white/30 text-xs italic">
          이번 달 기록이 아직 없습니다.
        </p>
      )}

      {/* 지출 추이 차트 */}
      <div className="glass-panel p-6">
        <h3 className="text-sm font-semibold mb-4 text-white/80">
          최근 지출 추이
        </h3>
        {last3.length === 0 ? (
          <div className="h-32 flex items-end justify-around border-b border-white/10 pb-2">
            <div className="w-1/4 bg-white/10 h-1/3 rounded-t-sm" />
            <div className="w-1/4 bg-white/10 h-2/3 rounded-t-sm" />
            <div className="w-1/4 bg-white/10 h-full rounded-t-sm" />
          </div>
        ) : (
          <>
            <div className="h-32 flex items-end justify-around border-b border-white/10 pb-2 gap-2">
              {last3.map((r, i) => {
                const ratio = r.spending.total / maxSpending;
                const isLatest = i === last3.length - 1;
                return (
                  <div
                    key={r.month}
                    className="flex-1 flex flex-col items-center gap-1"
                  >
                    <span className="text-[10px] text-white/50 font-mono">
                      {fmt(r.spending.total)}
                    </span>
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        isLatest
                          ? "bg-neon-red/70 neon-glow-red"
                          : "bg-white/20"
                      }`}
                      style={{ height: `${Math.max(ratio * 100, 4)}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-around mt-2 text-xs text-white/50">
              {last3.map((r, i) => (
                <span
                  key={r.month}
                  className={i === last3.length - 1 ? "text-neon-red" : ""}
                >
                  {formatMonth(r.month)
                    .replace("년 ", ".")
                    .replace("월", "")}
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* 이번 달 추가 수입 */}
      <div className="glass-panel p-5 border-dashed border-neon-blue/20">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-white/80">
              이번 달 추가 수입
            </h3>
            <p className="text-[11px] text-white/35 mt-0.5">
              생길 때마다 바로 기록하세요
            </p>
          </div>
          <span className="text-lg font-mono font-bold text-neon-blue">
            {fmt(additionalTotal)}원
          </span>
        </div>

        {additionalCarriedOver > 0 && (
          <div className="text-xs text-neon-blue/60 mb-3 bg-neon-blue/5 border border-neon-blue/15 rounded-lg px-3 py-1.5">
            전달 이월 {fmt(additionalCarriedOver)}원 포함
          </div>
        )}

        <div className="space-y-2 mb-3">
          {additionalItems.length === 0 && (
            <p className="text-xs text-white/25 text-center py-3">
              아직 기록된 추가 수입 없음
            </p>
          )}
          {additionalItems.map((item, i) => (
            <div
              key={i}
              className="flex gap-2 items-center bg-white/5 p-2 rounded-lg"
            >
              <input
                type="text"
                value={item.label}
                placeholder="항목명 (예: 당근마켓)"
                onChange={(e) => updateAdditional(i, { label: e.target.value })}
                className="flex-1 bg-transparent text-sm focus:outline-none px-2 min-w-0 text-white/80 placeholder:text-white/20"
              />
              <NumInput
                value={item.amount}
                onChange={(v) => updateAdditional(i, { amount: v })}
                className="w-28 bg-transparent text-sm text-right font-mono focus:outline-none text-white/80"
              />
              <span className="text-white/40 text-sm shrink-0">원</span>
              <button
                onClick={() => removeAdditional(i)}
                className="p-1 text-white/25 hover:text-neon-red transition-colors"
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={addAdditional}
          className="w-full py-2.5 rounded-lg border border-neon-blue/20 hover:bg-neon-blue/5 transition-colors flex items-center justify-center gap-2 text-sm text-neon-blue/70 hover:text-neon-blue"
        >
          <Plus size={15} /> 추가 수입 기록하기
        </button>
      </div>

      {/* 히스토리 */}
      {recentRecords.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white/80">
            과거 청문회 기록
          </h3>

          {recentRecords.map((r) => (
            <div key={r.month} className="glass-panel overflow-hidden">
              <button
                onClick={() =>
                  setExpandedMonth(
                    expandedMonth === r.month ? null : r.month
                  )
                }
                className="w-full p-4 flex justify-between items-center hover:bg-white/5 transition-colors text-left"
              >
                <div>
                  <div className="text-sm font-semibold">
                    {formatMonth(r.month)}
                  </div>
                  <div className="text-xs text-white/40 mt-0.5">
                    {r.persona}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-sm font-mono text-neon-red">
                      {fmt(r.spending.total)}원 지출
                    </div>
                    <div
                      className={`text-xs font-mono mt-0.5 ${
                        r.analysis.totalSurplus >= 0
                          ? "text-neon-green"
                          : "text-neon-red"
                      }`}
                    >
                      잉여 {fmt(r.analysis.totalSurplus)}원
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    className={`text-white/30 transition-transform duration-200 ${
                      expandedMonth === r.month ? "rotate-90" : ""
                    }`}
                  />
                </div>
              </button>

              <AnimatePresence>
                {expandedMonth === r.month && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 space-y-4 border-t border-white/10 pt-4">
                      {r.analysis.roast && (
                        <div className="bg-white/5 rounded-lg p-3">
                          <div className="text-[10px] text-white/40 mb-1.5 font-semibold uppercase tracking-wider">
                            AI 잔소리
                          </div>
                          <p className="text-sm text-white/80 leading-relaxed">
                            &ldquo;{r.analysis.roast}&rdquo;
                          </p>
                        </div>
                      )}

                      <div>
                        <div className="text-[10px] text-white/40 mb-2 font-semibold uppercase tracking-wider">
                          지출 내역
                        </div>
                        <div className="space-y-1">
                          {r.expenditure.map((e) => (
                            <div
                              key={e.category}
                              className="flex justify-between text-xs"
                            >
                              <span
                                className={`${
                                  e.type === "사치성"
                                    ? "text-neon-red/70"
                                    : "text-white/60"
                                }`}
                              >
                                {e.category}
                              </span>
                              <span className="font-mono text-white/80">
                                {fmt(e.amount)}원
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-white/5 rounded-lg p-2">
                          <div className="text-[9px] text-white/40 mb-0.5">
                            사치세 압류
                          </div>
                          <div className="text-xs font-mono text-neon-red">
                            {fmt(r.analysis.luxurySeizeAmount)}원
                          </div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-2">
                          <div className="text-[9px] text-white/40 mb-0.5">
                            저축 권장
                          </div>
                          <div className="text-xs font-mono text-neon-blue">
                            {fmt(r.analysis.savingsRecommended)}원
                          </div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-2">
                          <div className="text-[9px] text-white/40 mb-0.5">
                            보상 예산
                          </div>
                          <div className="text-xs font-mono text-neon-purple">
                            {fmt(r.analysis.rewardBudget)}원
                          </div>
                        </div>
                      </div>

                      {r.excuse && (
                        <div className="text-xs text-white/30 italic border-l-2 border-white/10 pl-3">
                          변명: &ldquo;{r.excuse}&rdquo;
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background to-transparent">
        <div className="max-w-md md:max-w-2xl mx-auto">
          <button
            onClick={onNext}
            className="w-full py-4 rounded-xl bg-neon-green text-black font-bold text-lg hover:bg-[#2ae00e] transition-colors shadow-[0_0_15px_rgba(57,255,20,0.4)] flex items-center justify-center gap-2"
          >
            이번 달 청문회 시작 <ArrowRight size={20} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
