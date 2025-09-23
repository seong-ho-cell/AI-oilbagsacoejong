
import { 
  SiShell
} from 'react-icons/si';
import { 
  Droplets, 
  Fuel, 
  Car, 
  Wrench, 
  CircleDot,
  Circle,
  Hexagon,
  Triangle,
  Square,
  Diamond
} from 'lucide-react';

// 오일 브랜드별 로고 아이콘 매핑
export const brandLogos: Record<string, any> = {
  // 글로벌 석유/에너지 회사 브랜드
  'Shell': SiShell,
  'Shell Helix': SiShell,
  'Shell Rotella': SiShell,
  'Total': Fuel, // Total - 연료 아이콘
  'TotalEnergies': Fuel,
  'Total Quartz': Fuel,
  'Chevron': Triangle, // Chevron - 삼각형 아이콘
  'Chevron Delo': Triangle,
  'Mobil': Droplets, // Mobil - 방울 아이콘
  'Mobil 1': Droplets,
  'ExxonMobil': Droplets,
  'BP': CircleDot, // BP - 점이 있는 원
  'Castrol': CircleDot, // Castrol은 BP 소유
  'Petronas': Hexagon, // Petronas - 육각형 아이콘
  
  // 한국 오일 브랜드
  'SK ZIC': Hexagon, // SK 브랜드 - 육각형 아이콘
  'GS칼텍스': Triangle, // GS칼텍스 - 삼각형 아이콘
  'S-Oil': Circle, // S-Oil - 원형 아이콘
  'Hyundai XTeer': Square, // 현대 - 사각형 아이콘
  
  // 독일/유럽 전문 오일 브랜드
  'Liqui Moly': Wrench, // 독일 전문 브랜드 - 렌치 아이콘
  'Motul': Fuel, // 프랑스 모터스포츠 브랜드 - 연료 아이콘
  'Fuchs': Droplets, // 독일 윤활유 전문 - 방울 아이콘
  'Ravenol': CircleDot, // 독일 브랜드 - 점이 있는 원
  
  // 일본 오일 브랜드
  'Idemitsu': Diamond, // 일본 - 다이아몬드 아이콘
  'Eneos': Circle, // 일본 - 원형 아이콘
  
  // 미국 오일 브랜드
  'Valvoline': Droplets, // 미국 오일 브랜드 - 방울 아이콘
  'Pennzoil': Fuel, // 미국 브랜드 - 연료 아이콘
  'Lucas Oil': Wrench, // 미국 첨가제/오일 브랜드 - 렌치 아이콘
  'Red Line': Triangle, // 미국 고성능 오일 - 삼각형 아이콘
  
  // 프랑스 브랜드
  'Elf': Hexagon, // 프랑스 - 육각형 아이콘
  
  // 스페인 브랜드
  'Repsol': Circle, // 스페인 - 원형 아이콘
  
  // 자동차 제조사 오일 (레거시)
  'BMW': Car,
  'Mercedes-Benz': Car,
  'Audi': Car,
  'Porsche': Car,
};

export const getBrandLogo = (brandName: string) => {
  return brandLogos[brandName] || Droplets; // 기본값은 방울 아이콘
};
