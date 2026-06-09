import { GoogleGenerativeAI } from "@google/generative-ai";
import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { PERSONA_PROMPTS } from "@/lib/personas";
import type { ExpenseItem } from "@/lib/types";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? "" });

const CATEGORY_TYPES: Record<string, "생존" | "사치성"> = {
  식비: "생존",
  "주거/통신": "생존",
  교통: "생존",
  "쇼핑/여가": "사치성",
  기타: "사치성",
};

const CATEGORIES = ["식비", "주거/통신", "교통", "쇼핑/여가", "기타"];

const VISION_SYSTEM_PROMPT = `
당신은 가계부 스크린샷에서 지출 데이터를 추출하는 AI입니다.
이미지에서 지출 카테고리와 금액을 파악하여 아래 5개 고정 카테고리로 반드시 매핑하세요.

고정 카테고리:
- 식비: 배달음식, 외식, 장보기, 카페, 편의점(식품), 마켓컬리(식품)
- 주거/통신: 월세, 관리비, 통신비, 넷플릭스, 유튜브프리미엄, OTT 구독료
- 교통: 대중교통, 택시, 지하철, 버스, 주유비
- 쇼핑/여가: 의류, 쇼핑, 쿠팡(패션), 무신사, 취미, 술/유흥, 게임
- 기타: 위 4개에 해당하지 않는 모든 지출

응답은 반드시 아래 JSON 형식만 반환하세요. 다른 텍스트 없이 JSON만:
{
  "parsed": [
    {"category": "식비", "amount": 숫자},
    {"category": "주거/통신", "amount": 숫자},
    {"category": "교통", "amount": 숫자},
    {"category": "쇼핑/여가", "amount": 숫자},
    {"category": "기타", "amount": 숫자}
  ]
}
금액을 인식할 수 없는 카테고리는 amount를 0으로 설정하세요.
`.trim();


type ParsedExpense = ExpenseItem;

function parseJsonExpenditure(text: string): { parsed: ParsedExpense[]; sourceMonth?: string } {
  const data = JSON.parse(text);

  // mock_data.json 형식: [{month, expenditure: [{category, amount, type}]}]
  if (Array.isArray(data) && data.length > 0 && data[0]?.expenditure) {
    const last = data[data.length - 1];
    return {
      sourceMonth: last.month,
      parsed: CATEGORIES.map(cat => {
        const found = last.expenditure.find((e: { category: string; amount: number }) => e.category === cat);
        return { category: cat, amount: found?.amount ?? 0, type: CATEGORY_TYPES[cat] };
      }),
    };
  }

  // {parsed: [...]} 형식
  if (data.parsed) {
    return {
      parsed: CATEGORIES.map(cat => {
        const found = data.parsed.find((e: { category: string; amount: number }) => e.category === cat);
        return { category: cat, amount: found?.amount ?? 0, type: CATEGORY_TYPES[cat] };
      }),
    };
  }

  // {expenditure: [...]} 형식
  if (data.expenditure && Array.isArray(data.expenditure)) {
    return {
      parsed: CATEGORIES.map(cat => {
        const found = data.expenditure.find((e: { category: string; amount: number }) => e.category === cat);
        return { category: cat, amount: found?.amount ?? 0, type: CATEGORY_TYPES[cat] };
      }),
    };
  }

  throw new Error("지원하지 않는 JSON 형식입니다. (expenditure 배열 또는 월별 기록 배열 필요)");
}

function parseCsvExpenditure(text: string): ParsedExpense[] {
  const lines = text.trim().split(/\r?\n/);
  const amounts: Record<string, number> = {};

  for (const line of lines) {
    const parts = line.split(",");
    if (parts.length < 2) continue;
    const cat = parts[0].trim();
    const amount = parseInt(parts[1].replace(/[^0-9]/g, ""), 10);
    if (CATEGORY_TYPES[cat] && !isNaN(amount)) {
      amounts[cat] = amount;
    }
  }

  return CATEGORIES.map(cat => ({ category: cat, amount: amounts[cat] ?? 0, type: CATEGORY_TYPES[cat] }));
}

