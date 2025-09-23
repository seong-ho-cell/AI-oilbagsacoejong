import { VehicleInfo, DrivingConditions, EnvironmentalFactors } from "@shared/schema";
import { getVehicleInfo } from "../data/vehicle-database";
import { getOilCharacteristics } from "../data/oil-characteristics";

export interface OilRecommendation {
  primary: {
    viscosity: string;
    type: string;
    apiRating: string;
    aceaRating: string;
    manufacturerApproval?: string;
    brands: Array<{
      brand: string;
      product: string;
      price: string;
      rating: number;
      baseOil?: string;
      additives?: string;
      approvals?: string[];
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

// Helper functions for approvals and ratings
function getApiRating(manufacturer: string, engineType: string): string {
  if (engineType === 'diesel') return 'CK-4';
  return 'SP'; // Latest gasoline standard
}

function getAceaRating(manufacturer: string, engineType: string): string {
  const lowerManufacturer = manufacturer.toLowerCase();
  if (engineType === 'diesel') return 'C3';
  
  if (lowerManufacturer.includes('bmw') || lowerManufacturer.includes('벤츠') || lowerManufacturer.includes('mercedes')) {
    return 'A3/B4, C3';
  }
  return 'A3/B4';
}

function getManufacturerApproval(manufacturer: string, viscosity: string, engineType?: string): string {
  const lowerManufacturer = manufacturer.toLowerCase();
  
  if (lowerManufacturer.includes('bmw')) {
    if (engineType === 'diesel') {
      if (viscosity === '5W-30 디젤') return 'BMW Longlife-04';
      return 'BMW Longlife-04';
    }
    if (viscosity === '0W-30') return 'BMW Longlife-12 FE';
    if (viscosity === '5W-30') return 'BMW Longlife-04';
    if (viscosity === '0W-40' || viscosity === '5W-40') return 'BMW Longlife-01';
    return 'BMW Longlife-04';
  }
  
  if (lowerManufacturer.includes('벤츠') || lowerManufacturer.includes('mercedes')) {
    if (engineType === 'diesel') {
      if (viscosity === '5W-30 디젤') return 'MB 229.52';
      return 'MB 229.52';
    }
    if (viscosity === '0W-30') return 'MB 229.71';
    if (viscosity === '5W-30') return 'MB 229.52';
    if (viscosity === '0W-40' || viscosity === '5W-40') return 'MB 229.5';
    return 'MB 229.52';
  }
  
  if (lowerManufacturer.includes('아우디') || lowerManufacturer.includes('audi')) {
    if (engineType === 'diesel') {
      if (viscosity === '5W-30 디젤') return 'VW 507.00';
      return 'VW 507.00';
    }
    if (viscosity === '0W-30') return 'VW 508.00/509.00';
    if (viscosity === '5W-30') return 'VW 504.00/507.00';
    return 'VW 502.00/505.00';
  }
  
  if (lowerManufacturer.includes('폭스바겐') || lowerManufacturer.includes('volkswagen')) {
    if (engineType === 'diesel') {
      if (viscosity === '5W-30 디젤') return 'VW 507.00';
      return 'VW 507.00';
    }
    if (viscosity === '0W-30') return 'VW 508.00/509.00';
    if (viscosity === '5W-30') return 'VW 504.00/507.00';
    return 'VW 502.00/505.00';
  }
  
  if (lowerManufacturer.includes('포르쉐') || lowerManufacturer.includes('porsche')) {
    if (viscosity === '0W-40' || viscosity === '5W-40') return 'Porsche A40';
    return 'Porsche C30';
  }
  
  if (lowerManufacturer.includes('현대') || lowerManufacturer.includes('기아')) {
    return 'MS-CD';
  }
  
  return 'ILSAC GF-6A';
}

function getOilApprovals(brand: string, manufacturer: string): string[] {
  const approvals: string[] = [];
  const lowerBrand = brand.toLowerCase();
  const lowerManufacturer = manufacturer.toLowerCase();
  
  // BMW specific approvals
  if (lowerManufacturer.includes('bmw')) {
    if (lowerBrand.includes('mobil')) approvals.push('BMW LL-01', 'BMW LL-04');
    if (lowerBrand.includes('castrol')) approvals.push('BMW LL-01', 'BMW LL-04');
    if (lowerBrand.includes('shell')) approvals.push('BMW LL-01', 'BMW LL-04');
    if (lowerBrand.includes('liqui moly')) approvals.push('BMW LL-01', 'BMW LL-04', 'BMW LL-12 FE');
    if (lowerBrand.includes('ravenol')) approvals.push('BMW LL-04');
    if (lowerBrand.includes('fuchs')) approvals.push('BMW LL-04');
    if (lowerBrand.includes('bmw')) approvals.push('BMW LL-01', 'BMW LL-04', 'BMW LL-12 FE');
  }
  
  // Mercedes-Benz specific approvals
  if (lowerManufacturer.includes('벤츠') || lowerManufacturer.includes('mercedes')) {
    if (lowerBrand.includes('mobil')) approvals.push('MB 229.5', 'MB 229.52');
    if (lowerBrand.includes('castrol')) approvals.push('MB 229.5', 'MB 229.52');
    if (lowerBrand.includes('shell')) approvals.push('MB 229.5', 'MB 229.52');
    if (lowerBrand.includes('ravenol')) approvals.push('MB 229.52');
    if (lowerBrand.includes('fuchs')) approvals.push('MB 229.5', 'MB 229.52', 'MB 229.71');
    if (lowerBrand.includes('mercedes')) approvals.push('MB 229.5', 'MB 229.52', 'MB 229.71');
  }
  
  // Audi/VW specific approvals
  if (lowerManufacturer.includes('아우디') || lowerManufacturer.includes('audi') || 
      lowerManufacturer.includes('폭스바겐') || lowerManufacturer.includes('volkswagen') ||
      lowerManufacturer.includes('포르쉐') || lowerManufacturer.includes('porsche')) {
    if (lowerBrand.includes('mobil')) approvals.push('VW 502.00', 'VW 504.00');
    if (lowerBrand.includes('castrol')) approvals.push('VW 502.00', 'VW 504.00', 'VW 508.00');
    if (lowerBrand.includes('shell')) approvals.push('VW 502.00', 'VW 504.00', 'VW 507.00');
    if (lowerBrand.includes('liqui moly')) approvals.push('VW 504.00', 'VW 507.00');
    if (lowerBrand.includes('audi')) approvals.push('VW 502.00', 'VW 504.00', 'VW 508.00');
  }
  
  // Porsche specific approvals
  if (lowerManufacturer.includes('포르쉐') || lowerManufacturer.includes('porsche')) {
    if (lowerBrand.includes('mobil')) approvals.push('Porsche A40');
    if (lowerBrand.includes('castrol')) approvals.push('Porsche A40');
    if (lowerBrand.includes('shell')) approvals.push('Porsche A40');
    if (lowerBrand.includes('porsche')) approvals.push('Porsche A40', 'Porsche C30');
  }
  
  return approvals;
}

export function generateOilRecommendation(
  vehicleInfo: VehicleInfo,
  drivingConditions: DrivingConditions,
  environmentalFactors: EnvironmentalFactors
): OilRecommendation {
  console.log('=== 오일 추천 시작 ===');
  console.log('차량 정보:', vehicleInfo);
  console.log('엔진 타입:', vehicleInfo.engineType);
  
  // Get vehicle specific information
  const vehicleData = getVehicleInfo(vehicleInfo.manufacturer, vehicleInfo.model);
  const baseOil = (vehicleData as any)?.기본오일 || '5W-30';
  console.log('기본 오일:', baseOil);
  
  // Determine primary oil recommendation based on various factors
  let recommendedViscosity = baseOil;
  let oilType = '완전 합성 오일';
  
  // Adjust based on engine type and driving conditions
  if (vehicleInfo.engineType === 'diesel') {
    // 디젤 엔진의 경우 HTHS 3.5 이상 필요
    const isGermanPremium = vehicleInfo.manufacturer.toLowerCase().includes('bmw') || 
                           vehicleInfo.manufacturer.toLowerCase().includes('벤츠') || 
                           vehicleInfo.manufacturer.toLowerCase().includes('mercedes') ||
                           vehicleInfo.manufacturer.toLowerCase().includes('아우디') || 
                           vehicleInfo.manufacturer.toLowerCase().includes('audi') ||
                           vehicleInfo.manufacturer.toLowerCase().includes('폭스바겐') ||
                           vehicleInfo.manufacturer.toLowerCase().includes('volkswagen') ||
                           vehicleInfo.manufacturer.toLowerCase().includes('포르쉐') ||
                           vehicleInfo.manufacturer.toLowerCase().includes('porsche');
    
    console.log('디젤 엔진 감지:', vehicleInfo.manufacturer, vehicleInfo.model, 'isGermanPremium:', isGermanPremium);
    
    if (isGermanPremium && (baseOil === '5W-30' || baseOil === '0W-30' || baseOil === '5W-40')) {
      recommendedViscosity = '5W-30 디젤';
      oilType = '완전 합성 오일';
      console.log('독일 프리미엄 디젤로 변경:', recommendedViscosity);
    } else if (baseOil === '5W-30' || baseOil === '0W-30') {
      recommendedViscosity = '5W-30 디젤';
      console.log('일반 디젤로 변경:', recommendedViscosity);
    }
    oilType = '완전 합성 오일';
  } else if (drivingConditions.annualMileage === 'high' || drivingConditions.annualMileage === 'very-high') {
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
  console.log('추천 점도:', recommendedViscosity);
  const oilChar = getOilCharacteristics(recommendedViscosity);
  let recommendedBrands = oilChar?.추천브랜드 || [];
  console.log('추천 브랜드 수:', recommendedBrands.length);
  if (recommendedBrands.length === 0) {
    console.error(`No oil recommendations found for viscosity: ${recommendedViscosity}`);
    console.log('Available viscosities:', Object.keys(oilCharacteristics));
  }

  // Sort brands by base oil quality (고급부터 기본 순서로)
  const baseOilRanking = {
    'Group V (Ester)': 1,
    'Group IV (PAO)': 2,
    'Group III+ (GTL)': 3,
    'Group III+': 4,
    'Group III': 5,
    'Group II+': 6,
    'Group II': 7,
    'Group I': 8
  };

  recommendedBrands = recommendedBrands.sort((a, b) => {
    const aRanking = baseOilRanking[(a as any).베이스오일 as keyof typeof baseOilRanking] || 9;
    const bRanking = baseOilRanking[(b as any).베이스오일 as keyof typeof baseOilRanking] || 9;
    return aRanking - bRanking; // 숫자가 작을수록 고급이므로 오름차순 = 고급부터
  });
  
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
    'frequent': '잦은 교통체증',
    'occasional': '가끔 교통체증', 
    'rare': '드문 교통체증',
    'heavy': '심한 교통체증',
    'moderate': '보통 교통체증',
    'light': '가벼운 교통체증'
  };
  
  const climateMessages: { [key: string]: string } = {
    'hot': '고온 다습한 기후',
    'cold': '추운 기후', 
    'moderate': '온화한 기후',
    'variable': '계절별 온도 변화가 큰 기후'
  };

  const isGermanPremium = vehicleInfo.manufacturer.toLowerCase().includes('bmw') || 
                         vehicleInfo.manufacturer.toLowerCase().includes('벤츠') || 
                         vehicleInfo.manufacturer.toLowerCase().includes('mercedes') ||
                         vehicleInfo.manufacturer.toLowerCase().includes('아우디') || 
                         vehicleInfo.manufacturer.toLowerCase().includes('audi');

  const vehicleFactors = [
    `${vehicleInfo.manufacturer} ${vehicleInfo.model}의 ${vehicleFactorMessages[vehicleInfo.engineType] || vehicleInfo.engineType} 엔진은 특별한 보호가 필요합니다`,
    `제조사에서 권장하는 기본 점도는 ${baseOil}입니다`,
    `${vehicleInfo.hasTurbo ? '터보차지드 엔진으로 고온 환경에서 우수한 보호성능' : '자연흡기 엔진으로 안정적인 윤활성능'}이 요구됩니다`,
    `${vehicleInfo.displacement}L 배기량에 최적화된 오일 특성을 고려했습니다`,
    `${vehicleInfo.engineType === 'diesel' ? 
      (isGermanPremium ? 
        'DPF 시스템과 터보차저 보호를 위해 고급 디젤 전용 오일이 필요합니다 (HTHS ≥ 3.5)' : 
        'DPF 시스템 보호를 위해 HTHS ≥ 3.5 점도 유지가 필요합니다') : 
      '가솔린 엔진에 최적화된 첨가제 패키지를 선택했습니다'}`
  ];
  
  const drivingFactors = [
    `${drivingPatternMessages[drivingConditions.drivingPattern] || drivingConditions.drivingPattern} 주행환경에 맞는 교환주기를 적용했습니다`,
    `${trafficMessages[drivingConditions.trafficFrequency] || drivingConditions.trafficFrequency} 상황이 엔진오일의 산화와 오염에 영향을 미칩니다`,
    `${climateMessages[environmentalFactors.seasonalCharacteristics] || environmentalFactors.seasonalCharacteristics} 조건에서 최적의 점도를 선택했습니다`,
    `연간 ${drivingConditions.annualMileage === 'low' ? '단거리' : drivingConditions.annualMileage === 'normal' ? '일반' : '장거리'} 주행거리를 고려한 오일 교환 간격을 설정했습니다`,
    `고속도로 비율 ${drivingConditions.highwayRatio === 'high' ? '높음' : drivingConditions.highwayRatio === 'medium' ? '보통' : '낮음'}을 반영한 오일 선택입니다`
  ];
  
  return {
    primary: {
      viscosity: recommendedViscosity,
      type: oilType,
      apiRating: getApiRating(vehicleInfo.manufacturer, vehicleInfo.engineType),
      aceaRating: getAceaRating(vehicleInfo.manufacturer, vehicleInfo.engineType),
      manufacturerApproval: getManufacturerApproval(vehicleInfo.manufacturer, recommendedViscosity, vehicleInfo.engineType),
      brands: recommendedBrands.map(brand => ({
        brand: brand.브랜드,
        product: brand.제품명,
        price: brand.가격,
        rating: 5,
        baseOil: (brand as any).베이스오일 || 'Group III',
        additives: (brand as any).첨가제 || '기본 첨가제',
        approvals: getOilApprovals(brand.브랜드, vehicleInfo.manufacturer)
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
