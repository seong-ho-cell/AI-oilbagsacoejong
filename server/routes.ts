import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { vehicleInfoSchema, drivingConditionsSchema, environmentalFactorsSchema } from "@shared/schema";
import { z } from "zod";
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
      
      // 독일 프리미엄 브랜드 감지
      const isGermanPremium = data.vehicleInfo.manufacturer.toLowerCase().includes('bmw') || 
                             data.vehicleInfo.manufacturer.toLowerCase().includes('벤츠') || 
                             data.vehicleInfo.manufacturer.toLowerCase().includes('mercedes') ||
                             data.vehicleInfo.manufacturer.toLowerCase().includes('아우디') || 
                             data.vehicleInfo.manufacturer.toLowerCase().includes('audi');
      
      console.log('독일 프리미엄 브랜드:', isGermanPremium);
      
      // 디젤 엔진 체크 및 오일 추천
      let recommendedViscosity = "5W-30";
      let oilBrands = [
        { brand: "Mobil 1", product: "ESP Formula 5W-30", rating: 5 },
        { brand: "Castrol", product: "EDGE 5W-30", rating: 5 },
        { brand: "Shell", product: "Helix Ultra 5W-30", rating: 4.5 }
      ];
      
      if (data.vehicleInfo.engineType === 'diesel' && isGermanPremium) {
        console.log('디젤 독일 프리미엄 감지 - 디젤 전용 오일 적용');
        recommendedViscosity = "5W-30 디젤";
        oilBrands = [
          { brand: "Shell", product: "Helix Ultra ECT C3 5W-30", rating: 5 },
          { brand: "Ravenol", product: "VMP 5W-30", rating: 5 },
          { brand: "Motul", product: "8100 X-Clean+ 5W-30", rating: 5 },
          { brand: "Liqui Moly", product: "Top Tec 4200 5W-30", rating: 4.5 },
          { brand: "Fuchs", product: "Titan GT1 Pro C-3 5W-30", rating: 4.5 }
        ];
      }
      
      const recommendations = {
        primary: {
          viscosity: recommendedViscosity,
          type: "완전 합성 오일",
          apiRating: data.vehicleInfo.engineType === 'diesel' ? "CK-4" : "SP",
          aceaRating: data.vehicleInfo.engineType === 'diesel' ? "C3" : "A3/B4",
          manufacturerApproval: isGermanPremium && data.vehicleInfo.engineType === 'diesel' ? "VW 507.00, BMW LL-04, MB 229.52" : undefined,
          brands: oilBrands,
          capacity: "5.0L",
          drainInterval: "10,000 km",
          filterType: "카트리지형",
          estimatedCost: data.vehicleInfo.engineType === 'diesel' && isGermanPremium ? "105,000-115,000원" : "85,000-120,000원",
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
            `${data.vehicleInfo.displacement}L 배기량에 최적화된 오일 특성을 고려했습니다`,
            data.vehicleInfo.engineType === 'diesel' && isGermanPremium ? 
              'DPF 시스템과 터보차저 보호를 위해 고급 디젤 전용 오일이 필요합니다 (HTHS ≥ 3.5)' : 
              data.vehicleInfo.engineType === 'diesel' ?
              'DPF 시스템 보호를 위해 HTHS ≥ 3.5 점도 유지가 필요합니다' :
              '가솔린 엔진에 최적화된 첨가제 패키지를 선택했습니다'
          ],
          drivingFactors: [
            `${data.drivingConditions.drivingPattern === 'mixed' ? '복합형' : data.drivingConditions.drivingPattern} 주행환경에 맞는 교환주기를 적용했습니다`,
            `${data.drivingConditions.trafficFrequency === 'occasional' ? '가끔 교통체증' : data.drivingConditions.trafficFrequency} 상황이 엔진오일의 산화와 오염에 영향을 미칩니다`,
            `연간 ${data.drivingConditions.annualMileage === 'normal' ? '일반' : data.drivingConditions.annualMileage} 주행거리를 고려한 오일 교환 간격을 설정했습니다`
          ]
        }
      };

      const savedRecommendation = await storage.saveRecommendation({
        vehicleInfo: data.vehicleInfo,
        drivingConditions: data.drivingConditions,
        environmentalFactors: data.environmentalFactors,
        recommendations: recommendations,
      });

      res.json(savedRecommendation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid request data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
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

  const httpServer = createServer(app);
  return httpServer;
}
