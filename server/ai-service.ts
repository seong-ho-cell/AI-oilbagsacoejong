import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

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
  try {
    console.log('AI 추천 요청 시작:', {
      vehicle: `${request.vehicleInfo.manufacturer} ${request.vehicleInfo.model}`,
      candidateCount: request.candidateOils.length
    });

    const systemPrompt = `당신은 자동차 엔진오일 전문가입니다. 다음 조건을 바탕으로 최적의 오일을 추천해주세요:

규칙:
1. 제공된 후보 오일들 중에서만 선택해야 합니다
2. 베이스오일 품질: Group V > Group IV > Group III+ > Group III > Group II 순서로 고급입니다
3. 한국어로 전문적이고 상세한 설명을 제공해주세요
4. 응답은 반드시 JSON 형식이어야 합니다

응답 형식:
{
  "primaryRecommendation": {
    "viscosity": "추천 점도 (예: 5W-30)",
    "confidence": 85,
    "reasoning": "상세한 추천 이유"
  },
  "brandRanking": [
    {
      "brand": "브랜드명",
      "rank": 1,
      "reasoning": "해당 브랜드를 추천하는 이유"
    }
  ],
  "maintenanceTips": ["정비 팁 1", "정비 팁 2"],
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
      model: "gpt-5",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 2048,
    });

    const aiResponse = JSON.parse(response.choices[0].message.content || '{}');
    console.log('AI 응답 받음:', aiResponse);

    return aiResponse as AIRecommendationResponse;

  } catch (error) {
    console.error('OpenAI API 오류:', error);
    throw new Error(`AI 추천 실패: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// 간단한 테스트 함수
export async function testOpenAIConnection(): Promise<boolean> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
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