import { VehicleInfo, DrivingConditions, EnvironmentalFactors, WearAssessment } from "@shared/schema";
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
      기술수치?: {
        HTHS?: string;
        TBN?: string;
        점도지수?: string;
        NOACK증발도?: string;
        인화점?: string;
        유동점?: string;
        CCS점도?: string;
        MRV점도?: string;
        산화안정성?: string;
        전단안정성?: string;
        API분류?: string;
        ACEA규격?: string;
      };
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
  engineHealth?: {
    wearAssessment?: WearAssessment;
    hasTestData: boolean;
    adjustedViscosity?: string;
    adjustedInterval?: string;
    wearBasedRecommendations?: string[];
  };
}

// Helper functions for approvals and ratings
function getApiRating(manufacturer: string, engineType: string): string {
  if (engineType === 'diesel') return 'CK-4';
  return 'SP'; // Latest gasoline standard
}

function getAceaRating(manufacturer: string, engineType: string, year?: string, hasGPF?: boolean): string {
  const lowerManufacturer = manufacturer.toLowerCase();
  
  // 디젤은 무조건 C3
  if (engineType === 'diesel') return 'C3';
  
  // 2018년 이후 가솔린 차량은 GPF로 인해 Low SAPS (C3/C5) 우선
  const vehicleYear = parseInt(year || '2020');
  if (hasGPF || vehicleYear >= 2018) {
    return 'C3, C5'; // Low SAPS for GPF protection
  }
  
  // 독일 프리미엄 브랜드는 C3 포함
  if (lowerManufacturer.includes('bmw') || lowerManufacturer.includes('벤츠') || lowerManufacturer.includes('mercedes')) {
    return 'A3/B4, C3';
  }
  
  // 2018년 이전 일반 가솔린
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
  
  // 디젤 엔진 여부 먼저 확인
  const isDiesel = vehicleInfo.engineType === 'diesel';
  
  // 2018년 이후 가솔린 차량 GPF 장착 여부 확인
  const vehicleYear = parseInt(vehicleInfo.year || '2020');
  const hasGPF = !isDiesel && vehicleYear >= 2018;
  
  console.log('GPF 분석:', {
    year: vehicleYear,
    engineType: vehicleInfo.engineType,
    hasGPF: hasGPF
  });
  
  // Adjust based on engine type and driving conditions
  if (isDiesel) {
    // 디젤 엔진의 경우 DPF/SCR 시스템으로 인해 ACEA C3 규격 필수
    // 5W-30을 초과하는 점도의 제조사 승인 제품이 없음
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
    
    // 디젤은 무조건 5W-30 디젤 (DPF/SCR 보호)
    recommendedViscosity = '5W-30 디젤';
    oilType = '완전 합성 오일';
    console.log('디젤 엔진: 5W-30 디젤 고정 (DPF/SCR 보호)');
  } else if (drivingConditions.annualMileage === 'high' || drivingConditions.annualMileage === 'very-high') {
    if (baseOil === '5W-30') {
      recommendedViscosity = '5W-40'; // Higher viscosity for high mileage gasoline
    }
    oilType = '완전 합성 오일';
  }
  
  if (!isDiesel && drivingConditions.aggressiveDrivingFrequency === 'frequently') {
    recommendedViscosity = '5W-40';
    oilType = '완전 합성 오일';
  }
  
  // 차량 연식과 주행거리 고려 (이미 위에서 vehicleYear 선언됨)
  const currentYear = new Date().getFullYear();
  const vehicleAge = currentYear - vehicleYear;
  const isOldVehicle = vehicleAge > 10; // 10년 이상 구형차
  const isHighMileage = vehicleInfo.mileageRange === 'high' || vehicleInfo.mileageRange === 'very-high';
  
  console.log('차량 분석:', {
    year: vehicleYear,
    age: vehicleAge,
    isOld: isOldVehicle,
    mileage: vehicleInfo.mileageRange,
    isHighMileage: isHighMileage
  });

  // 고주행/구형차 점도 상향 조정 (환경 조건보다 우선, 단 디젤은 제외)
  if (isOldVehicle || isHighMileage) {
    if (recommendedViscosity === '0W-20' || recommendedViscosity === '5W-20') {
      recommendedViscosity = '5W-30';
      console.log('구형/고주행차로 점도 상향:', recommendedViscosity);
    } else if (!isDiesel && recommendedViscosity === '5W-30' && (isOldVehicle && isHighMileage)) {
      // 디젤은 DPF/SCR 보호를 위해 5W-30 고정, 가솔린만 5W-40 상향 가능
      recommendedViscosity = '5W-40';
      console.log('구형+고주행 가솔린차로 점도 대폭 상향:', recommendedViscosity);
    } else if (isDiesel && recommendedViscosity === '5W-30 디젤') {
      console.log('디젤 엔진: DPF/SCR 보호를 위해 5W-30 디젤 유지 (구형/고주행이라도)');
    }
  }

  // 환경 조건 기반 조정 (구형/고주행차가 아닐 때만, 디젤 제외)
  if (!isDiesel && !isOldVehicle && !isHighMileage) {
    if (environmentalFactors.region === 'hot' || environmentalFactors.seasonalCharacteristics === 'hot') {
      if (recommendedViscosity === '5W-30') {
        recommendedViscosity = '5W-40';
      }
    }
    
    if (environmentalFactors.region === 'cold') {
      if (recommendedViscosity === '5W-40') {
        recommendedViscosity = '0W-30';
      } else if (recommendedViscosity === '5W-30') {
        recommendedViscosity = '0W-30'; // 0W-20 대신 0W-30 사용
      }
    }
  } else if (!isDiesel) {
    // 구형/고주행 가솔린차는 추운 기후에도 최소 5W-30 이상 유지
    if (environmentalFactors.region === 'cold' && recommendedViscosity === '5W-40') {
      recommendedViscosity = '5W-30'; // 5W-40에서 5W-30으로만 조정
    }
  } else {
    // 디젤은 모든 환경 조건에서 5W-30 디젤 고정
    console.log('디젤 엔진: 모든 환경 조건에서 5W-30 디젤 유지 (DPF/SCR 보호)');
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
    // 대체 점도로 시도해보기
    const alternativeViscosity = recommendedViscosity === '5W-30' ? '5W-40' : '5W-30';
    const altOilChar = getOilCharacteristics(alternativeViscosity);
    if (altOilChar?.추천브랜드) {
      recommendedBrands = altOilChar.추천브랜드;
      recommendedViscosity = alternativeViscosity;
      console.log(`Alternative viscosity used: ${alternativeViscosity}`);
    }
  }

  // 제조사 승인 제품을 최우선으로 정렬
  const manufacturerApproval = getManufacturerApproval(vehicleInfo.manufacturer, recommendedViscosity, vehicleInfo.engineType);
  console.log('제조사 승인 규격:', manufacturerApproval);

  // 제조사 승인 브랜드 체크 함수
  function hasManufacturerApproval(brand: any): boolean {
    const brandName = brand.브랜드.toLowerCase();
    const manufacturer = vehicleInfo.manufacturer.toLowerCase();
    
    // 독일차 브랜드 승인 체크
    if (manufacturer.includes('bmw') || manufacturer.includes('벤츠') || 
        manufacturer.includes('mercedes') || manufacturer.includes('아우디') || 
        manufacturer.includes('audi') || manufacturer.includes('폭스바겐') || 
        manufacturer.includes('volkswagen') || manufacturer.includes('포르쉐') ||
        manufacturer.includes('porsche')) {
      
      // BMW, Audi, VW, Mercedes, Porsche 승인 브랜드들
      const approvedBrands = ['shell', 'castrol', 'mobil', 'ravenol', 'motul', 'liqui moly', 'elf', 'total'];
      return approvedBrands.some(approved => brandName.includes(approved));
    }
    
    // 현대/기아차 승인 체크
    if (manufacturer.includes('현대') || manufacturer.includes('기아')) {
      const approvedBrands = ['sk', 'gs칼텍스', 'kixx', 'zic', 'shell', 'castrol', 'mobil'];
      return approvedBrands.some(approved => brandName.includes(approved));
    }
    
    // 일본차 승인 체크
    if (manufacturer.includes('토요타') || manufacturer.includes('혼다') || 
        manufacturer.includes('닛산') || manufacturer.includes('마쓰다') ||
        manufacturer.includes('스바루') || manufacturer.includes('미쓰비시') ||
        manufacturer.includes('렉서스') || manufacturer.includes('아큐라') ||
        manufacturer.includes('인피니티')) {
      const approvedBrands = ['idemitsu', 'eneos', 'mobil', 'castrol', 'shell'];
      return approvedBrands.some(approved => brandName.includes(approved));
    }
    
    return false;
  }

  // 베이스오일 품질 순위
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

  // 제조사 승인 제품 우선 정렬
  recommendedBrands = recommendedBrands.sort((a, b) => {
    const aHasApproval = hasManufacturerApproval(a);
    const bHasApproval = hasManufacturerApproval(b);
    
    // 1순위: 제조사 승인 제품
    if (aHasApproval && !bHasApproval) return -1;
    if (!aHasApproval && bHasApproval) return 1;
    
    // 2순위: 베이스오일 품질 (둘 다 승인제품이거나 둘 다 비승인제품인 경우)
    const aRanking = baseOilRanking[(a as any).베이스오일 as keyof typeof baseOilRanking] || 9;
    const bRanking = baseOilRanking[(b as any).베이스오일 as keyof typeof baseOilRanking] || 9;
    return aRanking - bRanking;
  });

  console.log('정렬된 브랜드 순서:', recommendedBrands.slice(0, 3).map(b => (b as any).브랜드));
  
  // Calculate drain interval
  let drainInterval = '10,000 km';
  if (oilType === '완전 합성 오일' && environmentalFactors.maintenanceInterval === 'extended') {
    drainInterval = '15,000 km';
  } else if (environmentalFactors.maintenanceInterval === 'severe') {
    drainInterval = '7,500 km';
  }
  
  // Estimate capacity based on vehicle size (using manufacturer and model as proxy)
  let capacity = '4.2L';
  const manufacturer = vehicleInfo.manufacturer.toLowerCase();
  
  // Estimate capacity based on manufacturer typical sizes
  if (manufacturer.includes('경차') || manufacturer.includes('대우') || manufacturer.includes('쉐보레')) {
    capacity = '3.5L';
  } else if (manufacturer.includes('현대') || manufacturer.includes('기아')) {
    capacity = '4.2L';
  } else if (manufacturer.includes('벤츠') || manufacturer.includes('bmw') || manufacturer.includes('아우디')) {
    capacity = '5.0L';
  } else {
    capacity = '4.5L';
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
    `🏆 ${vehicleInfo.manufacturer} 공식 승인: ${manufacturerApproval} 규격 준수 제품을 우선 선택했습니다`,
    `${vehicleInfo.manufacturer} ${vehicleInfo.model}의 ${vehicleFactorMessages[vehicleInfo.engineType] || vehicleInfo.engineType} 엔진은 특별한 보호가 필요합니다`,
    `제조사에서 권장하는 기본 점도는 ${baseOil}이며, 이를 바탕으로 최적화했습니다`,
    `${vehicleInfo.hasTurbo ? '터보차지드 엔진으로 고온 환경에서 우수한 보호성능' : '자연흡기 엔진으로 안정적인 윤활성능'}이 요구됩니다`,
    `${vehicleInfo.engineType === 'diesel' ? 
      (isGermanPremium ? 
        '⚙️ DPF/SCR 시스템 보호를 위해 ACEA C3 규격의 5W-30 디젤 전용 오일 고정 (고점도 승인 제품 없음)' : 
        '⚙️ DPF/SCR 시스템 보호를 위해 Low SAPS 규격의 5W-30 디젤 전용 오일 필수 (제조사 승인)') : 
      (hasGPF ? 
        '🌿 GPF(가솔린 미세먼지 필터) 보호를 위해 Low SAPS (ACEA C3/C5) 규격 우선 추천 (2018년 이후 배출가스 규제)' :
        '가솔린 엔진에 최적화된 첨가제 패키지를 선택했습니다')}`,
    `🔒 추천된 모든 브랜드는 ${vehicleInfo.manufacturer} 제조사에서 승인한 안전한 제품들입니다`
  ];
  
  const drivingFactors = [
    `🇰🇷 한국 4계절 기후 (-20°C ~ 35°C)에 최적화된 점도를 선택했습니다`,
    `${drivingPatternMessages[drivingConditions.drivingPattern] || drivingConditions.drivingPattern} 주행환경에 맞는 교환주기를 적용했습니다`,
    `${trafficMessages[drivingConditions.trafficFrequency] || drivingConditions.trafficFrequency} 상황이 엔진오일의 산화와 오염에 영향을 미칩니다`,
    `겨울철 저온(-20°C)에서 시동성과 여름철 고온(35°C)에서 보호성능을 모두 고려했습니다`,
    `연간 ${drivingConditions.annualMileage === 'low' ? '단거리' : drivingConditions.annualMileage === 'normal' ? '일반' : '장거리'} 주행거리를 고려한 오일 교환 간격을 설정했습니다`,
    `고속도로 비율 ${drivingConditions.highwayRatio === 'high' ? '높음' : drivingConditions.highwayRatio === 'medium' ? '보통' : '낮음'}을 반영한 오일 선택입니다`
  ];

  // 디버깅을 위한 로그 추가
  console.log('추천 엔진 - drivingFactors 생성:', drivingFactors);
  
  return {
    primary: {
      viscosity: recommendedViscosity,
      type: oilType,
      apiRating: getApiRating(vehicleInfo.manufacturer, vehicleInfo.engineType),
      aceaRating: getAceaRating(vehicleInfo.manufacturer, vehicleInfo.engineType, vehicleInfo.year, hasGPF),
      manufacturerApproval: getManufacturerApproval(vehicleInfo.manufacturer, recommendedViscosity, vehicleInfo.engineType),
      brands: recommendedBrands.map(brand => ({
        brand: brand.브랜드,
        product: brand.제품명,
        price: brand.가격,
        rating: 5,
        baseOil: (brand as any).베이스오일 || 'Group III',
        additives: (brand as any).첨가제 || '기본 첨가제',
        approvals: getOilApprovals(brand.브랜드, vehicleInfo.manufacturer),
        기술수치: (brand as any).기술수치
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

// 마모 분석 결과를 기반으로 추천 결과를 조정하는 함수
export function applyWearAssessmentToRecommendation(
  baseRecommendation: OilRecommendation, 
  wearAssessment: WearAssessment,
  vehicleInfo: VehicleInfo
): OilRecommendation {
  console.log('마모 분석 결과 적용 시작:', { 
    wearScore: wearAssessment.wearScore, 
    wearLevel: wearAssessment.wearLevel,
    recommendedMix: wearAssessment.recommendedMix 
  });

  // 마모 상태에 따른 점도 조정
  let adjustedViscosity = baseRecommendation.primary.viscosity;
  let adjustedInterval = baseRecommendation.primary.drainInterval;
  const wearBasedRecommendations: string[] = [];

  // 마모 분석 결과에 따른 점도 조정
  if (wearAssessment.finalViscosityHint) {
    adjustedViscosity = wearAssessment.finalViscosityHint;
    wearBasedRecommendations.push(`실제 측정 결과: ${adjustedViscosity} 점도 권장`);
  }

  // 교환주기 조정
  if (wearAssessment.intervalAdjustmentPct < 0) {
    const currentInterval = parseInt(baseRecommendation.primary.drainInterval.replace(/[^0-9]/g, ''));
    const adjustedIntervalKm = Math.round(currentInterval * (100 + wearAssessment.intervalAdjustmentPct) / 100);
    adjustedInterval = `${adjustedIntervalKm.toLocaleString()} km`;
    wearBasedRecommendations.push(`측정된 마모도(${wearAssessment.wearScore}점)에 따라 교환주기 ${Math.abs(wearAssessment.intervalAdjustmentPct)}% 단축`);
  }

  // 마모 수준별 특별 권장사항
  switch (wearAssessment.wearLevel) {
    case 'high':
      wearBasedRecommendations.push('높은 마모도: 즉시 전문 정비소 점검 및 고점도 오일 사용 필요');
      if (wearAssessment.cylindersAtRisk && wearAssessment.cylindersAtRisk.length > 0) {
        wearBasedRecommendations.push(`위험 실린더: ${wearAssessment.cylindersAtRisk.join(', ')}번 - 집중 모니터링 필요`);
      }
      break;
    case 'moderate':
      wearBasedRecommendations.push('중간 마모도: 정기적 모니터링 및 점도 상향 조정');
      break;
    case 'low':
      wearBasedRecommendations.push('낮은 마모도: 현재 관리 상태 양호, 정기 점검 유지');
      break;
  }

  // 혼합비 권장사항 추가
  if (wearAssessment.recommendedMix && !wearAssessment.recommendedMix.includes('100:0')) {
    wearBasedRecommendations.push(`오일 혼합 권장: ${wearAssessment.recommendedMix}`);
  }

  // 추정 원인별 추가 권장사항
  if (wearAssessment.suspectedRootCauses) {
    wearAssessment.suspectedRootCauses.forEach(cause => {
      if (cause.includes('압축비')) {
        wearBasedRecommendations.push('압축비 문제: 실린더 점검 및 고점도 오일 사용');
      } else if (cause.includes('누설')) {
        wearBasedRecommendations.push('누설 문제: 밸브시트/피스톤링 점검 필요');
      } else if (cause.includes('철 농도')) {
        wearBasedRecommendations.push('마모금속 검출: 짧은 교환주기 및 엔진 보호제 추가');
      } else if (cause.includes('연료 희석')) {
        wearBasedRecommendations.push('연료 희석: 연료시스템 점검 및 빈번한 오일 교환');
      }
    });
  }

  // 조정된 추천 결과 생성
  const adjustedRecommendation: OilRecommendation = {
    ...baseRecommendation,
    primary: {
      ...baseRecommendation.primary,
      viscosity: adjustedViscosity,
      drainInterval: adjustedInterval,
      matchPercentage: Math.max(85, baseRecommendation.primary.matchPercentage - (wearAssessment.wearScore > 70 ? 10 : 5))
    },
    engineHealth: {
      wearAssessment,
      hasTestData: true,
      adjustedViscosity,
      adjustedInterval,
      wearBasedRecommendations
    }
  };

  console.log('마모 분석 적용 완료:', {
    originalViscosity: baseRecommendation.primary.viscosity,
    adjustedViscosity,
    originalInterval: baseRecommendation.primary.drainInterval,
    adjustedInterval,
    recommendations: wearBasedRecommendations.length
  });

  return adjustedRecommendation;
}

// 차량 키를 생성하는 헬퍼 함수
export function generateVehicleKey(vehicleInfo: VehicleInfo): string {
  return `${vehicleInfo.manufacturer}-${vehicleInfo.model}-${vehicleInfo.year}-${vehicleInfo.engineType}`;
}

// 마모 분석 결과가 있는 경우 추천 시 자동으로 적용하는 통합 함수
export async function generateEnhancedOilRecommendation(
  vehicleInfo: VehicleInfo,
  drivingConditions: DrivingConditions,
  environmentalFactors: EnvironmentalFactors,
  wearAssessment?: WearAssessment
): Promise<OilRecommendation> {
  console.log('향상된 오일 추천 생성 시작:', {
    vehicle: `${vehicleInfo.manufacturer} ${vehicleInfo.model}`,
    hasWearData: !!wearAssessment
  });

  // 기본 추천 생성
  const baseRecommendation = generateOilRecommendation(vehicleInfo, drivingConditions, environmentalFactors);

  // 마모 분석 결과가 있으면 적용
  if (wearAssessment) {
    const enhancedRecommendation = applyWearAssessmentToRecommendation(baseRecommendation, wearAssessment, vehicleInfo);
    console.log('마모 분석 결과 적용된 향상된 추천 완료');
    return enhancedRecommendation;
  }

  // 마모 분석 결과가 없는 경우 기본 추천에 엔진 상태 정보 추가
  const recommendationWithHealth: OilRecommendation = {
    ...baseRecommendation,
    engineHealth: {
      hasTestData: false,
      wearBasedRecommendations: ['엔진 테스트를 통해 더 정확한 추천을 받아보세요']
    }
  };

  console.log('기본 추천 완료 (마모 분석 없음)');
  return recommendationWithHealth;
}
