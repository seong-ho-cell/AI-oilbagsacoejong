export const oilCharacteristics = {
  '0W-20': { 
    특징: '초저점도, 연비최적화', 
    적합조건: '신차, 온화한 기후, 경제운전', 
    부적합조건: '고온다습, 심한 주행',
    가격대: '고가',
    추천브랜드: [
      { 브랜드: 'Mobil 1', 제품명: 'Advanced Fuel Economy 0W-20', 특징: '연비최적화' },
      { 브랜드: 'Castrol', 제품명: 'GTX Magnatec 0W-20', 특징: '엔진보호' },
      { 브랜드: 'SK ZIC', 제품명: 'X9 0W-20', 특징: '국산차 최적화' },
      { 브랜드: 'Shell', 제품명: 'Helix Ultra 0W-20', 특징: '프리미엄 합성유' }
    ]
  },
  '5W-20': { 
    특징: '저점도, 연비우수', 
    적합조건: '도심주행, 연비중시, 최신엔진', 
    부적합조건: '고온환경, 터보엔진',
    가격대: '중고가',
    추천브랜드: [
      { 브랜드: 'Castrol', 제품명: 'GTX Magnatec 5W-20', 특징: '시동시 보호' },
      { 브랜드: 'Valvoline', 제품명: 'Advanced Full Synthetic 5W-20', 특징: '내구성' },
      { 브랜드: 'SK ZIC', 제품명: 'X7 5W-20', 특징: '경제형 합성유' },
      { 브랜드: 'S-Oil', 제품명: 'Seven Blue 5W-20', 특징: '국산 브랜드' }
    ]
  },
  '5W-30': { 
    특징: '균형잡힌 성능', 
    적합조건: '대부분의 주행조건', 
    부적합조건: '극한환경',
    가격대: '중간',
    추천브랜드: [
      { 브랜드: 'Shell', 제품명: 'Helix Ultra 5W-30', 특징: '범용 고성능' },
      { 브랜드: 'Mobil 1', 제품명: 'ESP Formula 5W-30', 특징: '유럽차 전용' },
      { 브랜드: 'Castrol', 제품명: 'Edge 5W-30', 특징: '고성능 합성유' },
      { 브랜드: 'Total', 제품명: 'Quartz 9000 5W-30', 특징: '프랑스 프리미엄' },
      { 브랜드: 'SK ZIC', 제품명: 'X9 5W-30', 특징: '현대기아 순정' },
      { 브랜드: 'GS칼텍스', 제품명: 'Kixx PAO 5W-30', 특징: '국산 고급유' }
    ]
  },
  '5W-40': { 
    특징: '고온안정성 우수', 
    적합조건: '고성능엔진, 고온환경, 심한주행', 
    부적합조건: '추운지역, 연비중시',
    가격대: '고가',
    추천브랜드: [
      { 브랜드: 'Mobil 1', 제품명: 'FS 5W-40', 특징: '고온보호' },
      { 브랜드: 'Castrol', 제품명: 'Edge 5W-40', 특징: '극한보호' },
      { 브랜드: 'Shell', 제품명: 'Helix Ultra 5W-40', 특징: '고성능' },
      { 브랜드: 'Total', 제품명: 'Quartz 9000 5W-40', 특징: '유럽규격' }
    ]
  },
  '10W-30': { 
    특징: '경제적, 범용성', 
    적합조건: '온화한 기후, 일반주행', 
    부적합조건: '추위, 고성능엔진',
    가격대: '저가',
    추천브랜드: [
      { 브랜드: 'Castrol', 제품명: 'GTX 10W-30', 특징: '경제형' },
      { 브랜드: 'Valvoline', 제품명: 'MaxLife 10W-30', 특징: '고주행차량용' },
      { 브랜드: 'SK ZIC', 제품명: 'A+ 10W-30', 특징: '일반형' },
      { 브랜드: 'S-Oil', 제품명: 'Seven 10W-30', 특징: '기본형' }
    ]
  },
};

export const getOilCharacteristics = (viscosity: string) => {
  return oilCharacteristics[viscosity as keyof typeof oilCharacteristics] || null;
};

export const getAllViscosities = () => Object.keys(oilCharacteristics);
