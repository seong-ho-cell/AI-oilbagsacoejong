import React, { useState, useEffect } from 'react';
import { Car, Fuel, MapPin, Clock, Thermometer, Settings, Star, Download, RotateCcw, CheckCircle, AlertCircle } from 'lucide-react';

const VehicleOilRecommendationSystem = () => {
  const [currentStep, setCurrentStep] = useState(1); // 1: 차량정보, 2: 주행조건, 3: 환경요인, 4: 결과
  const [recommendationResult, setRecommendationResult] = useState(null);
  const [vehicleInfo, setVehicleInfo] = useState({
    manufacturer: '',
    model: '',
    year: '',
    engineType: '',
    displacement: '',
    hasTurbo: false,
    currentOil: ''
  });
  
  const [drivingConditions, setDrivingConditions] = useState({
    annualMileage: '',
    drivingPattern: '',
    trafficFrequency: '',
    aggressiveDrivingFrequency: '',
    highwayRatio: '',
    shortTripFrequency: ''
  });
  
  const [environmentalFactors, setEnvironmentalFactors] = useState({
    region: '',
    seasonalCharacteristics: '',
    parkingEnvironment: '',
    maintenanceInterval: '',
    oilPreference: '',
    budgetLevel: ''
  });

  // 차량 데이터베이스 (전 세계 주요 제조사)
  const vehicleDatabase = {
    현대: {
      아반떼: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '경제성 중심' },
      쏘나타: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '중형세단' },
      그랜저: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '대형세단' },
      아이오닉: { 기본오일: '0W-20', 엔진타입: '하이브리드/전기', 특징: '친환경' },
      투싼: { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '소형SUV' },
      싼타페: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      팰리세이드: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형SUV' },
      벨로스터: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠카' },
      코나: { 기본오일: '5W-30', 엔진타입: '가솔린/전기', 특징: '소형SUV' },
      베뉴: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '소형SUV' },
      넥쏘: { 기본오일: '없음', 엔진타입: '수소', 특징: '수소연료전지' }
    },
    기아: {
      K3: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '소형세단' },
      K5: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '중형세단' },
      K8: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '대형세단' },
      K9: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '플래그십세단' },
      니로: { 기본오일: '0W-20', 엔진타입: '하이브리드/전기', 특징: '친환경SUV' },
      스포티지: { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      쏘렌토: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형SUV' },
      모하비: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형SUV' },
      스팅어: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠세단' },
      셀토스: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '소형SUV' },
      EV6: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기차' }
    },
    제네시스: {
      G70: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '럭셔리스포츠' },
      G80: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '럭셔리세단' },
      G90: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '플래그십' },
      GV70: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '럭셔리SUV' },
      GV80: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형럭셔리SUV' },
      GV60: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      'G80전동화': { 기본오일: '없음', 엔진타입: '전기', 특징: '전기세단' }
    },
    쌍용: {
      티볼리: { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '소형SUV' },
      코란도: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      렉스턴: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형SUV' },
      렉스턴스포츠: { 기본오일: '5W-40', 엔진타입: '디젤', 특징: '픽업트럭' },
      토레스: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형SUV' },
      토레스EVX: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' }
    },
    르노삼성: {
      SM3: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형세단' },
      SM6: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '준대형세단' },
      QM6: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      XM3: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '소형SUV' }
    },
    BMW: {
      '1시리즈': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄컴팩트' },
      '2시리즈': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄스포츠' },
      '3시리즈': { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '프리미엄세단' },
      '4시리즈': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄쿠페' },
      '5시리즈': { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '이그제큐티브' },
      '6시리즈': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '그랜드투어러' },
      '7시리즈': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '플래그십' },
      '8시리즈': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '럭셔리스포츠' },
      X1: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트SUV' },
      X2: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠SUV' },
      X3: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      X4: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '스포츠쿠페SUV' },
      X5: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형SUV' },
      X6: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '대형쿠페SUV' },
      X7: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '플래그십SUV' },
      i3: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기차' },
      i4: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기세단' },
      iX: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      iX3: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      Z4: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '로드스터' }
    },
    벤츠: {
      'A클래스': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄컴팩트' },
      'B클래스': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄MPV' },
      'C클래스': { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '프리미엄세단' },
      'CLA': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄쿠페' },
      'CLS': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '4도어쿠페' },
      'E클래스': { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '이그제큐티브' },
      'S클래스': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '플래그십' },
      GLA: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트SUV' },
      GLB: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트7인승' },
      GLC: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      GLE: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형SUV' },
      GLS: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '플래그십SUV' },
      'G클래스': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '오프로드SUV' },
      EQA: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      EQC: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      EQS: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기세단' },
      EQE: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기세단' },
      'SL클래스': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '로드스터' },
      'AMG GT': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '스포츠카' }
    },
    아우디: {
      A1: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄컴팩트' },
      A3: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄세단' },
      A4: { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '이그제큐티브' },
      A5: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄쿠페' },
      A6: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '비즈니스세단' },
      A7: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '스포트백' },
      A8: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '플래그십' },
      Q2: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트SUV' },
      Q3: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄SUV' },
      Q5: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      Q7: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형SUV' },
      Q8: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '플래그십SUV' },
      'e-tron': { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      'e-tronGT': { 기본오일: '없음', 엔진타입: '전기', 특징: '전기스포츠' },
      TT: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '스포츠카' },
      R8: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '슈퍼카' }
    },
    폭스바겐: {
      폴로: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트해치' },
      골프: { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '해치백' },
      제타: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트세단' },
      파사트: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형세단' },
      아테온: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '플래그십세단' },
      티구안: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      투아렉: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형SUV' },
      ID3: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기해치백' },
      ID4: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      ID5: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기왜건' },
      'up!': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '시티카' }
    },
    포르쉐: {
      '718': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '스포츠카' },
      '911': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '스포츠카' },
      파나메라: { 기본오일: '5W-40', 엔진타입: '가솔린/하이브리드', 특징: '럭셔리스포츠세단' },
      마칸: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '컴팩트럭셔리SUV' },
      카이엔: { 기본오일: '5W-40', 엔진타입: '가솔린/하이브리드', 특징: '중형럭셔리SUV' },
      타이칸: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기스포츠세단' }
    },
    미니: {
      쿠퍼: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄소형차' },
      컨트리맨: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄소형SUV' },
      클럽맨: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄왜건' },
      페이스맨: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '3도어쿠페크로스오버' },
      쿠퍼SE: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기차' }
    },
    토요타: {
      야리스: { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '컴팩트' },
      카롤라: { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '중형세단' },
      캠리: { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '대형세단' },
      아발론: { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '프리미엄세단' },
      프리우스: { 기본오일: '0W-20', 엔진타입: '하이브리드', 특징: '하이브리드' },
      'C-HR': { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '컴팩트SUV' },
      RAV4: { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '중형SUV' },
      하이랜더: { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '대형SUV' },
      시에나: { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: 'MPV' },
      수프라: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠카' },
      타코마: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '픽업트럭' },
      툰드라: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '풀사이즈픽업' },
      86: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠카' },
      미라이: { 기본오일: '없음', 엔진타입: '수소', 특징: '수소연료전지' }
    },
    혼다: {
      시빅: { 기본오일: '0W-20', 엔진타입: '가솔린', 특징: '컴팩트세단' },
      어코드: { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '중형세단' },
      인사이트: { 기본오일: '0W-20', 엔진타입: '하이브리드', 특징: '하이브리드세단' },
      'HR-V': { 기본오일: '0W-20', 엔진타입: '가솔린', 특징: '서브컴팩트SUV' },
      'CR-V': { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '컴팩트SUV' },
      파일럿: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형SUV' },
      패스포트: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형SUV' },
      오디세이: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: 'MPV' },
      NSX: { 기본오일: '5W-40', 엔진타입: '하이브리드', 특징: '슈퍼카' },
      리지라인: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '픽업트럭' },
      'CR-Z': { 기본오일: '0W-20', 엔진타입: '하이브리드', 특징: '스포츠하이브리드' }
    },
    닛산: {
      베르사: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트세단' },
      센트라: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형세단' },
      알티마: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형세단' },
      맥시마: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '프리미엄세단' },
      킥스: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '서브컴팩트SUV' },
      로그: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트SUV' },
      무라노: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형SUV' },
      패스파인더: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '대형SUV' },
      아마다: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '풀사이즈SUV' },
      'GT-R': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '슈퍼카' },
      Z: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠카' },
      리프: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기차' },
      아리야: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      타이탄: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '풀사이즈픽업' }
    },
    마쓰다: {
      마쓰다2: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '서브컴팩트' },
      마쓰다3: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트' },
      마쓰다6: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형세단' },
      'MX-5미아타': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '로드스터' },
      'CX-3': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '서브컴팩트SUV' },
      'CX-5': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트SUV' },
      'CX-9': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형SUV' },
      'CX-30': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '크로스오버' },
      'CX-50': { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '컴팩트SUV' },
      'MX-30': { 기본오일: '없음', 엔진타입: '전기', 특징: '전기크로스오버' }
    },
    스바루: {
      임프레자: { 기본오일: '0W-20', 엔진타입: '가솔린', 특징: '컴팩트' },
      레거시: { 기본오일: '0W-20', 엔진타입: '가솔린', 특징: '중형세단' },
      아웃백: { 기본오일: '0W-20', 엔진타입: '가솔린', 특징: '크로스오버왜건' },
      크로스트렉: { 기본오일: '0W-20', 엔진타입: '가솔린/하이브리드', 특징: '컴팩트SUV' },
      포레스터: { 기본오일: '0W-20', 엔진타입: '가솔린', 특징: '컴팩트SUV' },
      어센트: { 기본오일: '0W-20', 엔진타입: '가솔린', 특징: '중형SUV' },
      WRX: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠세단' },
      BRZ: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠카' },
      솔테라: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' }
    },
    포드: {
      피에스타: { 기본오일: '5W-20', 엔진타입: '가솔린', 특징: '서브컴팩트' },
      포커스: { 기본오일: '5W-20', 엔진타입: '가솔린', 특징: '컴팩트해치' },
      퓨전: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '중형세단' },
      머스탱: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠카' },
      에코스포츠: { 기본오일: '5W-20', 엔진타입: '가솔린', 특징: '서브컴팩트SUV' },
      이스케이프: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '컴팩트SUV' },
      엣지: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형SUV' },
      익스플로러: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '대형SUV' },
      익스페디션: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '풀사이즈SUV' },
      'F-150': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '픽업트럭' },
      머스탱마하E: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      'F-150라이트닝': { 기본오일: '없음', 엔진타입: '전기', 특징: '전기픽업' },
      레인저: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형픽업' }
    },
    쉐보레: {
      스파크: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '마이크로카' },
      소닉: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '서브컴팩트' },
      크루즈: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트세단' },
      말리부: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형세단' },
      임팔라: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '풀사이즈세단' },
      카마로: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '스포츠카' },
      코르벳: { 기본오일: '5W-50', 엔진타입: '가솔린', 특징: '슈퍼카' },
      트랙스: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '서브컴팩트SUV' },
      이쿼녹스: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트SUV' },
      블레이저: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '중형SUV' },
      트래버스: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '대형SUV' },
      타호: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '풀사이즈SUV' },
      서버번: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '풀사이즈SUV' },
      실버라도: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '픽업트럭' },
      볼트EV: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기해치백' },
      볼트EUV: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기크로스오버' }
    },
    테슬라: {
      'Model S': { 기본오일: '없음', 엔진타입: '전기', 특징: '럭셔리전기세단' },
      'Model 3': { 기본오일: '없음', 엔진타입: '전기', 특징: '전기세단' },
      'Model X': { 기본오일: '없음', 엔진타입: '전기', 특징: '럭셔리전기SUV' },
      'Model Y': { 기본오일: '없음', 엔진타입: '전기', 특징: '컴팩트전기SUV' },
      사이버트럭: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기픽업' },
      로드스터: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기스포츠카' }
    },
    볼보: {
      S60: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '중형세단' },
      S90: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '대형세단' },
      V60: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '중형왜건' },
      V90: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '대형왜건' },
      XC40: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '컴팩트SUV' },
      XC60: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '중형SUV' },
      XC90: { 기본오일: '5W-30', 엔진타입: '가솔린/하이브리드', 특징: '대형SUV' },
      C40: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기쿠페SUV' },
      EX30: { 기본오일: '없음', 엔진타입: '전기', 특징: '컴팩트전기SUV' }
    },
    르노: {
      클리오: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '서브컴팩트' },
      메간: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '컴팩트' },
      탈리스만: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형세단' },
      캡처: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '서브컴팩트SUV' },
      카자르: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '컴팩트SUV' },
      콜레오스: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      에스파스: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: 'MPV' },
      조에: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기차' }
    },
    푸조: {
      '108': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '마이크로카' },
      '208': { 기본오일: '5W-30', 엔진타입: '가솔린/전기', 특징: '서브컴팩트' },
      '308': { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '컴팩트' },
      '508': { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형세단' },
      '2008': { 기본오일: '5W-30', 엔진타입: '가솔린/전기', 특징: '서브컴팩트SUV' },
      '3008': { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '컴팩트SUV' },
      '5008': { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      파트너: { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: 'MPV' }
    },
    재규어: {
      XE: { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '컴팩트세단' },
      XF: { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '중형세단' },
      XJ: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '풀사이즈세단' },
      'F-TYPE': { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '스포츠카' },
      'E-PACE': { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '컴팩트SUV' },
      'F-PACE': { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      'I-PACE': { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' }
    },
    랜드로버: {
      디펜더: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '오프로드SUV' },
      디스커버리: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '대형SUV' },
      '디스커버리스포츠': { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '중형SUV' },
      '레인지로버': { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '럭셔리SUV' },
      '레인지로버스포츠': { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: '럭셔리스포츠SUV' },
      '레인지로버이보크': { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '컴팩트럭셔리SUV' },
      '레인지로버벨라': { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '컴팩트럭셔리SUV' }
    },
    페라리: {
      '296GTB': { 기본오일: '5W-40', 엔진타입: '하이브리드', 특징: '슈퍼카' },
      F8: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '슈퍼카' },
      SF90: { 기본오일: '5W-40', 엔진타입: '하이브리드', 특징: '슈퍼카' },
      로마: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '그랜드투어러' },
      포르토피노: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '컨버터블' }
    },
    람보르기니: {
      우라칸: { 기본오일: '5W-50', 엔진타입: '가솔린', 특징: '슈퍼카' },
      아벤타도르: { 기본오일: '5W-50', 엔진타입: '가솔린', 특징: '슈퍼카' },
      우루스: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '슈퍼SUV' }
    },
    아스톤마틴: {
      DB11: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '그랜드투어러' },
      뱅티지: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '스포츠카' },
      DBS: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '슈퍼카' },
      DBX: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '럭셔리SUV' }
    },
    롤스로이스: {
      고스트: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '울트라럭셔리' },
      팬텀: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '울트라럭셔리' },
      컬리넌: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '울트라럭셔리SUV' },
      레이스: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '울트라럭셔리쿠페' },
      던: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '울트라럭셔리컨버터블' },
      스펙터: { 기본오일: '없음', 엔진타입: '전기', 특징: '울트라럭셔리전기쿠페' }
    },
    벤틀리: {
      컨티넨탈GT: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '럭셔리그랜드투어러' },
      플라잉스퍼: { 기본오일: '5W-40', 엔진타입: '가솔린/하이브리드', 특징: '럭셔리세단' },
      벤타이가: { 기본오일: '5W-40', 엔진타입: '가솔린/하이브리드', 특징: '럭셔리SUV' },
      뮬산: { 기본오일: '5W-40', 엔진타입: '가솔린', 특징: '럭셔리세단' }
    },
    맥라렌: {
      '570S': { 기본오일: '5W-50', 엔진타입: '가솔린', 특징: '슈퍼카' },
      '720S': { 기본오일: '5W-50', 엔진타입: '가솔린', 특징: '슈퍼카' },
      '765LT': { 기본오일: '5W-50', 엔진타입: '가솔린', 특징: '하이퍼카' },
      아르투라: { 기본오일: '5W-40', 엔진타입: '하이브리드', 특징: '하이브리드슈퍼카' }
    },
    BYD: {
      한: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기세단' },
      당: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      송: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' },
      원: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기해치백' },
      씰: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기세단' }
    },
    지리: {
      '이엠가오': { 기본오일: '없음', 엔진타입: '전기', 특징: '전기세단' },
      '지오메트리': { 기본오일: '없음', 엔진타입: '전기', 특징: '전기세단' },
      '볼보오': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '세단' },
      '로스타': { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: 'SUV' }
    },
    타타: {
      나노: { 기본오일: '5W-30', 엔진타입: '가솔린', 특징: '마이크로카' },
      인디고: { 기본오일: '5W-30', 엔진타입: '가솔린/디젤', 특징: '컴팩트세단' },
      해리어: { 기본오일: '5W-40', 엔진타입: '가솔린/디젤', 특징: 'SUV' },
      사파리: { 기본오일: '5W-40', 엔진타입: '디젤', 특징: '대형SUV' },
      넥손EV: { 기본오일: '없음', 엔진타입: '전기', 특징: '전기SUV' }
    }
  };

  // 오일 등급별 특성 및 추천 브랜드
  const oilCharacteristics = {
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
    '5W-40': { 
      특징: '고온안정성 우수', 
      적합조건: '고성능엔진, 고온환경, SUV', 
      부적합조건: '연비중시',
      가격대: '중고가',
      추천브랜드: [
        { 브랜드: 'Mobil 1', 제품명: 'FS 5W-40', 특징: 'BMW 롱라이프' },
        { 브랜드: 'Shell', 제품명: 'Helix Ultra 5W-40', 특징: '페라리 승인' },
        { 브랜드: 'Castrol', 제품명: 'Edge 5W-40', 특징: '고성능 터보' },
        { 브랜드: 'Liqui Moly', 제품명: 'Top Tec 4200 5W-40', 특징: '독일 프리미엄' },
        { 브랜드: 'Motul', 제품명: '8100 X-cess 5W-40', 특징: '레이싱 기술' },
        { 브랜드: 'Total', 제품명: 'Quartz 9000 5W-40', 특징: '유럽차 전용' }
      ]
    },
    '10W-40': { 
      특징: '내구성 우수', 
      적합조건: '오래된 차량, 고온지역', 
      부적합조건: '저온지역',
      가격대: '중간',
      추천브랜드: [
        { 브랜드: 'Castrol', 제품명: 'GTX 10W-40', 특징: '범용형' },
        { 브랜드: 'Shell', 제품명: 'Helix HX7 10W-40', 특징: '반합성유' },
        { 브랜드: 'Valvoline', 제품명: 'MaxLife 10W-40', 특징: '15만km 이상' },
        { 브랜드: 'SK ZIC', 제품명: 'X5 10W-40', 특징: '고주행 차량' }
      ]
    },
    '15W-40': { 
      특징: '고온내구성', 
      적합조건: '디젤엔진, 상업차량', 
      부적합조건: '승용차',
      가격대: '저가',
      추천브랜드: [
        { 브랜드: 'Shell', 제품명: 'Rimula R4 X 15W-40', 특징: '디젤 전용' },
        { 브랜드: 'Mobil', 제품명: 'Delvac MX 15W-40', 특징: '상용차 전용' },
        { 브랜드: 'Castrol', 제품명: 'Tection 15W-40', 특징: '트럭 버스용' },
        { 브랜드: 'Total', 제품명: 'Rubia TIR 8900 15W-40', 특징: '장거리 운송' }
      ]
    },
    '20W-50': { 
      특징: '고점도, 내마모성', 
      적합조건: '고연식차량, 극고온', 
      부적합조건: '신차, 저온',
      가격대: '저가',
      추천브랜드: [
        { 브랜드: 'Valvoline', 제품명: 'MaxLife 20W-50', 특징: '고주행 전용' },
        { 브랜드: 'Castrol', 제품명: 'GTX 20W-50', 특징: '클래식카용' },
        { 브랜드: 'Shell', 제품명: 'Helix HX3 20W-50', 특징: '광물유' },
        { 브랜드: 'SK ZIC', 제품명: 'A 20W-50', 특징: '경제형' }
      ]
    }
  };

  // 제조사별 공식 파트너 오일 브랜드
  const manufacturerOilPartners = {
    현대: ['SK ZIC', 'Shell', 'S-Oil'],
    기아: ['SK ZIC', 'Shell', 'S-Oil'],
    제네시스: ['Shell', 'Mobil 1', 'SK ZIC'],
    쌍용: ['Shell', 'SK ZIC'],
    르노삼성: ['Total', 'Castrol'],
    BMW: ['Shell', 'Castrol', 'Liqui Moly'],
    벤츠: ['Mobil 1', 'Shell', 'Liqui Moly'],
    아우디: ['Castrol', 'Shell', 'Liqui Moly'],
    폭스바겐: ['Castrol', 'Shell', 'Liqui Moly'],
    포르쉐: ['Mobil 1', 'Shell', 'Castrol'],
    미니: ['Castrol', 'Shell'],
    토요타: ['Mobil 1', 'Castrol', 'Shell'],
    혼다: ['Mobil 1', 'Castrol'],
    닛산: ['Mobil 1', 'Castrol'],
    마쓰다: ['Castrol', 'Mobil 1'],
    스바루: ['Mobil 1', 'Castrol'],
    포드: ['Mobil 1', 'Castrol'],
    쉐보레: ['Mobil 1', 'Valvoline'],
    테슬라: ['없음'], // 전기차
    볼보: ['Castrol', 'Shell'],
    르노: ['Total', 'Mobil 1'],
    푸조: ['Total', 'Mobil 1'],
    재규어: ['Castrol', 'Shell'],
    랜드로버: ['Castrol', 'Shell'],
    페라리: ['Shell', 'Mobil 1'],
    람보르기니: ['Mobil 1', 'Shell'],
    아스톤마틴: ['Mobil 1', 'Castrol'],
    롤스로이스: ['Castrol', 'Shell'],
    벤틀리: ['Mobil 1', 'Castrol'],
    맥라렌: ['Mobil 1', 'Shell'],
    BYD: ['없음'], // 전기차
    지리: ['Shell', 'Castrol'],
    타타: ['Castrol', 'Shell']
  };

  // 종합 분석 및 추천 로직
  const analyzeOilRecommendation = () => {
    let scoreSystem = {};
    let recommendationReasons = [];
    let warnings = [];

    // 각 오일 등급별 점수 초기화
    Object.keys(oilCharacteristics).forEach(grade => {
      scoreSystem[grade] = 0;
    });

    // 1. 차량 기본 정보 분석
    const vehicleAnalysis = vehicleDatabase[vehicleInfo.manufacturer]?.[vehicleInfo.model];
    if (vehicleAnalysis) {
      scoreSystem[vehicleAnalysis.기본오일] += 20;
      recommendationReasons.push(`${vehicleInfo.manufacturer} ${vehicleInfo.model}의 권장 오일은 ${vehicleAnalysis.기본오일}입니다.`);
    }

    // 2. 엔진 타입별 분석
    if (vehicleInfo.engineType === '디젤') {
      scoreSystem['15W-40'] += 15;
      scoreSystem['5W-40'] += 10;
      recommendationReasons.push('디젤 엔진은 높은 점도의 오일이 적합합니다.');
    } else if (vehicleInfo.engineType === '가솔린') {
      scoreSystem['5W-30'] += 15;
      scoreSystem['5W-20'] += 10;
    } else if (vehicleInfo.engineType === '하이브리드') {
      scoreSystem['0W-20'] += 15;
      scoreSystem['5W-20'] += 10;
      recommendationReasons.push('하이브리드 차량은 저점도 오일로 연비를 최적화할 수 있습니다.');
    }

    // 3. 터보 엔진 분석
    if (vehicleInfo.hasTurbo) {
      scoreSystem['5W-40'] += 15;
      scoreSystem['5W-30'] += 10;
      scoreSystem['5W-20'] -= 5;
      scoreSystem['0W-20'] -= 10;
      recommendationReasons.push('터보 엔진은 고온에서 안정적인 점도를 유지하는 오일이 필요합니다.');
    }

    // 4. 차량 연식 분석
    const yearNumber = parseInt(vehicleInfo.year);
    if (yearNumber >= 2020) {
      scoreSystem['0W-20'] += 10;
      scoreSystem['5W-20'] += 10;
      recommendationReasons.push('최신 차량은 저점도 오일로 설계되었습니다.');
    } else if (yearNumber >= 2015) {
      scoreSystem['5W-30'] += 10;
      scoreSystem['5W-20'] += 5;
    } else if (yearNumber >= 2010) {
      scoreSystem['5W-30'] += 5;
      scoreSystem['10W-30'] += 10;
    } else {
      scoreSystem['10W-40'] += 15;
      scoreSystem['15W-40'] += 10;
      scoreSystem['20W-50'] += 5;
      recommendationReasons.push('고연식 차량은 엔진 내부 클리어런스가 넓어 고점도 오일이 적합합니다.');
    }

    // 5. 주행 패턴 분석
    if (drivingConditions.drivingPattern === '도심위주') {
      scoreSystem['5W-20'] += 10;
      scoreSystem['0W-20'] += 5;
      recommendationReasons.push('도심 주행은 저점도 오일로 연비 향상이 가능합니다.');
    } else if (drivingConditions.drivingPattern === '고속위주') {
      scoreSystem['5W-40'] += 10;
      scoreSystem['5W-30'] += 5;
      recommendationReasons.push('고속 주행은 엔진 온도가 높아 안정적인 점도가 필요합니다.');
    } else if (drivingConditions.drivingPattern === '혼합') {
      scoreSystem['5W-30'] += 10;
    }

    // 6. 정체 빈도 분석
    if (drivingConditions.trafficFrequency === '잦음') {
      scoreSystem['5W-40'] += 10;
      scoreSystem['5W-30'] += 5;
      scoreSystem['5W-20'] -= 5;
      recommendationReasons.push('정체가 잦으면 엔진 온도가 높아져 고점도 오일이 유리합니다.');
    }

    // 7. 급가속 빈도 분석
    if (drivingConditions.aggressiveDrivingFrequency === '잦음') {
      scoreSystem['5W-40'] += 15;
      scoreSystem['10W-40'] += 10;
      scoreSystem['5W-20'] -= 10;
      scoreSystem['0W-20'] -= 15;
      recommendationReasons.push('급가속이 잦으면 엔진 보호를 위해 고점도 오일이 필요합니다.');
    }

    // 8. 연간 주행거리 분석
    const mileage = parseInt(drivingConditions.annualMileage);
    if (mileage >= 30000) {
      scoreSystem['5W-40'] += 10;
      scoreSystem['10W-40'] += 5;
      recommendationReasons.push('고주행차량은 내구성이 우수한 오일이 필요합니다.');
    } else if (mileage <= 10000) {
      scoreSystem['5W-20'] += 5;
      scoreSystem['0W-20'] += 5;
    }

    // 9. 지역 기후 분석
    if (environmentalFactors.region === '남부지역') {
      scoreSystem['5W-40'] += 10;
      scoreSystem['10W-40'] += 5;
      scoreSystem['0W-20'] -= 5;
      recommendationReasons.push('남부 지역의 고온에서는 점도 안정성이 중요합니다.');
    } else if (environmentalFactors.region === '북부지역') {
      scoreSystem['0W-20'] += 10;
      scoreSystem['5W-20'] += 10;
      scoreSystem['5W-30'] += 5;
      scoreSystem['20W-50'] -= 15;
      recommendationReasons.push('북부 지역의 저온에서는 저점도 오일이 시동성에 유리합니다.');
    }

    // 10. 계절 특성 분석
    if (environmentalFactors.seasonalCharacteristics === '혹서기길음') {
      scoreSystem['5W-40'] += 10;
      scoreSystem['10W-40'] += 5;
    } else if (environmentalFactors.seasonalCharacteristics === '혹한기길음') {
      scoreSystem['0W-20'] += 15;
      scoreSystem['5W-20'] += 10;
    }

    // 11. 정비 주기 분석
    if (environmentalFactors.maintenanceInterval === '짧음') {
      scoreSystem['5W-20'] += 5;
      scoreSystem['0W-20'] += 5;
    } else if (environmentalFactors.maintenanceInterval === '김') {
      scoreSystem['5W-40'] += 10;
      scoreSystem['10W-40'] += 5;
      recommendationReasons.push('정비 주기가 길면 내구성이 우수한 오일이 적합합니다.');
    }

    // 12. 예산 수준 분석
    if (environmentalFactors.budgetLevel === '저예산') {
      scoreSystem['10W-30'] += 10;
      scoreSystem['10W-40'] += 5;
      scoreSystem['15W-40'] += 5;
    } else if (environmentalFactors.budgetLevel === '고예산') {
      scoreSystem['0W-20'] += 10;
      scoreSystem['5W-20'] += 5;
    }

    // 13. 오일 선호도 분석
    if (environmentalFactors.oilPreference === '연비중시') {
      scoreSystem['0W-20'] += 15;
      scoreSystem['5W-20'] += 10;
      recommendationReasons.push('연비를 중시하면 저점도 오일이 유리합니다.');
    } else if (environmentalFactors.oilPreference === '보호성능중시') {
      scoreSystem['5W-40'] += 15;
      scoreSystem['10W-40'] += 10;
      recommendationReasons.push('엔진 보호를 중시하면 고점도 오일이 안전합니다.');
    }

    // 점수 정렬 및 추천
    const sortedScores = Object.entries(scoreSystem)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3);

    const topRecommendation = sortedScores[0][0];
    const alternativeRecommendations = sortedScores.slice(1, 3).map(([grade]) => grade);

    // 주의사항 생성
    if (vehicleInfo.hasTurbo && ['0W-20', '5W-20'].includes(topRecommendation)) {
      warnings.push('터보 엔진에 저점도 오일 사용 시 고온에서 주의가 필요합니다.');
    }
    
    if (yearNumber < 2010 && ['0W-20', '5W-20'].includes(topRecommendation)) {
      warnings.push('고연식 차량에 저점도 오일 사용 시 오일 소모량이 증가할 수 있습니다.');
    }

    if (drivingConditions.aggressiveDrivingFrequency === '잦음' && ['0W-20', '5W-20'].includes(topRecommendation)) {
      warnings.push('급가속이 잦은 경우 저점도 오일보다는 고점도 오일을 고려해보세요.');
    }

    return {
      topRecommendation,
      alternativeRecommendations,
      recommendationReasons,
      warnings,
      scoreSystem: sortedScores
    };
  };

  // 단계별 데이터 변경
  const updateVehicleInfo = (key, value) => {
    setVehicleInfo(prev => ({ ...prev, [key]: value }));
  };

  const updateDrivingConditions = (key, value) => {
    setDrivingConditions(prev => ({ ...prev, [key]: value }));
  };

  const updateEnvironmentalFactors = (key, value) => {
    setEnvironmentalFactors(prev => ({ ...prev, [key]: value }));
  };

  // 추천 실행
  const executeRecommendation = () => {
    const result = analyzeOilRecommendation();
    setRecommendationResult(result);
    setCurrentStep(4);
  };

  // 초기화
  const resetAll = () => {
    setCurrentStep(1);
    setRecommendationResult(null);
    setVehicleInfo({
      manufacturer: '',
      model: '',
      year: '',
      engineType: '',
      displacement: '',
      hasTurbo: false,
      currentOil: ''
    });
    setDrivingConditions({
      annualMileage: '',
      drivingPattern: '',
      trafficFrequency: '',
      aggressiveDrivingFrequency: '',
      highwayRatio: '',
      shortTripFrequency: ''
    });
    setEnvironmentalFactors({
      region: '',
      seasonalCharacteristics: '',
      parkingEnvironment: '',
      maintenanceInterval: '',
      oilPreference: '',
      budgetLevel: ''
    });
  };

  // 결과 다운로드
  const downloadResult = () => {
    if (!recommendationResult) return;
    
    const downloadData = {
      분석일시: new Date().toISOString(),
      차량정보: vehicleInfo,
      주행조건: drivingConditions,
      환경요인: environmentalFactors,
      추천결과: recommendationResult
    };
    
    const dataString = JSON.stringify(downloadData, null, 2);
    const blob = new Blob([dataString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `엔진오일추천_${vehicleInfo.manufacturer}_${vehicleInfo.model}_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* 헤더 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center">
                <Car className="mr-3 text-blue-600" size={36} />
                맞춤형 엔진오일 추천 시스템
              </h1>
              <p className="text-gray-600 mt-2">차량별 최적 엔진오일 분석 및 추천</p>
            </div>
            <button
              onClick={resetAll}
              className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 flex items-center"
            >
              <RotateCcw className="mr-2" size={16} />
              다시 시작
            </button>
          </div>
        </div>

        {/* 진행 단계 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            {[
              { 번호: 1, 제목: '차량 정보', 아이콘: Car },
              { 번호: 2, 제목: '주행 조건', 아이콘: Clock },
              { 번호: 3, 제목: '환경 요인', 아이콘: MapPin },
              { 번호: 4, 제목: '추천 결과', 아이콘: Star }
            ].map((step, index) => (
              <div key={step.번호} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                  currentStep >= step.번호 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  {currentStep > step.번호 ? <CheckCircle size={20} /> : <step.아이콘 size={20} />}
                </div>
                <div className="ml-3">
                  <div className={`font-medium ${currentStep >= step.번호 ? 'text-blue-600' : 'text-gray-500'}`}>
                    {step.제목}
                  </div>
                </div>
                {index < 3 && (
                  <div className={`w-16 h-1 mx-4 ${
                    currentStep > step.번호 ? 'bg-blue-600' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 메인 컨텐츠 */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          {/* 1단계: 차량 정보 */}
          {currentStep === 1 && (
            <div>
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <Car className="mr-3 text-blue-600" />
                차량 정보 입력
              </h2>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">제조사</label>
                  <select
                    value={vehicleInfo.manufacturer}
                    onChange={(e) => updateVehicleInfo('manufacturer', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="현대">현대</option>
                    <option value="기아">기아</option>
                    <option value="제네시스">제네시스</option>
                    <option value="쌍용">쌍용</option>
                    <option value="르노삼성">르노삼성</option>
                    <option value="BMW">BMW</option>
                    <option value="벤츠">벤츠</option>
                    <option value="아우디">아우디</option>
                    <option value="폭스바겐">폭스바겐</option>
                    <option value="포르쉐">포르쉐</option>
                    <option value="미니">미니</option>
                    <option value="토요타">토요타</option>
                    <option value="혼다">혼다</option>
                    <option value="닛산">닛산</option>
                    <option value="마쓰다">마쓰다</option>
                    <option value="스바루">스바루</option>
                    <option value="포드">포드</option>
                    <option value="쉐보레">쉐보레</option>
                    <option value="테슬라">테슬라</option>
                    <option value="볼보">볼보</option>
                    <option value="기타">기타</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">차종</label>
                  <select
                    value={vehicleInfo.model}
                    onChange={(e) => updateVehicleInfo('model', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    disabled={!vehicleInfo.manufacturer}
                  >
                    <option value="">선택하세요</option>
                    {vehicleInfo.manufacturer && vehicleDatabase[vehicleInfo.manufacturer] && 
                      Object.keys(vehicleDatabase[vehicleInfo.manufacturer]).map(model => (
                        <option key={model} value={model}>{model}</option>
                      ))
                    }
                    <option value="기타">기타</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">연식</label>
                  <input
                    type="number"
                    value={vehicleInfo.year}
                    onChange={(e) => updateVehicleInfo('year', e.target.value)}
                    placeholder="예: 2020"
                    min="1990"
                    max="2025"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">엔진 타입</label>
                  <select
                    value={vehicleInfo.engineType}
                    onChange={(e) => updateVehicleInfo('engineType', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="가솔린">가솔린</option>
                    <option value="디젤">디젤</option>
                    <option value="하이브리드">하이브리드</option>
                    <option value="LPG">LPG</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">배기량 (cc)</label>
                  <input
                    type="number"
                    value={vehicleInfo.displacement}
                    onChange={(e) => updateVehicleInfo('displacement', e.target.value)}
                    placeholder="예: 2000"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">현재 사용 오일</label>
                  <select
                    value={vehicleInfo.currentOil}
                    onChange={(e) => updateVehicleInfo('currentOil', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    {Object.keys(oilCharacteristics).map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                    <option value="모름">모름</option>
                  </select>
                </div>
              </div>

              <div className="mt-6">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={vehicleInfo.hasTurbo}
                    onChange={(e) => updateVehicleInfo('hasTurbo', e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm font-medium text-gray-700">터보 엔진</span>
                </label>
              </div>

              <button
                onClick={() => setCurrentStep(2)}
                disabled={!vehicleInfo.manufacturer || !vehicleInfo.year || !vehicleInfo.engineType}
                className="mt-6 w-full bg-blue-600 text-white p-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                다음 단계로
              </button>
            </div>
          )}

          {/* 2단계: 주행 조건 */}
          {currentStep === 2 && (
            <div>
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <Clock className="mr-3 text-green-600" />
                주행 조건 분석
              </h2>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">연간 주행거리 (km)</label>
                  <input
                    type="number"
                    value={drivingConditions.annualMileage}
                    onChange={(e) => updateDrivingConditions('annualMileage', e.target.value)}
                    placeholder="예: 15000"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">주행 패턴</label>
                  <select
                    value={drivingConditions.drivingPattern}
                    onChange={(e) => updateDrivingConditions('drivingPattern', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="도심위주">도심 위주 (60% 이상)</option>
                    <option value="고속위주">고속도로 위주 (60% 이상)</option>
                    <option value="혼합">혼합 주행</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">교통 정체 빈도</label>
                  <select
                    value={drivingConditions.trafficFrequency}
                    onChange={(e) => updateDrivingConditions('trafficFrequency', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="거의없음">거의 없음</option>
                    <option value="보통">보통</option>
                    <option value="잦음">자주 정체</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">급가속/급제동 빈도</label>
                  <select
                    value={drivingConditions.aggressiveDrivingFrequency}
                    onChange={(e) => updateDrivingConditions('aggressiveDrivingFrequency', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="거의없음">온화한 운전</option>
                    <option value="보통">보통</option>
                    <option value="잦음">스포티한 운전</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">단거리 운행 빈도</label>
                  <select
                    value={drivingConditions.shortTripFrequency}
                    onChange={(e) => updateDrivingConditions('shortTripFrequency', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="거의없음">거의 없음 (10km 이상)</option>
                    <option value="보통">보통</option>
                    <option value="잦음">자주 (5km 미만)</option>
                  </select>
                </div>
              </div>

              <div className="flex space-x-4 mt-6">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="flex-1 bg-gray-500 text-white p-3 rounded-lg font-medium hover:bg-gray-600"
                >
                  이전 단계
                </button>
                <button
                  onClick={() => setCurrentStep(3)}
                  disabled={!drivingConditions.annualMileage || !drivingConditions.drivingPattern}
                  className="flex-1 bg-blue-600 text-white p-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300"
                >
                  다음 단계로
                </button>
              </div>
            </div>
          )}

          {/* 3단계: 환경 요인 */}
          {currentStep === 3 && (
            <div>
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <MapPin className="mr-3 text-purple-600" />
                환경 요인 분석
              </h2>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">거주 지역</label>
                  <select
                    value={environmentalFactors.region}
                    onChange={(e) => updateEnvironmentalFactors('region', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="북부지역">북부 지역 (서울, 경기북부, 강원)</option>
                    <option value="중부지역">중부 지역 (충청도)</option>
                    <option value="남부지역">남부 지역 (전라도, 경상도)</option>
                    <option value="제주도">제주도</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">계절별 특성</label>
                  <select
                    value={environmentalFactors.seasonalCharacteristics}
                    onChange={(e) => updateEnvironmentalFactors('seasonalCharacteristics', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="혹한기길음">혹한기가 긺 (-10°C 이하)</option>
                    <option value="온화함">온화한 기후</option>
                    <option value="혹서기길음">혹서기가 긺 (35°C 이상)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">주차 환경</label>
                  <select
                    value={environmentalFactors.parkingEnvironment}
                    onChange={(e) => updateEnvironmentalFactors('parkingEnvironment', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="실내주차">실내 주차장</option>
                    <option value="그늘주차">그늘 주차</option>
                    <option value="실외주차">실외 주차</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">정비 주기</label>
                  <select
                    value={environmentalFactors.maintenanceInterval}
                    onChange={(e) => updateEnvironmentalFactors('maintenanceInterval', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="짧음">자주 (5,000km 이하)</option>
                    <option value="보통">보통 (7,500km)</option>
                    <option value="김">드물게 (10,000km 이상)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">오일 선호도</label>
                  <select
                    value={environmentalFactors.oilPreference}
                    onChange={(e) => updateEnvironmentalFactors('oilPreference', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="연비중시">연비 중시</option>
                    <option value="균형">균형 잡힌 성능</option>
                    <option value="보호성능중시">엔진 보호 중시</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">예산 수준</label>
                  <select
                    value={environmentalFactors.budgetLevel}
                    onChange={(e) => updateEnvironmentalFactors('budgetLevel', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    <option value="저예산">경제적 (5만원 이하)</option>
                    <option value="중간예산">보통 (5-10만원)</option>
                    <option value="고예산">프리미엄 (10만원 이상)</option>
                  </select>
                </div>
              </div>

              <div className="flex space-x-4 mt-6">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="flex-1 bg-gray-500 text-white p-3 rounded-lg font-medium hover:bg-gray-600"
                >
                  이전 단계
                </button>
                <button
                  onClick={executeRecommendation}
                  disabled={!environmentalFactors.region || !environmentalFactors.maintenanceInterval || !environmentalFactors.oilPreference}
                  className="flex-1 bg-green-600 text-white p-3 rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-300"
                >
                  추천 분석하기
                </button>
              </div>
            </div>
          )}

          {/* 4단계: 추천 결과 */}
          {currentStep === 4 && recommendationResult && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold flex items-center">
                  <Star className="mr-3 text-yellow-600" />
                  맞춤형 오일 추천 결과
                </h2>
                <button
                  onClick={downloadResult}
                  className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 flex items-center"
                >
                  <Download className="mr-2" size={16} />
                  결과 다운로드
                </button>
              </div>

              <div className="space-y-6">
                {/* 최고 추천 */}
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6 rounded-xl">
                  <div className="flex items-center mb-4">
                    <Star className="mr-2" size={24} />
                    <h3 className="text-xl font-bold">최고 추천 오일</h3>
                  </div>
                  <div className="text-3xl font-bold mb-2">{recommendationResult.topRecommendation}</div>
                  <div className="text-sm opacity-90">
                    {oilCharacteristics[recommendationResult.topRecommendation]?.특징}
                  </div>
                </div>

                {/* 대안 추천 */}
                <div className="bg-white border-2 border-blue-200 p-6 rounded-xl">
                  <h3 className="text-lg font-bold mb-4">대안 추천</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {recommendationResult.alternativeRecommendations.map((grade, index) => (
                      <div key={grade} className="bg-gray-50 p-4 rounded-lg">
                        <div className="font-bold text-blue-600">{grade}</div>
                        <div className="text-sm text-gray-600 mt-1">
                          {oilCharacteristics[grade]?.특징}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 추천 이유 */}
                <div className="bg-green-50 p-6 rounded-xl">
                  <h3 className="text-lg font-bold mb-4 text-green-800">추천 이유</h3>
                  <div className="space-y-2">
                    {recommendationResult.recommendationReasons.map((reason, index) => (
                      <div key={index} className="flex items-start">
                        <CheckCircle className="mr-2 text-green-600 mt-0.5" size={16} />
                        <span className="text-sm text-green-700">{reason}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 주의사항 */}
                {recommendationResult.warnings.length > 0 && (
                  <div className="bg-yellow-50 p-6 rounded-xl">
                    <h3 className="text-lg font-bold mb-4 text-yellow-800">주의사항</h3>
                    <div className="space-y-2">
                      {recommendationResult.warnings.map((warning, index) => (
                        <div key={index} className="flex items-start">
                          <AlertCircle className="mr-2 text-yellow-600 mt-0.5" size={16} />
                          <span className="text-sm text-yellow-700">{warning}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 상세 오일 정보 */}
                <div className="bg-gray-50 p-6 rounded-xl">
                  <h3 className="text-lg font-bold mb-4">추천 오일 상세 정보</h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium mb-2">{recommendationResult.topRecommendation} 특성</h4>
                      <div className="text-sm space-y-1">
                        <div><strong>특징:</strong> {oilCharacteristics[recommendationResult.topRecommendation]?.특징}</div>
                        <div><strong>적합 조건:</strong> {oilCharacteristics[recommendationResult.topRecommendation]?.적합조건}</div>
                        <div><strong>부적합 조건:</strong> {oilCharacteristics[recommendationResult.topRecommendation]?.부적합조건}</div>
                        <div><strong>가격대:</strong> {oilCharacteristics[recommendationResult.topRecommendation]?.가격대}</div>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium mb-2">차량 정보 요약</h4>
                      <div className="text-sm space-y-1">
                        <div><strong>차량:</strong> {vehicleInfo.manufacturer} {vehicleInfo.model} ({vehicleInfo.year})</div>
                        <div><strong>엔진:</strong> {vehicleInfo.engineType} {vehicleInfo.displacement}cc {vehicleInfo.hasTurbo ? '(터보)' : ''}</div>
                        <div><strong>주행:</strong> 연간 {parseInt(drivingConditions.annualMileage).toLocaleString()}km</div>
                        <div><strong>패턴:</strong> {drivingConditions.drivingPattern}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 점수 분석 */}
                <div className="bg-white border p-6 rounded-xl">
                  <h3 className="text-lg font-bold mb-4">점수 분석</h3>
                  <div className="space-y-3">
                    {recommendationResult.scoreSystem.map(([grade, score], index) => (
                      <div key={grade} className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                            index === 0 ? 'bg-yellow-500' : 
                            index === 1 ? 'bg-gray-400' : 'bg-orange-400'
                          }`}>
                            {index + 1}
                          </div>
                          <span className="ml-3 font-medium">{grade}</span>
                        </div>
                        <div className="flex items-center">
                          <div className="w-32 bg-gray-200 rounded-full h-2 mr-3">
                            <div 
                              className={`h-2 rounded-full ${
                                index === 0 ? 'bg-yellow-500' : 
                                index === 1 ? 'bg-gray-400' : 'bg-orange-400'
                              }`}
                              style={{ width: `${Math.min(100, (score / Math.max(...recommendationResult.scoreSystem.map(([,s]) => s))) * 100)}%` }}
                            ></div>
                          </div>
                          <span className="font-bold">{score}점</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setCurrentStep(3)}
                  className="w-full bg-blue-600 text-white p-3 rounded-lg font-medium hover:bg-blue-700"
                >
                  조건 수정하기
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VehicleOilRecommendationSystem;