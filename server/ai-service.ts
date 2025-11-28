import OpenAI from "openai";
import { EngineTestRequest, EngineTestPlan, TestStep } from "@shared/schema";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
// OpenAI API 키가 없으면 AI 기능은 비활성화됨
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

if (!process.env.OPENAI_API_KEY) {
  console.warn("⚠️  OPENAI_API_KEY is not set. AI features will be disabled.");
}

export interface AIRecommendationRequest {
  vehicleInfo: {
    manufacturer: string;
    model: string;
    year: string;
    engineType: string;
    displacement?: string;
    hasTurbo?: boolean;
    currentOil?: string;
  };
  drivingConditions: {
    annualMileage: string;
    drivingPattern: string;
    trafficFrequency: string;
    highwayRatio: string;
    shortTripFrequency: string;
    aggressiveDrivingFrequency: string;
  };
  environmentalFactors: {
    region: string;
    seasonalCharacteristics: string;
    parkingEnvironment: string;
    maintenanceInterval: string;
    oilPreference?: string;
    budgetLevel: string;
  };
  candidateOils: Array<{
    viscosity: string;
    brands: Array<{
      brand: string;
      product: string;
      price: string;
      baseOil?: string;
      additives?: string;
      approvals?: string[];
    }>;
  }>;
}

export interface AIRecommendationResponse {
  primaryRecommendation: {
    viscosity: string;
    confidence: number;
    reasoning: string;
  };
  brandRanking: Array<{
    brand: string;
    rank: number;
    reasoning: string;
  }>;
  maintenanceTips: string[];
  warnings?: string[];
  aiConfidence: number;
}

