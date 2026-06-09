import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { PERSONA_PROMPTS } from "@/lib/personas";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? "" });

const CATEGORIES = ["식비", "주거/통신", "교통", "쇼핑/여가", "기타"];

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("429") || msg.includes("Too Many Requests") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED");
}

interface BudgetItem { category: string; amount: number; }
interface IncomingMessage { role: "user" | "assistant"; text: string; }

export async function POST(req: NextRequest) {
  try {
    const { persona, currentBudget, income, messages, userMessage } = await req.json() as {
      persona: string;
      currentBudget: BudgetItem[];
      income: number;
      messages: IncomingMessage[];
      userMessage: string;
    };

    const personaBase = PERSONA_PROMPTS[persona] ?? PERSONA_PROMPTS["팩트폭행 회계사"];
    const budgetLines = currentBudget.map(b => `  - ${b.category}: ${b.amount.toLocaleString()}원`).join("\n");

    const systemPrompt = `${personaBase}

사용자의 가계부 예산 상담을 합니다.

[현재 예산 현황]
- 기본 예산 총액: ${income.toLocaleString()}원
${budgetLines}

[응답 규칙]
1. 항상 페르소나 말투로 답하세요 (2~4문장)
2. 예산 재배분 제안이 필요한 질문일 때만 adjustments를 포함하세요
3. 단순 질문/대화는 reply만 반환하세요
4. 반드시 아래 JSON 형식으로만 응답하세요 (다른 텍스트 없음):

{
  "reply": "페르소나 말투 대답",
  "adjustments": [
    {"category": "카테고리명", "newAmount": 숫자}
  ]
}

adjustments 규칙:
- 카테고리는 반드시 이 5개 중 하나: ${CATEGORIES.join(", ")}
- 조정이 필요한 카테고리만 포함 (모든 카테고리 불필요)
- 조정 합계가 기본 예산 총액(${income.toLocaleString()}원)을 초과하지 않도록`.trim();

    const conversationMessages = [
      ...messages.map(m => ({ role: m.role, content: m.text })),
      { role: "user" as const, content: userMessage },
    ];

    const response = await anthropic.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 1024,
      system: systemPrompt,
      messages: conversationMessages,
    });

    const raw = response.content[0].type === "text" ? response.content[0].text : "";

    let data: { reply?: string; adjustments?: { category: string; newAmount: number }[] } = {};
    try {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) data = JSON.parse(jsonMatch[0]);
    } catch {
      data = { reply: raw };
    }

    return NextResponse.json({
      reply: data.reply ?? raw,
      adjustments: data.adjustments ?? null,
    });
  } catch (err: unknown) {
    console.error("[Chat API Error]", err);
    if (isQuotaError(err)) {
      return NextResponse.json(
        { error: "QUOTA_EXCEEDED", message: "AI 대화 한도 초과: 잠시 후 다시 시도해주세요." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "대화 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
