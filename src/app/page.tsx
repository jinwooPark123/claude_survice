"use client";

import { useState, useEffect, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { MessageCircle } from "lucide-react";
import ChatPanel from "./components/ChatPanel";
import View0Home from "./components/views/View0Home";
import View1Income from "./components/views/View1Income";
import View2Expense from "./components/views/View2Expense";
import View3Result from "./components/views/View3Result";
import type { ViewState, AdditionalItem, ExpenseItem, AnalysisResult, MonthRecord } from "@/lib/types";
import { loadRecords, saveRecords, getCarryover, getCurrentMonth, seedIfEmpty } from "@/lib/utils";
import { DEFAULT_EXPENDITURE, STORAGE_KEY } from "@/lib/constants";

export default function Home() {
  const [currentView, setCurrentView] = useState<ViewState>(0);

  // Income state
  const [basePlanned, setBasePlanned] = useState(0);
  const [additionalItems, setAdditionalItems] = useState<AdditionalItem[]>([]);

  // Expense state
  const [expenditure, setExpenditure] = useState<ExpenseItem[]>(DEFAULT_EXPENDITURE);
  const [selectedPersona, setSelectedPersona] = useState("팩트폭행 회계사");
  const [excuse, setExcuse] = useState("");

  // Analysis state
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");

  // 기준 월 선택 상태
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);

  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Persisted state
  const [records, setRecords] = useState<MonthRecord[]>([]);
  const [carryover, setCarryover] = useState({ base: 0, additional: 0, penaltyActive: false });

  useEffect(() => {
    seedIfEmpty();
    const loaded = loadRecords();
    setRecords(loaded);
    setCarryover(getCarryover(loaded));
  }, []);

  // Derived income values
  const baseCarriedOver = carryover.base;
  const additionalCarriedOver = carryover.additional;
  const baseTotal = basePlanned + baseCarriedOver;
  const additionalTotal =
    additionalItems.reduce((s, i) => s + i.amount, 0) + additionalCarriedOver;
  const totalBudget = baseTotal + additionalTotal;

  const handleStartAnalysis = useCallback(async () => {
    setIsAnalyzing(true);
    setAnalyzeError("");
    try {
      const lastApplied = [...records].reverse().find((r) => r.applied);
      const lastMonthHistory = lastApplied
        ? {
            excuse: lastApplied.excuse,
            feedback: lastApplied.analysis.roast?.slice(0, 80),
          }
        : null;
      const spendingHistory = records
        .slice(-3)
        .map((r) => ({ month: r.month, total: r.spending.total }));

      const totalSpending = expenditure.reduce((s, e) => s + e.amount, 0);
      const additionalUsed = Math.min(
        Math.max(0, totalSpending - baseTotal),
        additionalTotal
      );

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona: selectedPersona,
          income: {
            basePlanned,
            baseCarriedOver,
            baseTotal,
            additional: additionalItems,
            additionalTotal,
            additionalUsed,
            additionalPenaltyActive: carryover.penaltyActive,
          },
          expenditure,
          excuse,
          lastMonthHistory,
          spendingHistory,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message ?? "분석 실패");
      }

      const data: AnalysisResult = await res.json();
      setAnalysisResult(data);
      setCurrentView(3);
    } catch (err: unknown) {
      setAnalyzeError(err instanceof Error ? err.message : "알 수 없는 오류");
    } finally {
      setIsAnalyzing(false);
    }
  }, [
    records, expenditure, baseTotal, additionalTotal, selectedPersona,
    basePlanned, baseCarriedOver, additionalItems, carryover.penaltyActive, excuse,
  ]);

  const handleChatAdjust = useCallback(
    (adjustments: { category: string; newAmount: number }[]) => {
      setExpenditure((prev) =>
        prev.map((e) => {
          const adj = adjustments.find((a) => a.category === e.category);
          return adj ? { ...e, amount: adj.newAmount } : e;
        })
      );
    },
    []
  );

  const handleApply = useCallback(() => {
    if (!analysisResult) return;
    const month = selectedMonth;
    const totalSpending = expenditure.reduce((s, e) => s + e.amount, 0);
    const fromBase = Math.min(totalSpending, baseTotal);
    const fromAdditional = Math.min(
      Math.max(0, totalSpending - baseTotal),
      additionalTotal
    );
    const additionalUsageRate =
      additionalTotal > 0 ? fromAdditional / additionalTotal : 0;

    const record: MonthRecord = {
      month,
      income: {
        basePlanned,
        baseCarriedOver,
        baseTotal,
        additional: additionalItems,
        additionalTotal,
      },
      expenditure,
      persona: selectedPersona,
      excuse,
      spending: {
        total: totalSpending,
        fromBase,
        fromAdditional,
        additionalUsageRate,
        penaltyTriggered: analysisResult.penaltyTriggered,
      },
      analysis: analysisResult,
      applied: true,
    };

    const newRecords = [
      ...records.filter((r) => r.month !== month),
      record,
    ].slice(-12);
    saveRecords(newRecords);
    setRecords(newRecords);
    setCarryover(getCarryover(newRecords));

    // Reset for next month
    setBasePlanned(0);
    setAdditionalItems([]);
    setExpenditure(DEFAULT_EXPENDITURE);
    setExcuse("");
    setAnalysisResult(null);
    // 다음 입력할 월로 자동 이동 (선택된 월 +1개월)
    const [y, m] = selectedMonth.split("-").map(Number);
    const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
    setSelectedMonth(next);
    setCurrentView(0);
  }, [
    analysisResult, expenditure, baseTotal, additionalTotal, basePlanned,
    baseCarriedOver, additionalItems, selectedPersona, excuse, records, selectedMonth,
  ]);

  return (
    <main className="min-h-screen pb-24 text-foreground selection:bg-neon-purple/30">
      <div className="max-w-md md:max-w-2xl mx-auto px-4 pt-8">
        <AnimatePresence mode="wait">
          {currentView === 0 && (
            <View0Home
              key="v0"
              records={records}
              onNext={() => setCurrentView(1)}
              onReset={() => {
                localStorage.removeItem(STORAGE_KEY);
                setRecords([]);
                setCarryover({ base: 0, additional: 0, penaltyActive: false });
              }}
              additionalItems={additionalItems}
              setAdditionalItems={setAdditionalItems}
              additionalCarriedOver={additionalCarriedOver}
              additionalTotal={additionalTotal}
              selectedMonth={selectedMonth}
              setSelectedMonth={setSelectedMonth}
            />
          )}
          {currentView === 1 && (
            <View1Income
              key="v1"
              basePlanned={basePlanned}
              setBasePlanned={setBasePlanned}
              baseCarriedOver={baseCarriedOver}
              baseTotal={baseTotal}
              penaltyActive={carryover.penaltyActive}
              onNext={() => setCurrentView(2)}
              onPrev={() => setCurrentView(0)}
            />
          )}
          {currentView === 2 && (
            <View2Expense
              key="v2"
              expenditure={expenditure}
              setExpenditure={setExpenditure}
              selectedPersona={selectedPersona}
              setSelectedPersona={setSelectedPersona}
              excuse={excuse}
              setExcuse={setExcuse}
              isAnalyzing={isAnalyzing}
              analyzeError={analyzeError}
              onStartAnalysis={handleStartAnalysis}
              onPrev={() => setCurrentView(1)}
            />
          )}
          {currentView === 3 && analysisResult && (
            <View3Result
              key="v3"
              result={analysisResult}
              expenditure={expenditure}
              selectedPersona={selectedPersona}
              totalIncome={totalBudget}
              onRetry={() => setCurrentView(2)}
              onApply={handleApply}
            />
          )}
        </AnimatePresence>
      </div>

      {(currentView === 2 || currentView === 3) && !isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-28 right-4 z-30 w-14 h-14 rounded-full bg-neon-green text-black flex items-center justify-center shadow-[0_0_20px_rgba(57,255,20,0.5)] hover:shadow-[0_0_30px_rgba(57,255,20,0.7)] hover:scale-110 transition-all duration-200"
        >
          <MessageCircle size={24} />
        </button>
      )}

      <ChatPanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        persona={selectedPersona}
        currentBudget={expenditure.map((e) => ({
          category: e.category,
          amount: e.amount,
        }))}
        income={basePlanned}
        onAdjust={handleChatAdjust}
      />
    </main>
  );
}
