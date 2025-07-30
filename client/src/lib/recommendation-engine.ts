import { VehicleInfo, DrivingConditions, EnvironmentalFactors } from "@shared/schema";
import { getVehicleInfo } from "../data/vehicle-database";
import { getOilCharacteristics } from "../data/oil-characteristics";

export interface OilRecommendation {
  primary: {
    viscosity: string;
    type: string;
    apiRating: string;
    aceaRating: string;
    brands: Array<{
      brand: string;
      product: string;
      rating: number;
    }>;
    capacity: string;
    drainInterval: string;
    filterType: string;
    estimatedCost: string;
    matchPercentage: number;
  };
  alternatives: Array<{
    type: string;
    viscosity: string;
    oilType: string;
    brands: string[];
    interval: string;
    estimatedCost: string;
    matchPercentage: number;
  }>;
  reasoning: {
    vehicleFactors: string[];
    drivingFactors: string[];
  };
}

export function generateOilRecommendation(
  vehicleInfo: VehicleInfo,
  drivingConditions: DrivingConditions,
  environmentalFactors: EnvironmentalFactors
): OilRecommendation {
  // Get vehicle specific information
  const vehicleData = getVehicleInfo(vehicleInfo.manufacturer, vehicleInfo.model);
  const baseOil = (vehicleData as any)?.기본오일 || '5W-30';
  
  // Determine primary oil recommendation based on various factors
  let recommendedViscosity = baseOil;
  let oilType = '완전 합성 오일';
  
  // Adjust based on driving conditions
  if (drivingConditions.annualMileage === 'high' || drivingConditions.annualMileage === 'very-high') {
    if (baseOil === '5W-30') {
      recommendedViscosity = '5W-40'; // Higher viscosity for high mileage
    }
    oilType = '완전 합성 오일';
  }
  
  if (drivingConditions.aggressiveDrivingFrequency === 'frequently') {
    recommendedViscosity = '5W-40';
    oilType = '완전 합성 오일';
  }
  
  // Adjust based on environmental factors
  if (environmentalFactors.region === 'hot' || environmentalFactors.seasonalCharacteristics === 'hot') {
    if (recommendedViscosity === '5W-30') {
      recommendedViscosity = '5W-40';
    }
  }
  
  if (environmentalFactors.region === 'cold') {
    if (recommendedViscosity === '5W-40') {
      recommendedViscosity = '0W-30';
    } else if (recommendedViscosity === '5W-30') {
      recommendedViscosity = '0W-20';
    }
  }
  
  // Budget considerations
  if (environmentalFactors.budgetLevel === 'economy') {
    oilType = '세미 합성 오일';
  } else if (environmentalFactors.budgetLevel === 'premium' || environmentalFactors.budgetLevel === 'no-limit') {
    oilType = '완전 합성 오일';
  }
  
  // Get oil characteristics
  const oilChar = getOilCharacteristics(recommendedViscosity);
  const recommendedBrands = oilChar?.추천브랜드 || [];
  
  // Calculate drain interval
  let drainInterval = '10,000 km';
  if (oilType === '완전 합성 오일' && environmentalFactors.maintenanceInterval === 'extended') {
    drainInterval = '15,000 km';
  } else if (environmentalFactors.maintenanceInterval === 'severe') {
    drainInterval = '7,500 km';
  }
  
  // Estimate capacity based on engine displacement
  let capacity = '4.2L';
  if (vehicleInfo.displacement) {
    const displacement = parseFloat(vehicleInfo.displacement);
    if (displacement <= 1.5) capacity = '3.5L';
    else if (displacement <= 2.0) capacity = '4.0L';
    else if (displacement <= 2.5) capacity = '4.5L';
    else if (displacement <= 3.0) capacity = '5.0L';
    else capacity = '5.5L';
  }
  
  // Estimate cost based on oil type and capacity
  let estimatedCost = '85,000-120,000원';
  if (oilType === '세미 합성 오일') {
    estimatedCost = '45,000-65,000원';
  } else if (oilType === '완전 합성 오일' && environmentalFactors.budgetLevel === 'premium') {
    estimatedCost = '110,000-140,000원';
  }
  
  // Generate Korean reasoning
  const vehicleFactorMessages: { [key: string]: string } = {
    'gasoline': '가솔린',
    'diesel': '디젤',
    'hybrid': '하이브리드'
  };
  
  const drivingPatternMessages: { [key: string]: string } = {
    'city': '도심형',
    'highway': '고속도로형', 
    'mixed': '복합형',
    'performance': '고성능형'
  };
  
  const trafficMessages: { [key: string]: string } = {
    'heavy': '심한 교통체증',
    'moderate': '보통 교통체증',
    'light': '가벼운 교통체증',
    'occasional': '가끔 교통체증'
  };
  
  const climateMessages: { [key: string]: string } = {
    'hot': '더운 기후',
    'cold': '추운 기후', 
    'moderate': '온화한 기후',
    'variable': '변화하는 기후'
  };

  const vehicleFactors = [
    `${vehicleFactorMessages[vehicleInfo.engineType] || vehicleInfo.engineType} 엔진은 특별한 보호가 필요합니다`,
    `제조사 사양은 ${baseOil} 점도를 권장합니다`,
    `${vehicleInfo.hasTurbo ? '터보차지드' : '자연흡기'} 엔진 특성이 고려되었습니다`
  ];
  
  const drivingFactors = [
    `${drivingPatternMessages[drivingConditions.drivingPattern] || drivingConditions.drivingPattern} 주행 패턴에 적합한 교환 주기입니다`,
    `${trafficMessages[drivingConditions.trafficFrequency] || drivingConditions.trafficFrequency} 환경이 오일 스트레스 수준에 영향을 줍니다`,
    `${climateMessages[environmentalFactors.seasonalCharacteristics] || environmentalFactors.seasonalCharacteristics}가 점도 선택을 지원합니다`
  ];
  
  return {
    primary: {
      viscosity: recommendedViscosity,
      type: oilType,
      apiRating: 'SP',
      aceaRating: 'A3/B4',
      brands: recommendedBrands.map(brand => ({
        brand: brand.브랜드,
        product: brand.제품명,
        price: brand.가격,
        rating: 5
      })),
      capacity,
      drainInterval,
      filterType: '카트리지형',
      estimatedCost,
      matchPercentage: 98
    },
    alternatives: [
      {
        type: '경제형 옵션',
        viscosity: baseOil,
        oilType: '세미 합성 오일',
        brands: ['Valvoline MaxLife ' + baseOil, 'SK ZIC A+ ' + baseOil, 'S-Oil Seven ' + baseOil],
        interval: '7,500 km',
        estimatedCost: '45,000-65,000원',
        matchPercentage: 85
      },
      {
        type: '고성능 옵션',
        viscosity: recommendedViscosity === '5W-30' ? '0W-30' : '0W-40',
        oilType: '완전 합성 오일',
        brands: ['Mobil 1 Extended Performance', 'Castrol Edge Titanium', 'Liqui Moly Top Tec'],
        interval: '15,000 km',
        estimatedCost: '105,000-140,000원',
        matchPercentage: 95
      }
    ],
    reasoning: {
      vehicleFactors,
      drivingFactors
    }
  };
}
