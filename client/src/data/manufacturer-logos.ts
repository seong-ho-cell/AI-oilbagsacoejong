import { 
  SiToyota, 
  SiBmw, 
  SiMercedes, 
  SiAudi, 
  SiVolkswagen, 
  SiTesla, 
  SiFord, 
  SiChevrolet, 
  SiHyundai,
  SiKia,
  SiVolvo,
  SiPorsche,
  SiHonda,
  SiNissan,
  SiMazda,
  SiSubaru,
  SiMitsubishi,
  SiInfiniti,
  SiJaguar,
  SiLandrover,
  SiCadillac,
  SiRenault,
  SiPeugeot,
  SiCitroen,
  SiAlfaromeo,
  SiFiat,
  SiAcura,
  SiScania,
  SiMan,
  SiMini
} from 'react-icons/si';
import { Car, Truck } from 'lucide-react';

// 제조사별 로고 아이콘 매핑
export const manufacturerLogos: Record<string, any> = {
  // 한국 브랜드
  '현대': SiHyundai,
  '기아': SiKia,
  '쌍용': Car, // SiSsangyong이 없으므로 기본 아이콘
  '제네시스': Car, // SiGenesis가 없으므로 기본 아이콘
  
  // 독일 프리미엄
  'BMW': SiBmw,
  '벤츠': SiMercedes,
  '아우디': SiAudi,
  '폭스바겐': SiVolkswagen,
  '포르쉐': SiPorsche,
  
  // 일본 브랜드
  '토요타': SiToyota,
  '혼다': SiHonda,
  '닛산': SiNissan,
  '마쓰다': SiMazda,
  '스바루': SiSubaru,
  '미쓰비시': SiMitsubishi,
  '렉서스': Car, // SiLexus가 없으므로 기본 아이콘
  '인피니티': SiInfiniti,
  '아큐라': SiAcura,
  
  // 미국 브랜드
  '포드': SiFord,
  '쉐보레': SiChevrolet,
  '캐딜락': SiCadillac,
  '링컨': Car, // SiLincoln이 없으므로 기본 아이콘
  '테슬라': SiTesla,
  
  // 유럽 브랜드
  '볼보': SiVolvo,
  '재규어': SiJaguar,
  '랜드로버': SiLandrover,
  '르노': SiRenault,
  '푸조': SiPeugeot,
  '시트로엥': SiCitroen,
  '알파로메오': SiAlfaromeo,
  '피아트': SiFiat,
  '미니': SiMini,
  
  // 상용차 브랜드
  '스카니아': SiScania,
  '맨트럭': SiMan,
  '이스즈': Truck, // SiIsuzu가 없으므로 트럭 아이콘
};

// 로고 아이콘을 가져오는 헬퍼 함수
export const getManufacturerLogo = (manufacturer: string) => {
  return manufacturerLogos[manufacturer] || Car;
};