interface IncomeData {
  basePlanned: number;
  baseCarriedOver: number;
  baseTotal: number;
  additional: { label: string; amount: number }[];
  additionalTotal: number;
  additionalUsed: number;
  additionalPenaltyActive: boolean;
}

function computeSurplus(income: IncomeData, totalSpending: number) {
  const { baseTotal, additionalTotal } = income;

  let fromBase: number;
  let fromAdditional: number;

  if (totalSpending <= baseTotal) {
    fromBase = totalSpending;
    fromAdditional = 0;
  } else {
    fromBase = baseTotal;
    fromAdditional = Math.min(totalSpending - baseTotal, additionalTotal);
  }

  const baseSurplus = baseTotal - fromBase;
  const additionalSurplus = additionalTotal - fromAdditional;
  const totalSurplus = baseSurplus + additionalSurplus;
  const savingsRecommended = Math.round(totalSurplus * 0.5);
  const rewardBudget = totalSurplus - savingsRecommended;
  const penaltyTriggered = additionalTotal > 0 && fromAdditional / additionalTotal > 0.5;

  return { baseSurplus, additionalSurplus, totalSurplus, savingsRecommended, rewardBudget, penaltyTriggered, fromAdditional };
}

function buildAnalysisPrompt(
  persona: string,
  income: IncomeData,
  expenditure: ExpenseItem[],
  excuse: string,
  lastMonthHistory: { excuse?: string; feedback?: string } | null,
  spendingHistory: { month: string; total: number }[],
  luxurySeizeAmount: number,
  usableBudget: number,
  surplus: ReturnType<typeof computeSurplus>
): string {
  const expLines = expenditure.map(e => `- ${e.category}: ${e.amount.toLocaleString()}원`).join("\n");

  const lastMonthSection = lastMonthHistory?.excuse
    ? `\n[지난달 변명]: "${lastMonthHistory.excuse}"\n[지난달 피드백 요약]: "${lastMonthHistory.feedback ?? "없음"}"\n`
    : "";

  const historySection = spendingHistory.length > 0
    ? `\n[최근 지출 추이]:\n${spendingHistory.map(h => `- ${h.month}: ${h.total.toLocaleString()}원`).join("\n")}\n`
    : "";

  const penaltyNote = income.additionalPenaltyActive
    ? "\n⚠️ 경고: 지난달에 추가 수입 과소비 경고가 있었음에도 이번 달 또 사용했습니다. 잔소리 강도를 최대로 높이세요.\n"
    : "";

  const currentExpMap = Object.fromEntries(expenditure.map(e => [e.category, e.amount]));

  return `아래 사용자의 가계부 현황을 분석하고 반드시 JSON 형식으로만 응답하세요.
${penaltyNote}${lastMonthSection}${historySection}
[이번 달 지출]
${expLines}

[재무 현황]
- 기본 예산 총액: ${income.baseTotal.toLocaleString()}원
- 추가 수입 총액: ${income.additionalTotal.toLocaleString()}원
- 사치세 압류액: ${luxurySeizeAmount.toLocaleString()}원 (사치성 지출의 20%)
- 다음 달 가용 예산(기본): ${usableBudget.toLocaleString()}원
- 전체 잉여금: ${surplus.totalSurplus.toLocaleString()}원
- 보상 가능 금액: ${surplus.rewardBudget.toLocaleString()}원

[사용자 변명]
"${excuse}"
${lastMonthHistory?.excuse && excuse.includes(lastMonthHistory.excuse.slice(0, 5)) ? "※ 지난달 변명과 매우 유사합니다. 반드시 이를 명시적으로 언급하며 더 강하게 질책하세요." : ""}

응답 형식 (반드시 JSON만, 설명 텍스트 없음):
{
  "roast": "페르소나 말투로 매운맛 잔소리 (3~5문장, 이번 달 지출과 변명을 직접 언급, 총 300자 이내)",
  "nextMonthBudget": [
    {"category": "식비", "amount": 숫자, "delta": 숫자},
    {"category": "주거/통신", "amount": 숫자, "delta": 숫자},
    {"category": "교통", "amount": 숫자, "delta": 숫자},
    {"category": "쇼핑/여가", "amount": 숫자, "delta": 숫자},
    {"category": "기타", "amount": 숫자, "delta": 숫자}
  ],
  "rewardSuggestion": "지출 패턴 기반 구체적 보상 제안 (1~2문장, 보상 예산 명시)"
}

nextMonthBudget 규칙:
- 5개 카테고리 amount 합계는 반드시 ${usableBudget.toLocaleString()}원 이하
- delta = amount - 이번달지출액 (각 카테고리별: 식비delta = amount - ${currentExpMap["식비"] ?? 0}, 주거/통신delta = amount - ${currentExpMap["주거/통신"] ?? 0}, 교통delta = amount - ${currentExpMap["교통"] ?? 0}, 쇼핑/여가delta = amount - ${currentExpMap["쇼핑/여가"] ?? 0}, 기타delta = amount - ${currentExpMap["기타"] ?? 0})
- 사치성(쇼핑/여가, 기타) 카테고리는 이번 달보다 줄이도록 제안
- 생존(식비, 주거/통신, 교통) 카테고리는 현실적 수준 유지`.trim();
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("429") || msg.includes("Too Many Requests") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED");
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";

    // --- 파일 파싱 요청 ---
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const files = (formData.getAll("files") as File[]).filter(f => f.size > 0);

      if (!files || files.length === 0) {
        return NextResponse.json({ error: "파일이 없습니다." }, { status: 400 });
      }

      const firstFile = files[0];
      const fileName = firstFile.name.toLowerCase();
      const mimeType = firstFile.type;

      // JSON 파일 처리
      if (mimeType === "application/json" || fileName.endsWith(".json")) {
        try {
          const text = await firstFile.text();
          const { parsed, sourceMonth } = parseJsonExpenditure(text);
          return NextResponse.json({ parsed, sourceMonth });
        } catch (err: unknown) {
          return NextResponse.json(
            { error: "PARSE_FAILED", message: err instanceof Error ? err.message : "JSON 파싱 실패" },
            { status: 422 }
          );
        }
      }

      // CSV 파일 처리
      if (mimeType === "text/csv" || fileName.endsWith(".csv")) {
        try {
          const text = await firstFile.text();
          const parsed = parseCsvExpenditure(text);
          return NextResponse.json({ parsed });
        } catch (err: unknown) {
          return NextResponse.json(
            { error: "PARSE_FAILED", message: err instanceof Error ? err.message : "CSV 파싱 실패" },
            { status: 422 }
          );
        }
      }

      // 이미지 파일 처리 (Vision AI)
      if (mimeType.startsWith("image/") || /\.(jpe?g|png|gif|webp)$/.test(fileName)) {
        const imageFiles = files.filter(f => f.type.startsWith("image/") || /\.(jpe?g|png|gif|webp)$/.test(f.name.toLowerCase()));

        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

        const imageParts = await Promise.all(
          imageFiles.map(async (file) => {
            const arrayBuffer = await file.arrayBuffer();
            const base64 = Buffer.from(arrayBuffer).toString("base64");
            const imgMime = (file.type || "image/jpeg") as "image/jpeg" | "image/png" | "image/gif" | "image/webp";
            return { inlineData: { data: base64, mimeType: imgMime } };
          })
        );

        const prompt = `${VISION_SYSTEM_PROMPT}\n\n이 가계부 스크린샷들에서 지출 내역을 추출하여 종합해주세요.`;

        let raw: string;
        try {
          const result = await model.generateContent([prompt, ...imageParts]);
          raw = result.response.text();
        } catch (err: unknown) {
          if (isQuotaError(err)) {
            return NextResponse.json(
              { error: "QUOTA_EXCEEDED", message: "AI 비전 분석 한도 초과: 잠시 후 다시 시도해주세요." },
              { status: 429 }
            );
          }
          return NextResponse.json({ error: "PARSE_FAILED" }, { status: 422 });
        }

        try {
          const jsonMatch = raw.match(/\{[\s\S]*\}/);
          if (!jsonMatch) throw new Error("JSON not found");
          const parsed = JSON.parse(jsonMatch[0]);

          const enriched = (parsed.parsed as { category: string; amount: number }[]).map((item) => ({
            ...item,
            type: CATEGORY_TYPES[item.category] ?? "기타",
          }));

          const result2 = CATEGORIES.map(cat => {
            const found = enriched.find(e => e.category === cat);
            return { category: cat, amount: found?.amount ?? 0, type: CATEGORY_TYPES[cat] };
          });

          return NextResponse.json({ parsed: result2 });
        } catch {
          return NextResponse.json({ error: "PARSE_FAILED" }, { status: 422 });
        }
      }

      return NextResponse.json({ error: "PARSE_FAILED", message: "지원하지 않는 파일 형식입니다. (JSON, CSV, 이미지 사용 가능)" }, { status: 422 });
    }

    // --- 잔소리 + 예산 구조조정 요청 ---
    const body = await req.json();
    const { persona, income, expenditure, excuse, lastMonthHistory, spendingHistory } = body as {
      persona: string;
      income: IncomeData;
      expenditure: ExpenseItem[];
      excuse: string;
      lastMonthHistory: { excuse?: string; feedback?: string } | null;
      spendingHistory: { month: string; total: number }[];
    };

    if (!persona || !income || !expenditure || excuse === undefined) {
      return NextResponse.json({ error: "필수 파라미터 누락" }, { status: 400 });
    }

    const totalSpending = expenditure.reduce((s, e) => s + e.amount, 0);
    const luxuryTotal = expenditure
      .filter(e => CATEGORY_TYPES[e.category] === "사치성")
      .reduce((s, e) => s + e.amount, 0);

    const luxurySeizeAmount = Math.round(luxuryTotal * 0.2);
    const usableBudget = Math.max(0, income.basePlanned - luxurySeizeAmount);
    const surplus = computeSurplus(income, totalSpending);

    const personaSystemPrompt = PERSONA_PROMPTS[persona] ?? PERSONA_PROMPTS["팩트폭행 회계사"];
    const prompt = buildAnalysisPrompt(
      persona, income, expenditure, excuse,
      lastMonthHistory, spendingHistory ?? [],
      luxurySeizeAmount, usableBudget, surplus
    );

    const aiResponse = await anthropic.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 1024,
      system: personaSystemPrompt,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = aiResponse.content[0].type === "text" ? aiResponse.content[0].text : "";

    let aiData: {
      roast?: string;
      nextMonthBudget?: { category: string; amount: number; delta: number }[];
      rewardSuggestion?: string;
    } = {};

    try {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("JSON not found");
      aiData = JSON.parse(jsonMatch[0]);
    } catch {
      aiData = { roast: raw, nextMonthBudget: [], rewardSuggestion: "" };
    }

    return NextResponse.json({
      roast: aiData.roast ?? "",
      nextMonthBudget: aiData.nextMonthBudget ?? [],
      luxurySeizeAmount,
      baseSurplus: surplus.baseSurplus,
      additionalSurplus: surplus.additionalSurplus,
      totalSurplus: surplus.totalSurplus,
      savingsRecommended: surplus.savingsRecommended,
      rewardBudget: surplus.rewardBudget,
      rewardSuggestion: aiData.rewardSuggestion ?? "",
      penaltyTriggered: surplus.penaltyTriggered,
    });
  } catch (err: unknown) {
    console.error("[API Error]", err);
    if (isQuotaError(err)) {
      return NextResponse.json(
        { error: "QUOTA_EXCEEDED", message: "AI 분석 한도 초과: 잠시 후 다시 시도해주세요." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "SERVER_ERROR", message: err instanceof Error ? err.message : "알 수 없는 에러" },
      { status: 500 }
    );
  }
}