export async function getAIRecommendation(request: AIRecommendationRequest): Promise<AIRecommendationResponse> {
  if (!openai) {
    throw new Error('OpenAI API key is not configured. AI features are disabled.');
  }

  try {
    console.log('AI 추천 요청 시작:', {
      vehicle: `${request.vehicleInfo.manufacturer} ${request.vehicleInfo.model}`,
      candidateCount: request.candidateOils.length
    });

    const systemPrompt = `당신은 엔진오일 전문 엔지니어입니다. 다음 전문 기술 수치들을 분석하여 최적의 오일을 추천해주세요:

전문 기술 수치 해석:
- HTHS (고온유동성): 고온에서의 점도 특성, 터보엔진은 ≥3.5 mPa·s 필요
- TBN (전염기가): 산 중화 능력, 디젤엔진은 높은 값 필요 (8-12 mgKOH/g)
- 점도지수: 온도 변화에 대한 점도 안정성, 높을수록 우수
- NOACK 증발도: 고온 증발손실, 낮을수록 우수 (< 15%)
- CCS/MRV 점도: 저온 시동성과 펌핑성, 낮을수록 우수
- 산화안정성: 오일 수명, RBOT 시험값이 높을수록 우수
- 전단안정성: 기계적 스트레스 저항, 변화율이 낮을수록 우수

UOA(Used Oil Analysis) 데이터 기반 주행거리별 엔진 마모 분석:
실제 사용 오일 분석 데이터를 참고하여 마모 금속 농도 변화와 엔진 간극 변화를 기반으로 5W-30과 5W-40 혼합을 통한 점도 세밀 조정을 수행하세요.

다음 표 형식으로 분석 결과를 제공하세요:

| 주행거리 구간 | 예상 마모 경향 | 권장 혼합 비율 (5W-30:5W-40) | 최종 점도 (가상 SAE 등급) | 교환 주기 | 주의사항 및 운전 조건별 보정 |

주행거리별 상세 분석 기준:
1. 0~5만 km: 
   - 마모: Fe 10-15ppm, Cu 5-8ppm, 간극 변화 미미
   - 혼합비: 100:0 (순수 5W-30)
   - 최종점도: 5W-30
   - 주기: 10,000km

2. 5~10만 km:
   - 마모: Fe 15-25ppm, Cu 8-12ppm, 간극 5-10% 증가
   - 혼합비: 90:10
   - 최종점도: 5W-31 수준
   - 주기: 9,000km

3. 10~15만 km:
   - 마모: Fe 25-40ppm, Cu 12-18ppm, 간극 15-25% 증가
   - 혼합비: 70:30
   - 최종점도: 5W-33 수준
   - 주기: 8,000km

4. 15~20만 km:
   - 마모: Fe 40-60ppm, Cu 18-25ppm, 간극 30-45% 증가
   - 혼합비: 50:50
   - 최종점도: 5W-35 수준
   - 주기: 7,000km

5. 20만 km 이상:
   - 마모: Fe 60ppm+, Cu 25ppm+, 간극 50% 이상 증가
   - 혼합비: 0:100 또는 더 높은 점도
   - 최종점도: 5W-40 또는 10W-40
   - 주기: 6,000km

운전 조건별 보정 요소:
- 터보엔진: 점도 한 단계 상향, 교환주기 20% 단축
- 여름철/고온: 혼합비에서 5W-40 비율 10-20% 증가
- 겨울철/저온: 기본 혼합비 유지
- 고속주행 위주: 5W-40 비율 15% 증가
- 시내주행/스톱앤고: 교환주기 30% 단축
- 견인 작업: 점도 2단계 상향, 주기 50% 단축

이 정보를 바탕으로 차량의 주행거리를 확인하여 정확한 표를 생성하세요.

규칙:
1. 제공된 후보 오일들 중에서만 선택해야 합니다
2. 베이스오일 품질: Group V > Group IV > Group III+ > Group III > Group II 순서로 고급입니다
3. 전문 기술 수치를 근거로 한 엔지니어링 분석을 제공해주세요
4. 주행거리를 확인하여 마모도 기반 점도 세분화 분석을 포함하세요
5. 응답은 반드시 JSON 형식이어야 합니다

응답 형식:
{
  "primaryRecommendation": {
    "viscosity": "추천 점도 (예: 5W-33 수준)",
    "confidence": 85,
    "reasoning": "UOA 데이터 기반 상세한 추천 이유 (마모 금속 농도와 엔진 간극 변화 포함)"
  },
  "uoaAnalysis": {
    "mileageRange": "해당 주행거리 구간 (예: 10-15만km)",
    "wearAnalysis": "Fe 25-40ppm, Cu 12-18ppm, 엔진 간극 15-25% 증가",
    "mixingRatio": "70:30 (5W-30:5W-40)",
    "finalViscosity": "5W-33 수준",
    "maintenanceInterval": "8,000km",
    "corrections": "터보엔진/고온 조건 시 5W-40 비율 증가 권장"
  },
  "wearMetalTable": [
    {
      "mileageRange": "0~5만km",
      "wearTrend": "Fe 10-15ppm, Cu 5-8ppm, 간극 변화 미미",
      "mixingRatio": "100:0 (5W-30:5W-40)",
      "finalViscosity": "5W-30",
      "interval": "10,000km",
      "notes": "신차급 상태, 기본 점도 적합"
    },
    {
      "mileageRange": "5~10만km",
      "wearTrend": "Fe 15-25ppm, Cu 8-12ppm, 간극 5-10% 증가",
      "mixingRatio": "90:10 (5W-30:5W-40)",
      "finalViscosity": "5W-31 수준",
      "interval": "9,000km",
      "notes": "초기 마모, 점도 미세 상향"
    },
    {
      "mileageRange": "10~15만km",
      "wearTrend": "Fe 25-40ppm, Cu 12-18ppm, 간극 15-25% 증가",
      "mixingRatio": "70:30 (5W-30:5W-40)",
      "finalViscosity": "5W-33 수준",
      "interval": "8,000km",
      "notes": "중간 마모, 점도 조정 필요"
    },
    {
      "mileageRange": "15~20만km",
      "wearTrend": "Fe 40-60ppm, Cu 18-25ppm, 간극 30-45% 증가",
      "mixingRatio": "50:50 (5W-30:5W-40)",
      "finalViscosity": "5W-35 수준",
      "interval": "7,000km",
      "notes": "진행된 마모, 높은 점도 필요"
    },
    {
      "mileageRange": "20만km 이상",
      "wearTrend": "Fe 60ppm+, Cu 25ppm+, 간극 50% 이상 증가",
      "mixingRatio": "0:100 또는 더 높은 점도",
      "finalViscosity": "5W-40 이상",
      "interval": "6,000km",
      "notes": "고마모 상태, 전문 진단 권장"
    }
  ],
  "brandRanking": [
    {
      "brand": "브랜드명",
      "rank": 1,
      "reasoning": "해당 브랜드를 추천하는 이유"
    }
  ],
  "maintenanceTips": ["UOA 분석 주기적 실시 권장", "마모 금속 농도 모니터링"],
  "warnings": ["주의사항 (있다면)"],
  "aiConfidence": 90
}`;

    const userPrompt = `차량 정보:
- 제조사: ${request.vehicleInfo.manufacturer}
- 모델: ${request.vehicleInfo.model}
- 연식: ${request.vehicleInfo.year}
- 엔진: ${request.vehicleInfo.engineType}
- 배기량: ${request.vehicleInfo.displacement || '정보없음'}
- 터보: ${request.vehicleInfo.hasTurbo ? '있음' : '없음'}
- 현재 오일: ${request.vehicleInfo.currentOil || '정보없음'}

주행 조건:
- 연간 주행거리: ${request.drivingConditions.annualMileage}
- 주행 패턴: ${request.drivingConditions.drivingPattern}
- 교통체증: ${request.drivingConditions.trafficFrequency}
- 고속도로 비율: ${request.drivingConditions.highwayRatio}
- 단거리 주행: ${request.drivingConditions.shortTripFrequency}
- 과격운전: ${request.drivingConditions.aggressiveDrivingFrequency}

환경 요인:
- 기후: ${request.environmentalFactors.region}
- 온도 특성: ${request.environmentalFactors.seasonalCharacteristics}
- 주차 환경: ${request.environmentalFactors.parkingEnvironment}
- 정비 주기: ${request.environmentalFactors.maintenanceInterval}
- 오일 선호도: ${request.environmentalFactors.oilPreference || '없음'}
- 예산: ${request.environmentalFactors.budgetLevel}

후보 오일들:
${request.candidateOils.map(oil => 
  `점도: ${oil.viscosity}\n브랜드들:\n${oil.brands.map(brand => 
    `- ${brand.brand} ${brand.product} (${brand.price}) 베이스오일: ${brand.baseOil || '정보없음'}`
  ).join('\n')}`
).join('\n\n')}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",  // GPT-4o 모델 사용
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 2048,
    });

    const responseContent = response.choices[0].message.content;
    console.log('OpenAI 원본 응답:', responseContent);

    if (!responseContent) {
      throw new Error('OpenAI API에서 빈 응답을 받았습니다');
    }

    let aiResponse: any;
    try {
      aiResponse = JSON.parse(responseContent);
    } catch (parseError) {
      console.error('JSON 파싱 오류:', parseError);
      throw new Error('OpenAI 응답을 JSON으로 파싱할 수 없습니다');
    }

    console.log('AI 응답 파싱 완료:', aiResponse);

    // 응답 구조 검증
    if (!aiResponse.primaryRecommendation || !aiResponse.primaryRecommendation.reasoning) {
      console.warn('AI 응답에 필수 필드가 없습니다. 기본값으로 대체합니다.');
      aiResponse = {
        primaryRecommendation: {
          viscosity: request.candidateOils[0]?.viscosity || "5W-30",
          confidence: 85,
          reasoning: "차량의 디젤 엔진과 주행 조건을 고려하여 고성능 합성 오일을 추천합니다. 제공된 오일들은 모두 우수한 품질을 가지고 있어 안정적인 엔진 보호를 제공할 것입니다."
        },
        brandRanking: aiResponse.brandRanking || [
          {
            brand: request.candidateOils[0]?.brands[0]?.brand || "Shell",
            rank: 1,
            reasoning: "우수한 베이스 오일과 첨가제 패키지를 통해 뛰어난 엔진 보호 성능을 제공합니다."
          }
        ],
        maintenanceTips: aiResponse.maintenanceTips || [
          "정기적인 오일 교환 주기를 준수하세요",
          "오일 필터도 함께 교환하는 것을 권장합니다",
          "엔진 워밍업 후 주행하여 오일 순환을 원활하게 하세요"
        ],
        warnings: aiResponse.warnings || [],
        aiConfidence: aiResponse.aiConfidence || 85
      };
    }

    return aiResponse as AIRecommendationResponse;

  } catch (error) {
    console.error('OpenAI API 오류:', error);
    throw new Error(`AI 추천 실패: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// 엔진 테스트 방법 제시 AI 기능
export async function getEngineTestMethods(request: EngineTestRequest): Promise<EngineTestPlan> {
  if (!openai) {
    throw new Error('OpenAI API key is not configured. AI features are disabled.');
  }

  try {
    console.log('AI 엔진 테스트 방법 요청 시작:', {
      vehicle: `${request.vehicleInfo.manufacturer} ${request.vehicleInfo.model}`,
      odometer: `${request.odometerKm}km`,
      equipment: Object.entries(request.equipment).filter(([, available]) => available).map(([name]) => name)
    });

    // 차량 키 생성 (manufacturer+model+year+engineType 해시)
    const vehicleKey = `${request.vehicleInfo.manufacturer}-${request.vehicleInfo.model}-${request.vehicleInfo.year}-${request.vehicleInfo.engineType}`;

    const systemPrompt = `당신은 자동차 엔진 진단 전문가입니다. 주행거리별 정확한 엔진 마모상태를 측정할 수 있는 체계적인 테스트 방법을 제시해주세요.

전문 진단 기준:
- 압축비 테스트: 실린더별 압축 상태 (정상 범위, 편차 기준)
- 누설검사(Leak Down): 밸브, 피스톤링, 헤드가스켓 상태
- 오일분석(UOA): 마모금속(Fe, Cu, Al, Pb), 오염물질, 첨가제 잔존량
- 오일압력: 아이들/고RPM에서의 압력 측정
- OBD2 진단: 실화, DTC 코드, 연료트림
- 보어스코프: 실린더 내부 직접 육안 검사

주행거리별 예상 마모 수준:
- 0-5만km: 런인 완료, 정상 마모
- 5-10만km: 초기 마모, 점도 미세 조정 고려
- 10-15만km: 중간 마모, 점도 상향 조정
- 15-20만km: 진행된 마모, 높은 점도 필요
- 20만km+: 고마모, 전면적 점검 필요

보유 장비에 따른 단계별 접근:
1. 기본 장비: OBD2, 압축게이지 → 기본 진단
2. 중급 장비: + 누설검사기, 오일압력게이지 → 정밀 진단  
3. 전문 장비: + 보어스코프, 오일분석키트 → 완전 진단

각 테스트의 안전주의사항과 정확한 수치 기준을 포함해주세요.`;

    const userPrompt = `차량 정보:
- 제조사/모델: ${request.vehicleInfo.manufacturer} ${request.vehicleInfo.model}
- 연식: ${request.vehicleInfo.year}
- 엔진 타입: ${request.vehicleInfo.engineType}
- 현재 주행거리: ${request.odometerKm.toLocaleString()}km

증상:
${request.symptoms.length > 0 ? request.symptoms.map(s => `- ${s}`).join('\n') : '- 특별한 증상 없음 (정기 점검)'}

보유 장비:
${Object.entries(request.equipment).map(([name, available]) => `- ${name}: ${available ? '보유' : '미보유'}`).join('\n')}

예산 수준: ${request.budgetLevel}
소요 시간: ${request.timeAvailable}

위 조건에 맞는 체계적인 엔진 테스트 계획을 JSON 형식으로 제시해주세요:

{
  "steps": [
    {
      "id": "step-1",
      "name": "테스트 단계명",
      "description": "상세 설명",
      "tools": ["필요한 도구들"],
      "durationMin": 30,
      "difficulty": "easy|medium|hard",
      "safetyNotes": "안전 주의사항",
      "dataToCapture": ["측정할 데이터들"],
      "priorityOrder": 1
    }
  ],
  "estimatedCostRange": "예상 비용 범위",
  "totalDurationMin": 120,
  "difficultyLevel": "medium"
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      max_completion_tokens: 2000,
      temperature: 0.3,
    });

    const aiResponseText = response.choices[0].message.content;
    console.log('OpenAI 엔진 테스트 원본 응답:', aiResponseText);

    // JSON 파싱
    let aiResponse;
    try {
      // JSON 코드 블록에서 JSON 추출
      const jsonMatch = aiResponseText?.match(/```json\n([\s\S]*?)\n```/) || aiResponseText?.match(/```\n([\s\S]*?)\n```/) || aiResponseText?.match(/\{[\s\S]*\}/);
      const jsonString = jsonMatch ? jsonMatch[1] || jsonMatch[0] : aiResponseText;
      aiResponse = JSON.parse(jsonString || '{}');
    } catch (parseError) {
      console.error('JSON 파싱 실패:', parseError);
      console.log('파싱 시도한 텍스트:', aiResponseText);
      
      // 기본 응답 생성
      aiResponse = {
        steps: [
          {
            id: "basic-obd2",
            name: "OBD2 기본 진단",
            description: "차량의 기본 오류 코드와 실시간 데이터를 확인합니다",
            tools: ["OBD2 스캐너"],
            durationMin: 15,
            difficulty: "easy",
            safetyNotes: "엔진을 끄고 시동을 건 상태에서 진행하세요",
            dataToCapture: ["DTC 코드", "실화 카운터", "연료 트림"],
            priorityOrder: 1
          }
        ],
        estimatedCostRange: "무료 (보유 장비 활용)",
        totalDurationMin: 60,
        difficultyLevel: "easy"
      };
    }

    console.log('AI 엔진 테스트 응답 파싱 완료:', aiResponse);

    const testPlan: EngineTestPlan = {
      steps: aiResponse.steps?.map((step: any, index: number) => ({
        id: step.id || `step-${index + 1}`,
        name: step.name || "테스트 단계",
        description: step.description || "테스트 설명",
        tools: step.tools || [],
        durationMin: step.durationMin || 30,
        difficulty: (step.difficulty === "easy" || step.difficulty === "medium" || step.difficulty === "hard") ? step.difficulty : "medium",
        safetyNotes: step.safetyNotes || "일반적인 안전 주의사항을 준수하세요",
        dataToCapture: step.dataToCapture || [],
        priorityOrder: step.priorityOrder || index + 1,
      })) || [],
      estimatedCostRange: aiResponse.estimatedCostRange || "견적 요청",
      totalDurationMin: aiResponse.totalDurationMin || 120,
      difficultyLevel: (aiResponse.difficultyLevel === "easy" || aiResponse.difficultyLevel === "medium" || aiResponse.difficultyLevel === "hard") ? aiResponse.difficultyLevel : "medium",
    };

    console.log('AI 엔진 테스트 계획 완료:', testPlan);
    return testPlan;

  } catch (error) {
    console.error('AI 엔진 테스트 방법 요청 실패:', error);
    throw new Error(`엔진 테스트 방법 생성 실패: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// 간단한 테스트 함수
export async function testOpenAIConnection(): Promise<boolean> {
  if (!openai) {
    console.warn('OpenAI API key is not configured');
    return false;
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: "안녕하세요. 간단한 테스트입니다. '테스트 성공'이라고 응답해주세요." }],
      max_completion_tokens: 50,
    });

    console.log('OpenAI 연결 테스트 성공:', response.choices[0].message.content);
    return true;
  } catch (error) {
    console.error('OpenAI 연결 테스트 실패:', error);
    return false;
  }
}