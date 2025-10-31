import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  vehicleInfoSchema, 
  drivingConditionsSchema, 
  environmentalFactorsSchema,
  engineTestRequestSchema,
  engineTestResultSchema,
  type EngineTestRequest,
  type TestReadings,
  type WearAssessment
} from "@shared/schema";
import { z } from "zod";
import { testOpenAIConnection, getAIRecommendation, getEngineTestMethods, type AIRecommendationRequest } from "./ai-service";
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
      
      // 전기차/수소차 체크 - 엔진오일 불필요
      const engineType = data.vehicleInfo.engineType.toLowerCase();
      if (engineType.includes('전기') || engineType.includes('electric') || 
          engineType.includes('수소') || engineType.includes('hydrogen')) {
        console.log('전기차/수소차 감지 - 엔진오일 추천 불가');
        return res.status(400).json({
          error: 'EV_OR_HYDROGEN',
          message: '전기차 및 수소차는 엔진오일이 필요하지 않습니다',
          details: {
            vehicleType: engineType.includes('전기') || engineType.includes('electric') ? '전기차' : '수소차',
            manufacturer: data.vehicleInfo.manufacturer,
            model: data.vehicleInfo.model,
            year: data.vehicleInfo.year,
            explanation: '전기차와 수소차는 내연기관 엔진이 없어 엔진오일 교환이 필요하지 않습니다. 다만 감속기(리덕션 기어) 오일 및 냉각수는 제조사 매뉴얼에 따라 주기적으로 점검하시기 바랍니다.'
          }
        });
      }
      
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
      
      // 2018년 이후 가솔린 차량 GPF 장착 여부 확인 (전역 스코프)
      const vehicleYear = parseInt(data.vehicleInfo.year || '2020');
      const hasGPF = data.vehicleInfo.engineType !== 'diesel' && vehicleYear >= 2018;
      console.log('GPF 분석 (전역):', { year: vehicleYear, hasGPF, engineType: data.vehicleInfo.engineType });
      
      // 누적 주행거리 기반 오일 타입 및 교환 주기 결정
      const vehicleMileageRange = data.vehicleInfo.mileageRange;
      
      // 주행 조건 데이터 분석
      const { engineHours, distanceKm, avgFuelEconomy, avgSpeed } = data.drivingConditions;
      
      // 계산된 실제 평균속도 (공회전 포함)
      const calculatedAvgSpeed = engineHours > 0 ? distanceKm / engineHours : avgSpeed;
      
      // 가혹도 점수 계산 (0-100, 높을수록 가혹)
      let severityScore = 0;
      
      // 1. 평균속도 기반 가혹도 (최대 40점)
      if (avgSpeed < 20) {
        severityScore += 40; // 매우 가혹 (교통체증)
      } else if (avgSpeed < 30) {
        severityScore += 30; // 가혹 (시내)
      } else if (avgSpeed < 50) {
        severityScore += 15; // 보통
      } else {
        severityScore += 5; // 양호 (고속도로)
      }
      
      // 2. 연비 기반 가혹도 (최대 30점) - 디젤은 기준이 다름
      const isDiesel = data.vehicleInfo.engineType === 'diesel';
      const lowFuelEconomy = isDiesel ? 8 : 7; // 디젤/가솔린 기준
      const highFuelEconomy = isDiesel ? 15 : 14;
      
      if (avgFuelEconomy < lowFuelEconomy) {
        severityScore += 30; // 매우 낮은 연비 (격렬한 운전)
      } else if (avgFuelEconomy < (lowFuelEconomy + highFuelEconomy) / 2) {
        severityScore += 20; // 보통 연비
      } else if (avgFuelEconomy < highFuelEconomy) {
        severityScore += 10; // 양호한 연비
      } else {
        severityScore += 5; // 매우 양호한 연비
      }
      
      // 3. 공회전 추정 (최대 30점)
      const idleTimePct = Math.abs(calculatedAvgSpeed - avgSpeed) / avgSpeed * 100;
      if (idleTimePct > 30) {
        severityScore += 30; // 많은 공회전
      } else if (idleTimePct > 15) {
        severityScore += 20; // 보통 공회전
      } else if (idleTimePct > 5) {
        severityScore += 10; // 적은 공회전
      } else {
        severityScore += 0; // 거의 없음
      }
      
      console.log('주행 조건 분석:', {
        engineHours,
        distanceKm,
        avgSpeed,
        avgFuelEconomy,
        calculatedAvgSpeed,
        idleTimePct: idleTimePct.toFixed(1),
        severityScore
      });
      
      // 가혹도 카테고리 결정
      let severityCategory: 'low' | 'normal' | 'high' | 'very-high';
      if (severityScore >= 70) {
        severityCategory = 'very-high';
      } else if (severityScore >= 50) {
        severityCategory = 'high';
      } else if (severityScore >= 30) {
        severityCategory = 'normal';
      } else {
        severityCategory = 'low';
      }
      
      // 오일 타입 및 교환주기 설정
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
      
      // 가혹도에 따른 교환주기 조정
      if (severityCategory === 'very-high') {
        const currentInterval = parseInt(drainInterval.replace(/[^0-9]/g, ''));
        drainInterval = `${Math.max(currentInterval - 2000, 5000)} km`;
      } else if (severityCategory === 'high') {
        const currentInterval = parseInt(drainInterval.replace(/[^0-9]/g, ''));
        drainInterval = `${Math.max(currentInterval - 1500, 6000)} km`;
      } else if (severityCategory === 'low') {
        const currentInterval = parseInt(drainInterval.replace(/[^0-9]/g, ''));
        drainInterval = `${Math.min(currentInterval + 2000, 15000)} km`;
      }
      
      console.log('주행거리/가혹도 기반 추천:', { 
        vehicleMileageRange, 
        severityCategory, 
        severityScore,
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
      
      // 엔진 배기량에 따른 오일 용량 계산
      const calculateOilCapacity = (displacement: number, isDiesel: boolean): string => {
        let capacity = 0;
        
        if (displacement <= 1.0) {
          capacity = isDiesel ? 3.5 : 3.2;
        } else if (displacement <= 1.6) {
          capacity = isDiesel ? 4.2 : 4.0;
        } else if (displacement <= 2.0) {
          capacity = isDiesel ? 4.8 : 4.5;
        } else if (displacement <= 2.5) {
          capacity = isDiesel ? 5.8 : 5.2;
        } else if (displacement <= 3.0) {
          capacity = isDiesel ? 6.8 : 6.2;
        } else if (displacement <= 4.0) {
          capacity = isDiesel ? 8.5 : 7.5;
        } else {
          capacity = isDiesel ? 10.0 : 9.0;
        }
        
        return `${capacity.toFixed(1)}L`;
      };
      
      const oilCapacity = calculateOilCapacity(
        data.vehicleInfo.engineDisplacement, 
        data.vehicleInfo.engineType === 'diesel'
      );
      
      const recommendations = {
        primary: {
          viscosity: recommendedViscosity,
          type: oilTypeRecommendation,
          apiRating: data.vehicleInfo.engineType === 'diesel' ? "CK-4" : "SP",
          aceaRating: data.vehicleInfo.engineType === 'diesel' ? "C3" : 
            ((() => {
              const vehicleYear = parseInt(data.vehicleInfo.year || '2020');
              return vehicleYear >= 2018 ? "C3, C5" : "A3/B4"; // GPF 장착 시 Low SAPS
            })()),
          manufacturerApproval: manufacturerApproval || undefined,
          brands: oilBrands,
          capacity: oilCapacity,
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
              (hasGPF ? 
                '🌿 GPF(가솔린 미세먼지 필터) 보호를 위해 Low SAPS (ACEA C3/C5) 규격 우선 추천 (2018년 이후 배출가스 규제)' :
                '가솔린 엔진에 최적화된 첨가제 패키지를 선택했습니다')
          ],
          drivingFactors: [
            `🇰🇷 한국 4계절 기후 (-20°C ~ 35°C)에 최적화된 점도를 선택했습니다`,
            `누적 주행거리 ${vehicleMileageRange === 'high' ? '20만km+' : vehicleMileageRange === 'medium-high' ? '15-20만km' : vehicleMileageRange === 'medium' ? '10-15만km' : vehicleMileageRange === 'medium-low' ? '5-10만km' : '5만km 미만'}와 ${severityCategory === 'very-high' ? '매우 가혹한' : severityCategory === 'high' ? '가혹한' : severityCategory === 'normal' ? '일반' : '양호한'} 주행 조건에 맞춘 ${drainInterval} 교환주기를 적용했습니다`,
            `평균속도 ${avgSpeed.toFixed(1)} km/h ${avgSpeed < 25 ? '(시내 교통체증)' : avgSpeed < 40 ? '(시내 주행)' : avgSpeed < 60 ? '(복합 주행)' : '(고속도로 주행)'}와 평균연비 ${avgFuelEconomy.toFixed(1)} km/L을 고려했습니다`,
            `주행시간 ${engineHours.toFixed(0)}시간에 ${distanceKm.toFixed(0)}km 주행으로 가혹도 점수 ${severityScore}점을 산정했습니다`,
            `겨울철 저온(-20°C)에서 시동성과 여름철 고온(35°C)에서 보호성능을 모두 고려했습니다`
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

  // 엔진 테스트 방법 제시 API
  app.post("/api/engine-test/methods", async (req, res) => {
    try {
      console.log('엔진 테스트 방법 요청 받음');
      const testRequest = engineTestRequestSchema.parse(req.body);
      
      // 차량 키 생성 
      const vehicleKey = `${testRequest.vehicleInfo.manufacturer}-${testRequest.vehicleInfo.model}-${testRequest.vehicleInfo.year}-${testRequest.vehicleInfo.engineType}`;
      
      // AI를 통한 테스트 방법 제시
      const testPlan = await getEngineTestMethods(testRequest);
      
      // 테스트 계획 저장
      try {
        const savedPlan = await storage.saveEngineTestPlan({
          vehicleKey,
          odometerKm: testRequest.odometerKm,
          symptoms: testRequest.symptoms,
          equipment: testRequest.equipment,
          budgetLevel: testRequest.budgetLevel,
          timeAvailable: testRequest.timeAvailable,
          testSteps: testPlan.steps,
          estimatedCostRange: testPlan.estimatedCostRange,
        });
        
        console.log('엔진 테스트 계획 저장 완료:', savedPlan.id);
        res.json({ ...testPlan, planId: savedPlan.id });
      } catch (storageError) {
        console.warn('테스트 계획 저장 실패, 계획만 반환:', storageError instanceof Error ? storageError.message : 'Unknown storage error');
        res.json({ ...testPlan, planId: `temp-${Date.now()}` });
      }
      
    } catch (error) {
      console.error('엔진 테스트 방법 생성 오류:', error);
      
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          success: false, 
          message: "입력 데이터가 올바르지 않습니다", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: "엔진 테스트 방법 생성 중 오류 발생",
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  });

  // 엔진 테스트 결과 입력 및 마모 분석 API
  app.post("/api/engine-test/results", async (req, res) => {
    try {
      console.log('엔진 테스트 결과 입력 받음');
      const testResult = engineTestResultSchema.parse(req.body);
      
      // 테스트 결과 저장
      let savedResult;
      try {
        savedResult = await storage.saveEngineTestResult(testResult);
        console.log('엔진 테스트 결과 저장 완료:', savedResult.id);
      } catch (storageError) {
        console.warn('테스트 결과 저장 실패:', storageError instanceof Error ? storageError.message : 'Unknown storage error');
        savedResult = {
          id: `temp-result-${Date.now()}`,
          ...testResult,
          createdAt: new Date().toISOString(),
        };
      }

      // 마모 분석 수행
      const wearAssessment = calculateWearAssessment(testResult.readings, testResult.odometerKm);
      
      // 마모 분석 결과 저장
      try {
        const savedAssessment = await storage.saveWearAssessment({
          vehicleKey: testResult.vehicleKey,
          resultId: savedResult.id,
          wearScore: wearAssessment.wearScore,
          wearLevel: wearAssessment.wearLevel,
          cylindersAtRisk: wearAssessment.cylindersAtRisk,
          suspectedRootCauses: wearAssessment.suspectedRootCauses,
          confidence: wearAssessment.confidence,
          recommendedMix: wearAssessment.recommendedMix,
          finalViscosityHint: wearAssessment.finalViscosityHint,
          intervalAdjustmentPct: wearAssessment.intervalAdjustmentPct,
        });
        
        console.log('마모 분석 결과 저장 완료:', savedAssessment.id);
        res.json({
          success: true,
          result: savedResult,
          wearAssessment: savedAssessment,
          message: "엔진 테스트 결과와 마모 분석이 완료되었습니다"
        });
      } catch (storageError) {
        console.warn('마모 분석 저장 실패, 분석만 반환:', storageError instanceof Error ? storageError.message : 'Unknown storage error');
        res.json({
          success: true,
          result: savedResult,
          wearAssessment: {
            id: `temp-assessment-${Date.now()}`,
            ...wearAssessment,
            vehicleKey: testResult.vehicleKey,
            resultId: savedResult.id,
            createdAt: new Date().toISOString(),
          },
          message: "엔진 테스트 결과와 마모 분석이 완료되었습니다 (임시)"
        });
      }
      
    } catch (error) {
      console.error('엔진 테스트 결과 처리 오류:', error);
      
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          success: false, 
          message: "테스트 결과 데이터가 올바르지 않습니다", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: "엔진 테스트 결과 처리 중 오류 발생",
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  });

  // 최근 마모 분석 결과 조회 API
  app.get("/api/engine-test/latest", async (req, res) => {
    try {
      const vehicleKey = req.query.vehicleKey as string;
      
      if (!vehicleKey) {
        return res.status(400).json({
          success: false,
          message: "vehicleKey 파라미터가 필요합니다"
        });
      }
      
      console.log('최근 마모 분석 조회 요청:', vehicleKey);
      
      const latestAssessment = await storage.getLatestWearAssessment(vehicleKey);
      
      if (!latestAssessment) {
        return res.status(404).json({
          success: false,
          message: "해당 차량의 마모 분석 기록이 없습니다"
        });
      }
      
      console.log('최근 마모 분석 조회 완료:', latestAssessment.id);
      res.json({
        success: true,
        wearAssessment: latestAssessment
      });
      
    } catch (error) {
      console.error('마모 분석 조회 오류:', error);
      res.status(500).json({
        success: false,
        message: "마모 분석 조회 중 오류 발생",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// 마모 분석 계산 함수
function calculateWearAssessment(readings: TestReadings, odometerKm: number): WearAssessment {
  let wearScore = 0;
  let wearLevel: 'low' | 'moderate' | 'high' = 'low';
  const suspectedRootCauses: string[] = [];
  const cylindersAtRisk: number[] = [];
  let confidence = 85;
  let recommendedMix = "100:0 (5W-30:5W-40)";
  let finalViscosityHint = "5W-30";
  let intervalAdjustmentPct = 0;

  // 주행거리 기반 기본 평가
  if (odometerKm < 50000) {
    wearScore = 10;
    finalViscosityHint = "5W-30";
  } else if (odometerKm < 100000) {
    wearScore = 25;
    recommendedMix = "90:10 (5W-30:5W-40)";
    finalViscosityHint = "5W-31 수준";
    intervalAdjustmentPct = -10;
  } else if (odometerKm < 150000) {
    wearScore = 45;
    recommendedMix = "70:30 (5W-30:5W-40)";
    finalViscosityHint = "5W-33 수준";
    intervalAdjustmentPct = -20;
  } else if (odometerKm < 200000) {
    wearScore = 65;
    recommendedMix = "50:50 (5W-30:5W-40)";
    finalViscosityHint = "5W-35 수준";
    intervalAdjustmentPct = -30;
  } else {
    wearScore = 80;
    recommendedMix = "0:100 또는 5W-40";
    finalViscosityHint = "5W-40 이상";
    intervalAdjustmentPct = -40;
  }

  // 압축비 검사 평가
  if (readings.compressionPsi && readings.compressionPsi.length > 0) {
    const compressions = readings.compressionPsi;
    const avgCompression = compressions.reduce((a, b) => a + b, 0) / compressions.length;
    const maxVariation = Math.max(...compressions) - Math.min(...compressions);
    
    if (avgCompression < 120) { // 낮은 압축비
      wearScore += 20;
      suspectedRootCauses.push("낮은 압축비 - 피스톤링 또는 밸브 마모");
    }
    
    if (maxVariation > 20) { // 실린더간 편차 큰 경우
      wearScore += 15;
      suspectedRootCauses.push("실린더간 압축비 편차 - 불균등 마모");
      
      // 압축비가 낮은 실린더 식별
      compressions.forEach((psi, index) => {
        if (psi < avgCompression - 10) {
          cylindersAtRisk.push(index + 1);
        }
      });
    }
  }

  // 누설 검사 평가
  if (readings.leakDownPct && readings.leakDownPct.length > 0) {
    const leakdowns = readings.leakDownPct;
    const maxLeakdown = Math.max(...leakdowns);
    
    if (maxLeakdown > 20) { // 20% 이상 누설
      wearScore += 25;
      suspectedRootCauses.push("높은 누설률 - 밸브시트 또는 피스톤링 불량");
    } else if (maxLeakdown > 10) {
      wearScore += 10;
      suspectedRootCauses.push("중간 수준 누설 - 정밀 점검 필요");
    }
    
    // 누설률이 높은 기통 식별
    leakdowns.forEach((leakdown, index) => {
      if (leakdown > 15) { // 15% 이상 누설하는 기통은 위험
        if (!cylindersAtRisk.includes(index + 1)) {
          cylindersAtRisk.push(index + 1);
        }
      }
    });
  }

  // 🔧 기통별 상세 분석 (새로 추가된 기능)
  if (readings.cylinderAnalysis) {
    const cylAnalysis = readings.cylinderAnalysis;
    
    // 기통별 온도 분석
    if (cylAnalysis.cylinderTemperatures && cylAnalysis.cylinderTemperatures.length > 0) {
      const temps = cylAnalysis.cylinderTemperatures;
      const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length;
      const maxTemp = Math.max(...temps);
      
      if (maxTemp > avgTemp + 30) { // 평균 대비 30°C 이상 높은 기통
        wearScore += 15;
        suspectedRootCauses.push("기통별 온도 불균형 - 냉각계통 또는 연소 불량");
        
        temps.forEach((temp, index) => {
          if (temp > avgTemp + 20) {
            if (!cylindersAtRisk.includes(index + 1)) {
              cylindersAtRisk.push(index + 1);
            }
          }
        });
      }
    }
    
    // 기통별 진동 분석
    if (cylAnalysis.cylinderVibration && cylAnalysis.cylinderVibration.length > 0) {
      const vibrations = cylAnalysis.cylinderVibration;
      const avgVibration = vibrations.reduce((a, b) => a + b, 0) / vibrations.length;
      
      vibrations.forEach((vibration, index) => {
        if (vibration > 70) { // 높은 진동 수준
          wearScore += 10;
          suspectedRootCauses.push(`${index + 1}번 기통 과도한 진동 - 밸런싱 또는 마운트 문제`);
          if (!cylindersAtRisk.includes(index + 1)) {
            cylindersAtRisk.push(index + 1);
          }
        }
      });
    }
    
    // 기통별 오일 소모량 분석
    if (cylAnalysis.cylinderOilConsumption && cylAnalysis.cylinderOilConsumption.length > 0) {
      const oilConsumption = cylAnalysis.cylinderOilConsumption;
      const avgConsumption = oilConsumption.reduce((a, b) => a + b, 0) / oilConsumption.length;
      
      oilConsumption.forEach((consumption, index) => {
        if (consumption > avgConsumption * 2) { // 평균 대비 2배 이상 소모
          wearScore += 15;
          suspectedRootCauses.push(`${index + 1}번 기통 과도한 오일 소모 - 피스톤링 또는 밸브시일 손상`);
          if (!cylindersAtRisk.includes(index + 1)) {
            cylindersAtRisk.push(index + 1);
          }
        }
      });
    }
    
    // 기통별 연소 품질 분석
    if (cylAnalysis.cylinderCombustionQuality && cylAnalysis.cylinderCombustionQuality.length > 0) {
      const combustionQuality = cylAnalysis.cylinderCombustionQuality;
      
      combustionQuality.forEach((quality, index) => {
        if (quality === "poor") {
          wearScore += 20;
          suspectedRootCauses.push(`${index + 1}번 기통 연소 불량 - 연료분사기 또는 점화계통 문제`);
          if (!cylindersAtRisk.includes(index + 1)) {
            cylindersAtRisk.push(index + 1);
          }
        } else if (quality === "fair") {
          wearScore += 8;
          suspectedRootCauses.push(`${index + 1}번 기통 연소 품질 저하 - 점검 필요`);
        }
      });
    }
    
    // 기통별 카본 축적 분석
    if (cylAnalysis.cylinderCarbonDeposit && cylAnalysis.cylinderCarbonDeposit.length > 0) {
      const carbonDeposits = cylAnalysis.cylinderCarbonDeposit;
      
      carbonDeposits.forEach((carbon, index) => {
        if (carbon === "heavy") {
          wearScore += 15;
          suspectedRootCauses.push(`${index + 1}번 기통 심한 카본 축적 - 청소 또는 첨가제 필요`);
          intervalAdjustmentPct -= 10; // 교환 주기 단축
        } else if (carbon === "moderate") {
          wearScore += 5;
          suspectedRootCauses.push(`${index + 1}번 기통 카본 축적 - 주의 관찰`);
        }
      });
    }
    
    // 기통별 마모 패턴 분석
    if (cylAnalysis.cylinderWearPattern && cylAnalysis.cylinderWearPattern.length > 0) {
      const wearPatterns = cylAnalysis.cylinderWearPattern;
      
      wearPatterns.forEach((pattern, index) => {
        if (pattern === "excessive") {
          wearScore += 25;
          suspectedRootCauses.push(`${index + 1}번 기통 과도한 마모 - 즉시 정밀 점검 필요`);
          if (!cylindersAtRisk.includes(index + 1)) {
            cylindersAtRisk.push(index + 1);
          }
        } else if (pattern === "irregular") {
          wearScore += 12;
          suspectedRootCauses.push(`${index + 1}번 기통 불규칙 마모 - 정렬 또는 밸런싱 검토`);
        }
      });
    }
  }

  // UOA 분석 평가
  if (readings.uoa) {
    const uoa = readings.uoa;
    
    // 철(Fe) 농도 평가
    if (uoa.Fe > 60) {
      wearScore += 20;
      suspectedRootCauses.push("높은 철 농도 - 실린더/피스톤 마모");
    } else if (uoa.Fe > 30) {
      wearScore += 10;
      suspectedRootCauses.push("중간 철 농도 - 정상 범위 상한");
    }
    
    // 구리(Cu) 농도 평가  
    if (uoa.Cu > 25) {
      wearScore += 15;
      suspectedRootCauses.push("높은 구리 농도 - 베어링 마모");
    } else if (uoa.Cu > 15) {
      wearScore += 5;
      suspectedRootCauses.push("중간 구리 농도 - 베어링 상태 주의");
    }
    
    // 연료 희석 평가
    if (uoa.fuelPct > 5) {
      wearScore += 10;
      suspectedRootCauses.push("연료 희석 - 연료 시스템 점검 필요");
      intervalAdjustmentPct -= 20; // 교환 주기 단축
    }
    
    // 수분 평가
    if (uoa.waterPct > 1) {
      wearScore += 15;
      suspectedRootCauses.push("수분 침입 - 냉각 시스템 점검 필요");
    }
  }

  // 오일 압력 평가
  if (readings.oilPressureHotIdle !== undefined && readings.oilPressureHotIdle < 10) {
    wearScore += 15;
    suspectedRootCauses.push("낮은 오일 압력 - 오일 펌프 또는 베어링 마모");
  }

  // OBD2 진단 평가
  if (readings.misfireCounts && readings.misfireCounts.some(count => count > 10)) {
    wearScore += 10;
    suspectedRootCauses.push("실화 발생 - 점화 시스템 또는 압축 문제");
  }

  if (readings.dtcs && readings.dtcs.length > 0) {
    wearScore += 5;
    suspectedRootCauses.push(`진단 코드 감지: ${readings.dtcs.join(', ')}`);
  }

  // 블로우 바이 평가
  if (readings.blowBy === 'high') {
    wearScore += 20;
    suspectedRootCauses.push("높은 블로우 바이 - 피스톤링 마모");
  } else if (readings.blowBy === 'medium') {
    wearScore += 10;
    suspectedRootCauses.push("중간 블로우 바이 - 모니터링 필요");
  }

  // 보어스코프 평가
  if (readings.borescopeFindings) {
    switch (readings.borescopeFindings) {
      case 'scored':
        wearScore += 30;
        suspectedRootCauses.push("실린더 스코어링 - 심각한 마모");
        break;
      case 'scuffing':
        wearScore += 20;
        suspectedRootCauses.push("실린더 스커핑 - 중간 마모");
        break;
      case 'varnish':
        wearScore += 10;
        suspectedRootCauses.push("바니시 형성 - 고온 운전 또는 오래된 오일");
        break;
    }
  }

  // 최종 점수 제한 (0-100)
  wearScore = Math.min(100, Math.max(0, wearScore));

  // 마모 수준 결정
  if (wearScore >= 70) {
    wearLevel = 'high';
    confidence = Math.max(confidence - 15, 60);
  } else if (wearScore >= 40) {
    wearLevel = 'moderate';
    confidence = Math.max(confidence - 5, 70);
  } else {
    wearLevel = 'low';
  }

  // 기본 원인이 없는 경우
  if (suspectedRootCauses.length === 0) {
    suspectedRootCauses.push("정상적인 사용 마모");
  }

  return {
    wearScore,
    wearLevel,
    cylindersAtRisk: cylindersAtRisk.length > 0 ? cylindersAtRisk : undefined,
    suspectedRootCauses,
    confidence,
    recommendedMix,
    finalViscosityHint,
    intervalAdjustmentPct,
  };
}
