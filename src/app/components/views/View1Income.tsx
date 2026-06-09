"use client";

import { motion } from "framer-motion";
import { ArrowRight, AlertTriangle } from "lucide-react";
import NumInput from "@/app/components/NumInput";
import { fmt } from "@/lib/utils";
import { pageVariants } from "@/lib/constants";

export default function View1Income({
  basePlanned,
  setBasePlanned,
  baseCarriedOver,
  baseTotal,
  penaltyActive,
  onNext,
  onPrev,
}: {
  basePlanned: number;
  setBasePlanned: (v: number) => void;
  baseCarriedOver: number;
  baseTotal: number;
  penaltyActive: boolean;
  onNext: () => void;
  onPrev: () => void;
}) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="in"
      exit="out"
      className="space-y-6 pb-28"
    >
      <header>
        <h2 className="text-2xl font-bold mb-1">기본 수입 입력</h2>
        <p className="text-white/50 text-sm">매달 정해진 고정 수입을 입력하세요.</p>
      </header>

      {penaltyActive && (
        <div className="bg-neon-red/10 border border-neon-red/30 rounded-xl p-4 flex gap-3 text-neon-red items-start neon-glow-red">
          <AlertTriangle className="shrink-0 mt-0.5" size={18} />
          <div className="text-sm">
            <strong className="block mb-1">지난달 추가 수입 과소비 경고!</strong>
            AI 잔소리에서 이 내용이 강하게 다뤄질 예정입니다.
          </div>
        </div>
      )}

      <div className="glass-panel p-5 border-white/20">
        <h3 className="text-white/80 font-semibold mb-1">
          기본 예산{" "}
          <span className="text-xs font-normal text-white/40 ml-2">
            월급, 정기 용돈 등
          </span>
        </h3>
        <p className="text-[11px] text-white/30 mb-4">
          불규칙 수입은 홈 화면에서 생길 때마다 따로 기록하세요.
        </p>
        <div className="relative">
          <NumInput
            value={basePlanned}
            onChange={setBasePlanned}
            className="w-full bg-black/50 border border-white/10 rounded-lg py-3 px-4 text-xl font-mono text-right focus:outline-none focus:border-neon-green transition-colors pr-10"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none">
            원
          </span>
        </div>
        {baseCarriedOver > 0 && (
          <p className="text-xs text-neon-green mt-2 opacity-80">
            + 전달 이월 {fmt(baseCarriedOver)}원 포함 → 합계{" "}
            {fmt(baseTotal)}원
          </p>
        )}
      </div>

      <div className="pt-2 border-t border-white/10">
        <div className="flex justify-between items-end">
          <span className="text-white/50 text-sm">이번 달 기본 예산</span>
          <span className="text-2xl font-mono font-bold text-neon-green">
            {fmt(baseTotal)}원
          </span>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background/80 to-transparent pt-12">
        <div className="max-w-md md:max-w-2xl mx-auto flex gap-3">
          <button
            onClick={onPrev}
            className="flex-1 py-4 rounded-xl glass-panel text-white/70 font-semibold text-sm hover:bg-white/10 transition-colors"
          >
            이전 화면
          </button>
          <button
            onClick={onNext}
            disabled={baseTotal === 0}
            className="flex-[2] py-4 rounded-xl bg-white text-black font-bold text-sm hover:bg-gray-200 transition-colors shadow-[0_0_15px_rgba(255,255,255,0.4)] flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            지출 입력 <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
