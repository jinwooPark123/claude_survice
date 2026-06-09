import type { ExpenseItem } from "./types";

export const CATEGORIES: { name: string; type: "생존" | "사치성" }[] = [
  { name: "식비", type: "생존" },
  { name: "주거/통신", type: "생존" },
  { name: "교통", type: "생존" },
  { name: "쇼핑/여가", type: "사치성" },
  { name: "기타", type: "사치성" },
];

export const PERSONAS = [
  { id: "팩트폭행 회계사", emoji: "🧐", desc: "감정 없는 숫자 중심 비판" },
  { id: "국밥집 욕쟁이 할매", emoji: "👵", desc: "거칠지만 애정 어린 잔소리" },
  { id: "군대 악마 조교", emoji: "👿", desc: "통제와 기강 확립 (다나까)" },
  { id: "등짝 스매싱 뿔난 엄마", emoji: "😤", desc: "생활밀착형 현실 잔소리" },
];

export const CATEGORY_COLORS: Record<string, string> = {
  식비: "#39ff14",
  "주거/통신": "#00ffff",
  교통: "#ffe600",
  "쇼핑/여가": "#ff073a",
  기타: "#bc13fe",
};

export const STORAGE_KEY = "myBuyRecords";
export const MAX_RECORDS = 12;

export const DEFAULT_EXPENDITURE: ExpenseItem[] = CATEGORIES.map((c) => ({
  category: c.name,
  amount: 0,
  type: c.type,
}));

export const pageVariants = {
  initial: { opacity: 0, y: 16 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -16 },
};
