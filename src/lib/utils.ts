import type { MonthRecord } from "./types";
import { STORAGE_KEY, MAX_RECORDS } from "./constants";
import { SEED_RECORDS } from "./seedData";

export function fmt(n: number): string {
  return n.toLocaleString("ko-KR");
}

export function parseNum(s: string): number {
  const n = parseInt(s.replace(/[^0-9]/g, ""), 10);
  return isNaN(n) ? 0 : n;
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonth(m: string): string {
  const [y, mo] = m.split("-");
  return `${y}년 ${parseInt(mo)}월`;
}

export function loadRecords(): MonthRecord[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveRecords(records: MonthRecord[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(-MAX_RECORDS)));
}

export function seedIfEmpty(): void {
  if (typeof window === "undefined") return;
  if (loadRecords().length === 0) {
    saveRecords(SEED_RECORDS);
  }
}

export function getCarryover(records: MonthRecord[]): {
  base: number;
  additional: number;
  penaltyActive: boolean;
} {
  const last = [...records].reverse().find((r) => r.applied);
  if (!last) return { base: 0, additional: 0, penaltyActive: false };
  return {
    base: last.analysis.baseSurplus,
    additional: last.analysis.additionalSurplus,
    penaltyActive: last.spending.penaltyTriggered,
  };
}
