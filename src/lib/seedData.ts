import type { MonthRecord } from "./types";

export const SEED_RECORDS: MonthRecord[] = [
  {
    month: "2026-03",
    income: {
      basePlanned: 1500000,
      baseCarriedOver: 0,
      baseTotal: 1500000,
      additional: [{ label: "알바비", amount: 300000 }],
      additionalTotal: 300000,
    },
    expenditure: [
      { category: "식비", amount: 350000, type: "생존" },
      { category: "주거/통신", amount: 450000, type: "생존" },
      { category: "교통", amount: 60000, type: "생존" },
      { category: "쇼핑/여가", amount: 340000, type: "사치성" },
      { category: "기타", amount: 150000, type: "사치성" },
    ],
    persona: "팩트폭행 회계사",
    excuse: "3월은 새 학기라 여러 가지 필요한 게 많았어요. 쇼핑도 꼭 필요한 것만 샀는데...",
    spending: {
      total: 1350000,
      fromBase: 1350000,
      fromAdditional: 0,
      additionalUsageRate: 0,
      penaltyTriggered: false,
    },
    analysis: {
      roast:
        "데이터를 분석하겠습니다. 쇼핑/여가+기타 지출이 490,000원으로 총 지출의 36.3%를 차지합니다. '필요한 것만 샀다'는 변명은 통계적으로 소비 합리화의 전형적 패턴입니다. 수학적으로 이번 달은 그나마 기본 예산 내에 수렴했으나, 사치성 지출 비중은 권장 수준의 1.8배입니다.",
      nextMonthBudget: [
        { category: "식비", amount: 350000, delta: 0 },
        { category: "주거/통신", amount: 450000, delta: 0 },
        { category: "교통", amount: 60000, delta: 0 },
        { category: "쇼핑/여가", amount: 270000, delta: -70000 },
        { category: "기타", amount: 120000, delta: -30000 },
      ],
      luxurySeizeAmount: 98000,
      baseSurplus: 150000,
      additionalSurplus: 300000,
      totalSurplus: 450000,
      savingsRecommended: 225000,
      rewardBudget: 225000,
      rewardSuggestion:
        "잉여금 225,000원 중 보상 예산 내에서 평소 즐겨 가는 카페 방문이나 소품 구매를 추천합니다.",
      penaltyTriggered: false,
    },
    applied: true,
  },
  {
    month: "2026-04",
    income: {
      basePlanned: 1500000,
      baseCarriedOver: 150000,
      baseTotal: 1650000,
      additional: [
        { label: "친구 상환", amount: 200000 },
        { label: "전달 이월", amount: 300000 },
      ],
      additionalTotal: 500000,
    },
    expenditure: [
      { category: "식비", amount: 420000, type: "생존" },
      { category: "주거/통신", amount: 450000, type: "생존" },
      { category: "교통", amount: 80000, type: "생존" },
      { category: "쇼핑/여가", amount: 720000, type: "사치성" },
      { category: "기타", amount: 380000, type: "사치성" },
    ],
    persona: "국밥집 욕쟁이 할매",
    excuse:
      "4월에 친구 생일이랑 봄 여행 준비하다 보니 좀 많이 썼어요. 친구가 빌려간 돈 받은 거 있어서 괜찮다 생각했는데...",
    spending: {
      total: 2050000,
      fromBase: 1650000,
      fromAdditional: 400000,
      additionalUsageRate: 0.8,
      penaltyTriggered: true,
    },
    analysis: {
      roast:
        "아이고 이 화상아! 지난달 이월금 15만원에다가 친구한테 받은 돈까지 다 털어먹었구만! 쇼핑에 72만원, 기타에 38만원이 뭐꼬! 봄 여행이 뭐가 그리 급해서 추가 수입 80%를 갖다 바쳤어? 당장 굶어죽게 생겼구마는 다음 달부터 정신 똑바로 차려야 할 낀데!",
      nextMonthBudget: [
        { category: "식비", amount: 400000, delta: -20000 },
        { category: "주거/통신", amount: 450000, delta: 0 },
        { category: "교통", amount: 80000, delta: 0 },
        { category: "쇼핑/여가", amount: 250000, delta: -470000 },
        { category: "기타", amount: 100000, delta: -280000 },
      ],
      luxurySeizeAmount: 220000,
      baseSurplus: 0,
      additionalSurplus: 100000,
      totalSurplus: 100000,
      savingsRecommended: 50000,
      rewardBudget: 50000,
      rewardSuggestion:
        "이번 달은 너무 써버려서 보상 예산이 50,000원밖에 없습니다. 편의점 디저트 한 번으로 마무리하세요.",
      penaltyTriggered: true,
    },
    applied: true,
  },
  {
    month: "2026-05",
    income: {
      basePlanned: 1500000,
      baseCarriedOver: 0,
      baseTotal: 1500000,
      additional: [
        { label: "당근마켓 판매", amount: 50000 },
        { label: "전달 이월", amount: 100000 },
      ],
      additionalTotal: 150000,
    },
    expenditure: [
      { category: "식비", amount: 360000, type: "생존" },
      { category: "주거/통신", amount: 450000, type: "생존" },
      { category: "교통", amount: 65000, type: "생존" },
      { category: "쇼핑/여가", amount: 350000, type: "사치성" },
      { category: "기타", amount: 120000, type: "사치성" },
    ],
    persona: "군대 악마 조교",
    excuse: "지난달 반성하고 이번 달은 진짜 아끼려고 노력했어요. 쇼핑도 꼭 필요한 것만 샀고요.",
    spending: {
      total: 1345000,
      fromBase: 1345000,
      fromAdditional: 0,
      additionalUsageRate: 0,
      penaltyTriggered: false,
    },
    analysis: {
      roast:
        "차렷! 지난달 추가 수입 과소비 경고 이후 이번 달 총 지출 1,345,000원으로 기본 예산 내 복귀했습니다! 정신 상태 일부 회복 확인됐습니다! 다만 쇼핑/여가 350,000원, 아직 방심은 이릅니다! 다음 달도 이 기강 상태를 유지하면 훈련병 딱지를 떼줄 수도 있겠습니다!",
      nextMonthBudget: [
        { category: "식비", amount: 360000, delta: 0 },
        { category: "주거/통신", amount: 450000, delta: 0 },
        { category: "교통", amount: 65000, delta: 0 },
        { category: "쇼핑/여가", amount: 280000, delta: -70000 },
        { category: "기타", amount: 96000, delta: -24000 },
      ],
      luxurySeizeAmount: 94000,
      baseSurplus: 155000,
      additionalSurplus: 150000,
      totalSurplus: 305000,
      savingsRecommended: 152500,
      rewardBudget: 152500,
      rewardSuggestion:
        "이번 달 절약에 성공했습니다. 보상 예산 152,500원으로 좋아하는 식당에서 맛있는 한 끼나 오랫동안 갖고 싶었던 소품을 구매해 보세요.",
      penaltyTriggered: false,
    },
    applied: true,
  },
];
