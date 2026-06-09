export type ViewState = 0 | 1 | 2 | 3;

export interface AdditionalItem {
  label: string;
  amount: number;
}

export interface ExpenseItem {
  category: string;
  amount: number;
  type: "생존" | "사치성";
}

export interface AnalysisResult {
  roast: string;
  nextMonthBudget: { category: string; amount: number; delta: number }[];
  luxurySeizeAmount: number;
  baseSurplus: number;
  additionalSurplus: number;
  totalSurplus: number;
  savingsRecommended: number;
  rewardBudget: number;
  rewardSuggestion: string;
  penaltyTriggered: boolean;
}

export interface MonthRecord {
  month: string;
  income: {
    basePlanned: number;
    baseCarriedOver: number;
    baseTotal: number;
    additional: AdditionalItem[];
    additionalTotal: number;
  };
  expenditure: ExpenseItem[];
  persona: string;
  excuse: string;
  spending: {
    total: number;
    fromBase: number;
    fromAdditional: number;
    additionalUsageRate: number;
    penaltyTriggered: boolean;
  };
  analysis: AnalysisResult;
  applied: boolean;
}
