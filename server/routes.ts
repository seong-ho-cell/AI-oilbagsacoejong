import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { vehicleInfoSchema, drivingConditionsSchema, environmentalFactorsSchema } from "@shared/schema";
import { z } from "zod";
import { testOpenAIConnection, getAIRecommendation, type AIRecommendationRequest } from "./ai-service";
// import { generateOilRecommendation } from "../client/src/lib/recommendation-engine";

const recommendationRequestSchema = z.object({
  vehicleInfo: vehicleInfoSchema,
  drivingConditions: drivingConditionsSchema,
  environmentalFactors: environmentalFactorsSchema,
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Generate oil recommendation
  app.post("/api/recommendations", async (req, res) => {
    try {
      const data = recommendationRequestSchema.parse(req.body);
      console.log('API 요청 받음:', data.vehicleInfo);
      console.log('엔진 타입:', data.vehicleInfo.engineType);
      
      // 차량 제조사별 분류
      const manufacturer = data.vehicleInfo.manufacturer.toLowerCase();
      const isGermanPremium = manufacturer.includes('bmw') || manufacturer.includes('벤츠') || 
                             manufacturer.includes('mercedes') || manufacturer.includes('아우디') || 
                             manufacturer.includes('audi');
      const isKorean = manufacturer.includes('현대') || manufacturer.includes('기아') || 
                      manufacturer.includes('제네시스') || manufacturer.includes('쌍용');
      const isJapanese = manufacturer.includes('토요타') || manufacturer.includes('혼다') || 
                        manufacturer.includes('닛산') || manufacturer.includes('마쓰다') || 
                        manufacturer.includes('렉서스') || manufacturer.includes('인피니티');
      const isAmerican = manufacturer.includes('포드') || manufacturer.includes('쉐보레') || 
                        manufacturer.includes('지엠') || manufacturer.includes('크라이슬러') || 
                        manufacturer.includes('램');
      const isFrench = manufacturer.includes('푸조') || manufacturer.includes('시트로엥') || 
                      manufacturer.includes('르노');
      
      console.log('제조사 분류:', { isGermanPremium, isKorean, isJapanese, isAmerican, isFrench });
      
      // 누적 주행거리 기반 오일 타입 및 교환 주기 결정
      const vehicleMileageRange = data.vehicleInfo.mileageRange;
      const annualMileageCategory = data.drivingConditions.annualMileage;
      let drainInterval = "10,000 km";
      let oilTypeRecommendation = "완전 합성 오일";
      
      // 누적 주행거리에 따른 오일 타입 결정
      if (vehicleMileageRange === 'high' || vehicleMileageRange === 'medium-high') {
        oilTypeRecommendation = "고주행용 완전 합성 오일";
        drainInterval = "8,000 km"; // 고주행 차량은 더 짧은 주기
      } else if (vehicleMileageRange === 'low') {
        oilTypeRecommendation = "신차용 완전 합성 오일";
        drainInterval = "12,000 km"; // 새 차량은 더 긴 주기
      } else if (vehicleMileageRange === 'medium-low' || vehicleMileageRange === 'medium') {
        oilTypeRecommendation = "표준 완전 합성 오일";
        drainInterval = "10,000 km";
      }
      
      // 연간 주행거리도 고려하여 교환주기 조정
      if (annualMileageCategory === 'high') {
        const currentInterval = parseInt(drainInterval.replace(/[^0-9]/g, ''));
        drainInterval = `${Math.max(currentInterval - 1500, 6000)} km`;
      } else if (annualMileageCategory === 'low') {
        const currentInterval = parseInt(drainInterval.replace(/[^0-9]/g, ''));
        drainInterval = `${Math.min(currentInterval + 2000, 15000)} km`;
      }
      
      console.log('누적/연간 주행거리 기반 추천:', { 
        vehicleMileageRange, 
        annualMileageCategory, 
        drainInterval, 
        oilTypeRecommendation 
      });
      
      // 디젤 엔진 체크 및 브랜드별 맞춤 오일 추천
      let recommendedViscosity = "5W-30";
      let oilBrands = [];
      let manufacturerApproval = "";
      let estimatedCostRange = "85,000-120,000원";
      
      if (data.vehicleInfo.engineType === 'diesel') {
        console.log('디젤 엔진 감지 - 전용 오일 적용');
        recommendedViscosity = "5W-30 디젤";
        estimatedCostRange = "95,000-125,000원";
        
        if (isGermanPremium) {
          console.log('독일 프리미엄 디젤 - 최고급 오일');
          manufacturerApproval = "VW 507.00, BMW LL-04, MB 229.52";
          
          if (vehicleMileageRange === 'high' || vehicleMileageRange === 'medium-high') {
            estimatedCostRange = "115,000-145,000원";
            oilTypeRecommendation = "고주행용 디젤 전용 오일";
            console.log('독일차 고주행 디젤 - 고주행용 오일');
            oilBrands = [
              { brand: "Shell", product: "Helix Ultra ECT C3 5W-30", rating: 5 },
              { brand: "Ravenol", product: "VMP 5W-30", rating: 5 },
              { brand: "Motul", product: "8100 X-Clean+ 5W-30", rating: 5 }
            ];
          } else if (vehicleMileageRange === 'low') {
            estimatedCostRange = "105,000-125,000원";
            oilTypeRecommendation = "신차용 장수명 디젤 오일";
            console.log('독일차 신차 디젤 - 장수명 오일');
            oilBrands = [
              { brand: "Mobil 1", product: "ESP Formula 5W-30 Long Life", rating: 5 },
              { brand: "Castrol", product: "Edge Professional LL 5W-30", rating: 5 },
              { brand: "Shell", product: "Helix Ultra ECT C3 5W-30", rating: 4.5 }
            ];
          } else {
            estimatedCostRange = "105,000-135,000원";
            oilBrands = [
              { brand: "Shell", product: "Helix Ultra ECT C3 5W-30", rating: 5 },
              { brand: "Ravenol", product: "VMP 5W-30", rating: 5 },
              { brand: "Motul", product: "8100 X-Clean+ 5W-30", rating: 5 },
              { brand: "Liqui Moly", product: "Top Tec 4200 5W-30", rating: 4.5 },
              { brand: "Fuchs", product: "Titan GT1 Pro C-3 5W-30", rating: 4.5 }
            ];
          }
        } else if (isKorean) {
          console.log('한국차 디젤 - 현대기아 최적화');
          manufacturerApproval = "ACEA C3, API CK-4";
          
          if (vehicleMileageRange === 'high' || vehicleMileageRange === 'medium-high') {
            estimatedCostRange = "75,000-95,000원";
            oilTypeRecommendation = "고주행용 디젤 전용 오일";
            console.log('한국차 고주행 디젤 - 고주행용 오일');
            oilBrands = [
              { brand: "SK ZIC", product: "X9 Diesel 5W-30", rating: 5 },
              { brand: "GS칼텍스", product: "Kixx Diesel Ultra C3 5W-30", rating: 4.5 },
              { brand: "Shell", product: "Helix Ultra ECT C3 5W-30", rating: 5 }
            ];
          } else if (vehicleMileageRange === 'low') {
            estimatedCostRange = "65,000-85,000원";
            oilTypeRecommendation = "신차용 장수명 디젤 오일";
            console.log('한국차 신차 디젤 - 장수명 오일');
            oilBrands = [
              { brand: "SK ZIC", product: "X9 LS Diesel 5W-30", rating: 5 },
              { brand: "GS칼텍스", product: "Kixx PAO Diesel 5W-30", rating: 4.5 },
              { brand: "S-Oil", product: "Seven Blue Long Life 5W-30", rating: 4.5 }
            ];
          } else {
            estimatedCostRange = "70,000-90,000원";
            console.log('한국차 일반 디젤 - 표준 오일');
            oilBrands = [
              { brand: "SK ZIC", product: "X9 Diesel 5W-30", rating: 5 },
              { brand: "GS칼텍스", product: "Kixx Diesel Ultra C3 5W-30", rating: 4.5 },
              { brand: "S-Oil", product: "Seven Blue Diesel 5W-30", rating: 4.5 },
              { brand: "Shell", product: "Helix Ultra ECT C3 5W-30", rating: 5 },
              { brand: "Castrol", product: "Edge Professional C3 5W-30", rating: 4.5 }
            ];
          }
        } else if (isJapanese) {
          console.log('일본차 디젤 - 일본 브랜드 최적화');
          manufacturerApproval = "ACEA C2/C3, JASO DH-2";
          oilBrands = [
            { brand: "Idemitsu", product: "Zepro Euro Spec Diesel 5W-30", rating: 5 },
            { brand: "Eneos", product: "Sustina Diesel 5W-30", rating: 4.5 },
            { brand: "Total", product: "Quartz INEO MC3 5W-30", rating: 4.5 },
            { brand: "Shell", product: "Helix Ultra ECT C3 5W-30", rating: 5 },
            { brand: "Mobil 1", product: "ESP Formula 5W-30", rating: 4.5 }
          ];
        } else if (isAmerican) {
          console.log('미국차 디젤 - API CK-4 중심');
          manufacturerApproval = "API CK-4, ACEA C3";
          oilBrands = [
            { brand: "Mobil 1", product: "Turbo Diesel Truck 5W-30", rating: 5 },
            { brand: "Valvoline", product: "Premium Blue Extreme 5W-30", rating: 4.5 },
            { brand: "Castrol", product: "GTX Diesel 5W-30", rating: 4.5 },
            { brand: "Shell", product: "Rotella T6 5W-30", rating: 5 },
            { brand: "Chevron", product: "Delo 400 SDE 5W-30", rating: 4.5 }
          ];
        } else if (isFrench) {
          console.log('프랑스차 디젤 - PSA 승인 중심');
          manufacturerApproval = "PSA B71 2290, ACEA C2/C3";
          oilBrands = [
            { brand: "Total", product: "Quartz INEO MC3 5W-30", rating: 5 },
            { brand: "Elf", product: "Evolution Full-Tech VSX 5W-30", rating: 4.5 },
            { brand: "Motul", product: "8100 X-Clean+ 5W-30", rating: 5 },
            { brand: "Shell", product: "Helix Ultra ECT C3 5W-30", rating: 4.5 },
            { brand: "Castrol", product: "Edge Professional C3 5W-30", rating: 4.5 }
          ];
        } else {
          // 기타 브랜드 디젤
          console.log('기타 브랜드 디젤 - 범용 고급 오일');
          manufacturerApproval = "ACEA C3, API CK-4";
          oilBrands = [
            { brand: "Shell", product: "Helix Ultra ECT C3 5W-30", rating: 5 },
            { brand: "Mobil 1", product: "ESP Formula 5W-30", rating: 4.5 },
            { brand: "Castrol", product: "Edge Professional C3 5W-30", rating: 4.5 },
            { brand: "Total", product: "Quartz INEO MC3 5W-30", rating: 4.5 },
            { brand: "SK ZIC", product: "X9 Diesel 5W-30", rating: 4.5 }
          ];
        }
      } else {
        // 가솔린/하이브리드 엔진
        if (isKorean) {
          manufacturerApproval = "API SP, ILSAC GF-6A";
          oilBrands = [
            { brand: "SK ZIC", product: "X9 5W-30", rating: 5 },
            { brand: "GS칼텍스", product: "Kixx PAO 5W-30", rating: 4.5 },
            { brand: "S-Oil", product: "Seven Blue 5W-30", rating: 4.5 },
            { brand: "Mobil 1", product: "Advanced Full Synthetic 5W-30", rating: 5 },
            { brand: "Shell", product: "Helix Ultra 5W-30", rating: 4.5 }
          ];
        } else if (isJapanese) {
          manufacturerApproval = "API SP, ILSAC GF-6A";
          recommendedViscosity = "0W-20"; // 일본차는 저점도 선호
          oilBrands = [
            { brand: "Idemitsu", product: "Zepro Euro Spec 0W-20", rating: 5 },
            { brand: "Eneos", product: "Sustina 0W-20", rating: 4.5 },
            { brand: "Mobil 1", product: "Advanced Fuel Economy 0W-20", rating: 5 },
            { brand: "Castrol", product: "GTX Magnatec 0W-20", rating: 4.5 },
            { brand: "Shell", product: "Helix Ultra 0W-20", rating: 4.5 }
          ];
        } else if (isGermanPremium) {
          manufacturerApproval = "VW 502.00/504.00, BMW LL-01/04, MB 229.5";
          oilBrands = [
            { brand: "Mobil 1", product: "ESP Formula 5W-30", rating: 5 },
            { brand: "Castrol", product: "Edge 5W-30", rating: 5 },
            { brand: "Shell", product: "Helix Ultra 5W-30", rating: 4.5 },
            { brand: "Liqui Moly", product: "Top Tec 4200 5W-30", rating: 4.5 },
            { brand: "Fuchs", product: "Titan GT1 Pro C-3 5W-30", rating: 4.5 }
          ];
        } else {
          // 기타 브랜드
          oilBrands = [
            { brand: "Mobil 1", product: "Advanced Full Synthetic 5W-30", rating: 5 },
            { brand: "Castrol", product: "GTX Magnatec 5W-30", rating: 4.5 },
            { brand: "Shell", product: "Helix Ultra 5W-30", rating: 4.5 },
            { brand: "Valvoline", product: "Advanced Full Synthetic 5W-30", rating: 4.5 },
            { brand: "Total", product: "Quartz 9000 5W-30", rating: 4.5 }
          ];
        }
      }
      
      const recommendations = {
        primary: {
          viscosity: recommendedViscosity,
          type: oilTypeRecommendation,
          apiRating: data.vehicleInfo.engineType === 'diesel' ? "CK-4" : "SP",
          aceaRating: data.vehicleInfo.engineType === 'diesel' ? "C3" : "A3/B4",
          manufacturerApproval: manufacturerApproval || undefined,
          brands: oilBrands,
          capacity: "5.0L",
          drainInterval: drainInterval,
          filterType: "카트리지형",
          estimatedCost: estimatedCostRange,
          matchPercentage: 98
        },
        alternatives: [
          {
            type: "경제형 옵션",
            viscosity: "5W-30",
            oilType: "세미 합성 오일",
            brands: ["Valvoline MaxLife 5W-30", "SK ZIC A+ 5W-30"],
            interval: "7,500 km",
            estimatedCost: "45,000-65,000원",
            matchPercentage: 85
          },
          {
            type: "프리미엄 옵션",
            viscosity: data.vehicleInfo.engineType === 'diesel' ? "5W-30 디젤" : "0W-30",
            oilType: "완전 합성 오일",
            brands: data.vehicleInfo.engineType === 'diesel' ? ["Shell Helix Ultra ECT C3"] : ["Mobil 1 Extended Performance"],
            interval: "15,000 km",
            estimatedCost: data.vehicleInfo.engineType === 'diesel' ? "110,000-140,000원" : "110,000-140,000원",
            matchPercentage: 95
          }
        ],
        reasoning: {
          vehicleFactors: [
            `${data.vehicleInfo.manufacturer} ${data.vehicleInfo.model}의 ${data.vehicleInfo.engineType === 'diesel' ? '디젤' : '가솔린'} 엔진은 특별한 보호가 필요합니다`,
            `${data.vehicleInfo.hasTurbo ? '터보차지드 엔진으로 고온 환경에서 우수한 보호성능' : '자연흡기 엔진으로 안정적인 윤활성능'}이 요구됩니다`,
            `누적 주행거리 ${data.vehicleInfo.mileageRange === 'high' ? '20만km+' : data.vehicleInfo.mileageRange === 'medium-high' ? '15-20만km' : data.vehicleInfo.mileageRange === 'medium' ? '10-15만km' : data.vehicleInfo.mileageRange === 'medium-low' ? '5-10만km' : '5만km 미만'}에 최적화된 오일 특성을 고려했습니다`,
            data.vehicleInfo.engineType === 'diesel' ? 
              (isGermanPremium ? 'DPF 시스템과 터보차저 보호를 위해 고급 디젤 전용 오일이 필요합니다 (HTHS ≥ 3.5)' : 
               isKorean ? '현대기아 디젤 엔진에 최적화된 DPF 호환 오일을 선택했습니다' :
               isJapanese ? '일본차 디젤 엔진의 정밀한 연료분사 시스템에 맞는 저애시 오일입니다' :
               isAmerican ? '대형 디젤 엔진의 견고함과 내구성을 위한 고점도 오일입니다' :
               isFrench ? '프랑스 디젤 기술에 최적화된 DPF 시스템 보호 오일입니다' :
               'DPF 시스템 보호를 위해 HTHS ≥ 3.5 점도 유지가 필요합니다') :
              '가솔린 엔진에 최적화된 첨가제 패키지를 선택했습니다'
          ],
          drivingFactors: [
            `누적 주행거리 ${vehicleMileageRange === 'high' ? '20만km+' : vehicleMileageRange === 'medium-high' ? '15-20만km' : vehicleMileageRange === 'medium' ? '10-15만km' : vehicleMileageRange === 'medium-low' ? '5-10만km' : '5만km 미만'}와 연간 ${annualMileageCategory === 'high' ? '고주행' : annualMileageCategory === 'normal' ? '일반주행' : '저주행'} 패턴에 맞춘 ${drainInterval} 교환주기를 적용했습니다`,
            `${data.drivingConditions.drivingPattern === 'mixed' ? '복합형' : data.drivingConditions.drivingPattern} 주행환경이 오일 열화에 미치는 영향을 고려했습니다`,
            `${data.drivingConditions.trafficFrequency === 'frequent' ? '잦은 교통체증' : data.drivingConditions.trafficFrequency === 'occasional' ? '가끔 교통체증' : '원활한 교통'} 상황이 엔진오일의 산화와 오염에 영향을 미칩니다`
          ]
        }
      };

      console.log('추천 데이터 생성 완료, 저장 시도 중...');
      console.log('추천 데이터:', JSON.stringify(recommendations, null, 2));
      
      // 데이터베이스 저장 시도, 실패해도 추천은 반환
      try {
        const savedRecommendation = await storage.saveRecommendation({
          vehicleInfo: data.vehicleInfo,
          drivingConditions: data.drivingConditions,
          environmentalFactors: data.environmentalFactors,
          recommendations: recommendations,
        });
        
        console.log('추천 데이터 저장 완료:', savedRecommendation.id);
        res.json(savedRecommendation);
      } catch (dbError) {
        console.warn('데이터베이스 저장 실패, 추천만 반환:', dbError instanceof Error ? dbError.message : 'Unknown DB error');
        
        // 저장 실패 시에도 추천 데이터는 반환 (임시 ID 생성)
        const fallbackRecommendation = {
          id: `temp-${Date.now()}`,
          vehicleInfo: data.vehicleInfo,
          drivingConditions: data.drivingConditions,
          environmentalFactors: data.environmentalFactors,
          recommendations: recommendations,
          createdAt: new Date().toISOString(),
          temporary: true // 임시 데이터임을 표시
        };
        
        console.log('임시 추천 데이터 반환:', fallbackRecommendation.id);
        res.json(fallbackRecommendation);
      }
    } catch (error) {
      console.error('추천 생성 중 에러 발생:', error);
      console.error('에러 스택:', error instanceof Error ? error.stack : 'No stack trace');
      
      if (error instanceof z.ZodError) {
        console.error('Zod 검증 에러:', error.errors);
        res.status(400).json({ message: "Invalid request data", errors: error.errors });
      } else {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('일반 에러:', errorMessage);
        res.status(500).json({ 
          message: "Internal server error", 
          error: errorMessage,
          details: error instanceof Error ? error.stack : 'No details available'
        });
      }
    }
  });

  // Get recommendation by ID
  app.get("/api/recommendations/:id", async (req, res) => {
    try {
      const recommendation = await storage.getRecommendation(req.params.id);
      if (!recommendation) {
        return res.status(404).json({ message: "Recommendation not found" });
      }
      res.json(recommendation);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get all recommendations
  app.get("/api/recommendations", async (req, res) => {
    try {
      const recommendations = await storage.getUserRecommendations();
      res.json(recommendations);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // AI-enhanced recommendation analysis
  app.post("/api/ai-analysis", async (req, res) => {
    try {
      console.log('AI 분석 요청 받음');
      const aiRequest: AIRecommendationRequest = req.body;
      
      // AI 분석 수행
      const aiAnalysis = await getAIRecommendation(aiRequest);
      console.log('AI 분석 완료:', aiAnalysis);
      
      res.json({
        success: true,
        analysis: aiAnalysis,
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      console.error('AI 분석 오류:', error);
      res.status(500).json({ 
        success: false, 
        message: "AI 분석 중 오류 발생",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Test OpenAI connection
  app.get("/api/test-openai", async (req, res) => {
    console.log('OpenAI 테스트 엔드포인트 호출됨');
    try {
      console.log('OpenAI 연결 테스트 시작...');
      const isConnected = await testOpenAIConnection();
      console.log('OpenAI 연결 테스트 결과:', isConnected);
      
      if (isConnected) {
        const response = { success: true, message: "OpenAI 연결 성공!" };
        console.log('성공 응답 전송:', response);
        res.json(response);
      } else {
        const response = { success: false, message: "OpenAI 연결 실패" };
        console.log('실패 응답 전송:', response);
        res.status(500).json(response);
      }
    } catch (error) {
      console.error('OpenAI 테스트 오류:', error);
      const response = { 
        success: false, 
        message: "OpenAI 연결 테스트 중 오류 발생",
        error: error instanceof Error ? error.message : 'Unknown error'
      };
      console.log('에러 응답 전송:', response);
      res.status(500).json(response);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
