# 내돈내산 방구석 청문회 — 코드 이해 문서

## 목차
1. [프로젝트 구조](#1-프로젝트-구조)
2. [데이터 흐름 전체 개요](#2-데이터-흐름-전체-개요)
3. [핵심 타입 정의](#3-핵심-타입-정의)
4. [화면(View) 구조](#4-화면view-구조)
5. [상태 관리 — page.tsx](#5-상태-관리--pagetsx)
6. [API 라우트](#6-api-라우트)
7. [핵심 비즈니스 로직](#7-핵심-비즈니스-로직)
8. [AI 에이전트 연동](#8-ai-에이전트-연동)
9. [로컬 스토리지 & 영속성](#9-로컬-스토리지--영속성)
10. [공유 유틸리티 & 상수](#10-공유-유틸리티--상수)

---

## 1. 프로젝트 구조

```
src/
├── app/
│   ├── page.tsx                  # 루트 컴포넌트, 전체 상태 관리
│   ├── layout.tsx                # 메타데이터, 전역 폰트
│   ├── globals.css               # 다크 테마, 네온 색상 커스텀 프로퍼티
│   ├── api/
│   │   ├── analyze/route.ts      # POST: 파일 파싱 + AI 분석 (단일 엔드포인트)
│   │   └── chat/route.ts         # POST: 실시간 챗봇
│   ├── components/
│   │   ├── views/
│   │   │   ├── View0Home.tsx     # 대시보드 (홈)
│   │   │   ├── View1Income.tsx   # 수입 입력
│   │   │   ├── View2Expense.tsx  # 지출 입력 + 페르소나 선택
│   │   │   └── View3Result.tsx   # AI 분석 결과
│   │   ├── ChatPanel.tsx         # 슬라이드인 챗봇 패널
│   │   ├── DonutChart.tsx        # SVG 도넛 차트
│   │   └── NumInput.tsx          # 숫자 전용 입력 컴포넌트
│   └── hooks/
│       └── useTypingAnimation.ts # 잔소리 타이핑 효과 훅
├── lib/
│   ├── types.ts                  # 전체 타입 정의 (단일 소스)
│   ├── constants.ts              # 카테고리, 페르소나, 색상, 스토리지 키
│   ├── personas.ts               # AI 시스템 프롬프트 + 환영 메시지
│   ├── utils.ts                  # localStorage I/O, 날짜, 숫자 포맷
│   └── seedData.ts               # 최초 방문 시 주입할 더미 3개월치 데이터
data/
└── mock/                         # 파일 업로드 테스트용 샘플 JSON (저장소 아님)
    ├── 2026-03.json
    ├── 2026-04.json
    └── 2026-05.json
```

---

## 2. 데이터 흐름 전체 개요

```
[View0: 홈]
  ↓ additionalItems 입력 (추가 수입)
  ↓ onNext()

[View1: 수입]
  ↓ basePlanned 입력
  ↓ onNext()

[View2: 지출]
  ↓ 파일 업로드 → POST /api/analyze (multipart)
  │               → Gemini Vision / JSON / CSV 파싱
  │               ← { parsed: ExpenseItem[] }
  ↓ expenditure 수동 수정 가능
  ↓ persona + excuse 선택/입력
  ↓ onStartAnalysis() → POST /api/analyze (JSON)
                       → Claude Opus: 잔소리 + 예산안 + 보상
                       ← AnalysisResult

[View3: 결과]
  ↓ 결과 확인 (잔소리, 도넛차트, 예산재조정, 잉여금)
  ↓ onApply() → MonthRecord 생성 → localStorage 저장
               → 다음 달 이월금 계산 → setCarryover()
               → View0으로 복귀

[ChatPanel: 언제든지 오픈 가능 (View2, View3)]
  ↓ 메시지 입력 → POST /api/chat
               → Claude Opus: 페르소나 말투 답변 + 선택적 adjustments
               ← { reply, adjustments? }
  ↓ "적용하기" → onAdjust() → page.tsx setExpenditure() 실시간 반영
```

---

## 3. 핵심 타입 정의

`src/lib/types.ts` — 전체 타입의 단일 소스. 모든 컴포넌트와 API 라우트가 이 파일을 참조한다.

```typescript
// 화면 번호 (0~3)
type ViewState = 0 | 1 | 2 | 3;

// 추가 수입 항목 (label + amount 쌍)
interface AdditionalItem { label: string; amount: number; }

// 5개 고정 카테고리 지출 항목
interface ExpenseItem {
  category: string;
  amount: number;
  type: "생존" | "사치성";
}

// AI 분석 응답 전체 (서버가 계산하는 수치 + AI가 생성하는 텍스트 혼합)
interface AnalysisResult {
  roast: string;                                        // AI 생성
  nextMonthBudget: { category; amount; delta }[];       // AI 생성
  rewardSuggestion: string;                             // AI 생성
  luxurySeizeAmount: number;                            // 서버 계산
  baseSurplus: number;                                  // 서버 계산
  additionalSurplus: number;                            // 서버 계산
  totalSurplus: number;                                 // 서버 계산
  savingsRecommended: number;                           // 서버 계산
  rewardBudget: number;                                 // 서버 계산
  penaltyTriggered: boolean;                            // 서버 계산
}

// 한 달치 완성 기록 (localStorage에 저장되는 단위)
interface MonthRecord {
  month: string;           // "YYYY-MM"
  income: { basePlanned, baseCarriedOver, baseTotal, additional[], additionalTotal };
  expenditure: ExpenseItem[];
  persona: string;
  excuse: string;
  spending: { total, fromBase, fromAdditional, additionalUsageRate, penaltyTriggered };
  analysis: AnalysisResult;
  applied: boolean;
}
```

---

## 4. 화면(View) 구조

### View0Home — 홈 대시보드
- **역할**: 선택 월 요약 카드, 최근 3개월 지출 추이 바 차트, 과거 기록 아코디언, 추가 수입 입력 폼
- **중요 props**: `records`, `additionalItems / setAdditionalItems`, `selectedMonth / setSelectedMonth`
- **특이사항**: 추가 수입(`additionalItems`)은 View0에서만 입력한다. View1에는 전달하지 않는다.
- **리셋 UX**: 휴지통 아이콘 → 확인 버튼 2단계 확인 후 localStorage 전체 삭제

### View1Income — 기본 수입 입력
- **역할**: 월 고정 예산(`basePlanned`) 입력, 이월금 표시
- **진행 조건**: `baseTotal > 0` (basePlanned OR baseCarriedOver 중 하나 이상)
- **패널티 배너**: `penaltyActive === true`이면 빨간 경고 표시

### View2Expense — 지출 입력
- **역할**: 파일 업로드(이미지/JSON/CSV), 카테고리별 금액 수정 폼, 페르소나 선택, 변명 입력
- **드래그앤드롭**: `isDragging` 상태로 네온 글로우 + 펄스 애니메이션 전환
- **파일 처리 흐름**: `handleFileChange()` → `FormData` → `POST /api/analyze` → `setExpenditure()`
- **진행 조건**: `totalExpense > 0 && excuse.trim().length > 0`

### View3Result — 결과 대시보드
- **역할**: 잔소리 타이핑 애니메이션, 도넛 차트 2개(이번달/제안), 예산 재조정 테이블, 잉여금 박스, 보상 제안
- **타이핑 스킵**: 잔소리 박스 클릭 시 `roastSkipped = true` → 전체 텍스트 즉시 표시
- **적자 감지**: `totalExpense > totalIncome` → 빨간 경고 배너, 이월 없음

### ChatPanel — 실시간 챗봇
- **역할**: 슬라이드인 패널, 페르소나 말투 대화, AI 예산 조정 제안 카드
- **조정 카드 흐름**: AI가 `adjustments` 배열 반환 → 카드로 렌더링 → "적용하기" 클릭 → `onAdjust()` → `page.tsx:setExpenditure()` 즉시 반영
- **환영 메시지**: 패널 최초 오픈 시 `WELCOME_MESSAGES[persona]`를 첫 메시지로 주입

---

## 5. 상태 관리 — page.tsx

모든 전역 상태는 `page.tsx`에 집중되어 있다. 컴포넌트들은 필요한 값만 props로 받는다.

```
┌─────────────────────────────────────────────────────────┐
│ page.tsx                                                 │
│                                                          │
│ Income State          Expense State       Analysis State │
│  basePlanned           expenditure[]       analysisResult│
│  additionalItems[]     selectedPersona     isAnalyzing   │
│                        excuse              analyzeError  │
│                                                          │
│ Persisted State        UI State                          │
│  records[]             currentView (0-3)                 │
│  carryover             selectedMonth                     │
│  { base,               isChatOpen                       │
│    additional,                                           │
│    penaltyActive }                                       │
└─────────────────────────────────────────────────────────┘
```

**파생값 (useMemo 없이 렌더마다 계산)**
```typescript
baseCarriedOver  = carryover.base
additionalCarriedOver = carryover.additional
baseTotal        = basePlanned + baseCarriedOver
additionalTotal  = Σ(additionalItems) + additionalCarriedOver
totalBudget      = baseTotal + additionalTotal
```

**주요 핸들러**
| 핸들러 | 역할 |
|--------|------|
| `handleStartAnalysis()` | `POST /api/analyze` 호출, 결과를 `analysisResult`에 저장 |
| `handleChatAdjust()` | ChatPanel의 조정 제안을 `expenditure[]`에 반영 |
| `handleApply()` | `MonthRecord` 생성 → localStorage 저장 → 이월금 갱신 → 다음 달로 이동 |

---

## 6. API 라우트

### POST /api/analyze

**Content-Type에 따라 두 가지 모드로 분기한다.**

#### 모드 1: 파일 파싱 (`multipart/form-data`)

```
요청: FormData { files: File[] }

파일 타입 분기:
  .json  → parseJsonExpenditure()  (3가지 JSON 포맷 지원)
  .csv   → parseCsvExpenditure()   (카테고리, 금액 CSV)
  image  → Gemini 2.0 Flash Vision AI

응답: { parsed: ExpenseItem[], sourceMonth?: string }
실패: { error: "PARSE_FAILED" | "QUOTA_EXCEEDED", message }
```

**JSON 파싱 지원 포맷 (3종)**
```
① [{ month, expenditure: [{category, amount, type}] }]   ← MonthRecord 배열
② { parsed: [{category, amount}] }                       ← API 응답 재업로드
③ { expenditure: [{category, amount}] }                  ← 단일 MonthRecord
```

#### 모드 2: AI 분석 (`application/json`)

```
요청: { persona, income, expenditure[], excuse, lastMonthHistory?, spendingHistory? }

서버 계산 (결정론적):
  luxurySeizeAmount = Σ(사치성 지출) × 20%
  usableBudget      = basePlanned - luxurySeizeAmount
  surplus           = computeSurplus(income, totalSpending)
  penaltyTriggered  = additionalUsed / additionalTotal > 50%

AI 생성 (Claude Opus):
  roast             = 페르소나 잔소리 (300자 이내)
  nextMonthBudget[] = 카테고리별 다음 달 예산 제안
  rewardSuggestion  = 지출 패턴 기반 보상 제안

응답: AnalysisResult (서버 계산값 + AI 생성값 합산)
```

### POST /api/chat

```
요청: { persona, currentBudget[], income, messages[], userMessage }

처리:
  1. PERSONA_PROMPTS[persona] + 현재 예산 현황을 system prompt로 조합
  2. 대화 히스토리 포함해서 Claude Opus에 전달
  3. JSON 파싱: { reply, adjustments? }

응답: { reply: string, adjustments: { category, newAmount }[] | null }
```

---

## 7. 핵심 비즈니스 로직

### 이중 풀 수입 구조

수입은 두 개의 독립적인 풀로 분리되어 이월 시에도 섞이지 않는다.

```
계획된 예산 풀  = basePlanned + baseCarriedOver (전달 이월)
추가 수입 풀    = Σ(additionalItems) + additionalCarriedOver (전달 이월)
```

### 지출 역산 (computeSurplus)

```typescript
// src/app/api/analyze/route.ts:112
if (totalSpending <= baseTotal) {
  fromBase       = totalSpending;   // 기본 예산만으로 충당
  fromAdditional = 0;
} else {
  fromBase       = baseTotal;
  fromAdditional = Math.min(totalSpending - baseTotal, additionalTotal);
}
baseSurplus       = baseTotal       - fromBase
additionalSurplus = additionalTotal - fromAdditional
totalSurplus      = baseSurplus + additionalSurplus
savingsRecommended = round(totalSurplus × 50%)
rewardBudget       = totalSurplus - savingsRecommended
```

### 이월 규칙 (getCarryover)

```typescript
// src/lib/utils.ts:44
// applied === true인 가장 최근 기록에서 추출
carryover.base       = last.analysis.baseSurplus      // 다음 달 계획된 예산에 합산
carryover.additional = last.analysis.additionalSurplus // 다음 달 추가 수입 풀에 별도 기록
carryover.penaltyActive = last.spending.penaltyTriggered
```

### 패널티 발동 조건

```
additionalUsed / additionalTotal > 50%
→ 다음 달 View1 진입 시 경고 배너 표시
→ AI 분석 시 잔소리 강도 최대 상향 (프롬프트에 ⚠️ 경고 주입)
```

### 사치세 압류

```
luxurySeizeAmount = Σ(쇼핑/여가 + 기타) × 20%
usableBudget      = basePlanned - luxurySeizeAmount
→ AI nextMonthBudget 5개 카테고리 합계 ≤ usableBudget
```

### 연속성 피드백 (변명 반복 감지)

```typescript
// src/app/api/analyze/route.ts:186
excuse.includes(lastMonthHistory.excuse.slice(0, 5))
→ AI 프롬프트에 "지난달 변명과 매우 유사" 플래그 주입 → 강도 상향
```

---

## 8. AI 에이전트 연동

### 모델 배분

| 역할 | 모델 | 파일 |
|------|------|------|
| 가계부 이미지 파싱 | Gemini 2.0 Flash (`gemini-2.0-flash`) | `api/analyze/route.ts` |
| 잔소리 + 예산 재조정 + 보상 제안 | Claude Opus (`claude-opus-4-8`) | `api/analyze/route.ts` |
| 실시간 챗봇 | Claude Opus (`claude-opus-4-8`) | `api/chat/route.ts` |

### 프롬프트 구조 (분석)

```
[system] PERSONA_PROMPTS[persona]         ← personas.ts에서 주입
[user]   buildAnalysisPrompt(...)
           - ⚠️ 패널티 경고 (조건부)
           - [지난달 변명] (조건부)
           - [최근 지출 추이] (조건부)
           - [이번 달 지출] 카테고리별 금액
           - [재무 현황] 예산, 압류액, 잉여금
           - [사용자 변명]
           - 응답 형식 (JSON 강제)
           - nextMonthBudget 규칙 (총액 제약, 각 카테고리 delta 공식)
```

### AI가 생성하는 필드 vs 서버가 계산하는 필드

| 필드 | 담당 | 이유 |
|------|------|------|
| `roast` | AI | 자연어, 창의성 필요 |
| `nextMonthBudget[].amount/delta` | AI | 예산 협상은 맥락 판단 필요 |
| `rewardSuggestion` | AI | 패턴 기반 추천 |
| `luxurySeizeAmount`, `surplus*`, `penaltyTriggered` | 서버 | 결정론적 산술, AI에 맡기면 불안정 |

### Quota 에러 처리

두 라우트 모두 `isQuotaError()` 헬퍼로 429/Too Many Requests/RESOURCE_EXHAUSTED를 감지해 `{ error: "QUOTA_EXCEEDED" }` (HTTP 429)로 응답한다. 프론트엔드는 이 에러코드를 구분해 사용자 친화적 메시지를 표시한다.

---

## 9. 로컬 스토리지 & 영속성

### 저장 구조

```
localStorage["myBuyRecords"] = JSON.stringify(MonthRecord[])
                               ↑ 최대 12개, FIFO로 오래된 것 삭제
```

### 유틸리티 함수 (src/lib/utils.ts)

| 함수 | 역할 |
|------|------|
| `loadRecords()` | localStorage에서 MonthRecord[] 로드, SSR 안전 처리 |
| `saveRecords(records)` | slice(-12) 후 localStorage에 저장 |
| `getCarryover(records)` | `applied === true`인 최신 기록에서 이월금 추출 |
| `seedIfEmpty()` | 레코드 없을 때 SEED_RECORDS 주입 (최초 방문 UX) |
| `getCurrentMonth()` | "YYYY-MM" 형식 현재 월 반환 |
| `formatMonth(m)` | "2026-05" → "2026년 5월" |
| `fmt(n)` | 숫자를 한국어 천 단위 콤마 포맷 |

### 데이터 생명주기

```
앱 시작
  └─ seedIfEmpty() → loadRecords() → setRecords() + setCarryover()

View2 청문회 시작
  └─ handleStartAnalysis() → API 호출 → setAnalysisResult() (메모리만)

View3 "다음 달 예산 확정"
  └─ handleApply()
      ├─ MonthRecord 생성
      ├─ saveRecords() → localStorage 갱신
      ├─ setCarryover() → 다음 달 이월금 반영
      └─ selectedMonth +1개월 자동 이동

홈 초기화 버튼
  └─ localStorage.removeItem(STORAGE_KEY)
     setRecords([])
     setCarryover({ base:0, additional:0, penaltyActive:false })
```

---

## 10. 공유 유틸리티 & 상수

### src/lib/constants.ts

```typescript
CATEGORIES       // 5개 카테고리 정의 (name + type)
PERSONAS         // 4개 페르소나 정의 (id + emoji + desc)
CATEGORY_COLORS  // 차트용 네온 컬러 매핑
STORAGE_KEY      // "myBuyRecords"
MAX_RECORDS      // 12
DEFAULT_EXPENDITURE // 초기 0원 ExpenseItem[] (CATEGORIES에서 생성)
pageVariants     // Framer Motion 공통 페이지 전환 애니메이션
```

### src/lib/personas.ts

```typescript
PERSONA_PROMPTS   // Record<string, string> — Claude system prompt 4종
WELCOME_MESSAGES  // Record<string, string> — ChatPanel 최초 메시지 4종
```

### src/app/components/NumInput.tsx

숫자 입력 전용 컴포넌트. 천 단위 콤마 표시 상태를 유지하면서 실제 value는 `number`로 `onChange`에 전달한다.

### src/app/hooks/useTypingAnimation.ts

```typescript
useTypingAnimation(text: string, speed = 18): string
// text가 바뀌면 setDisplayed("")로 리셋 후 인터벌로 한 글자씩 추가
// speed 기본값 18ms/글자 (PRD §10 명세와 일치)
// 컴포넌트 언마운트 시 clearInterval 보장
```

---

## 부록: 환경 변수

```bash
GEMINI_API_KEY      # Gemini 2.0 Flash Vision 파싱용
ANTHROPIC_API_KEY   # Claude Opus 분석/챗봇용
```

두 키 모두 서버사이드 Route Handler에서만 사용되며 클라이언트에 노출되지 않는다.
