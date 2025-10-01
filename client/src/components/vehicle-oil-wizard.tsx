import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Car, ChevronLeft, ChevronRight, Save, Info, MapPin, Clock, Thermometer, Wrench, Droplets } from "lucide-react";
import { Link, useLocation } from "wouter";
import { vehicleInfoSchema, drivingConditionsSchema, environmentalFactorsSchema, type VehicleInfo, type DrivingConditions, type EnvironmentalFactors } from "@shared/schema";
import { getManufacturers, getModels, getVehicleYears } from "../data/vehicle-database";
import { getManufacturerLogo } from "@/data/manufacturer-logos";
import { OilRecommendationResults } from "@/components/oil-recommendation-results";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface WizardData {
  vehicleInfo: VehicleInfo;
  drivingConditions: DrivingConditions;
  environmentalFactors: EnvironmentalFactors;
}

export function VehicleOilWizard() {
  const [currentStep, setCurrentStep] = useState(1);
  const [wizardData, setWizardData] = useState<Partial<WizardData>>({});
  const [recommendationResult, setRecommendationResult] = useState(null);
  const { toast } = useToast();
  const [location] = useLocation();

  // URL 파라미터에서 엔진 테스트 결과 읽기
  useEffect(() => {
    const urlParams = new URLSearchParams(location.split('?')[1] || '');
    const engineTestData = {
      manufacturer: urlParams.get('manufacturer'),
      model: urlParams.get('model'),
      year: urlParams.get('year'),
      engineType: urlParams.get('engineType'),
      mileageRange: urlParams.get('mileageRange'),
      wearScore: urlParams.get('wearScore'),
      wearLevel: urlParams.get('wearLevel'),
      cylindersAtRisk: urlParams.get('cylindersAtRisk')
    };

    // 엔진 테스트에서 온 데이터가 있으면 초기값 설정
    if (engineTestData.manufacturer && engineTestData.model) {
      const initialVehicleInfo = {
        manufacturer: engineTestData.manufacturer,
        model: engineTestData.model,
        year: engineTestData.year || "",
        engineType: engineTestData.engineType || "",
        mileageRange: engineTestData.mileageRange || "high",
        hasTurbo: false,
        currentOil: ""
      };

      // 마모 분석 결과에 따른 운전 조건 추정
      const wearScore = parseInt(engineTestData.wearScore || '0');
      const estimatedConditions = {
        annualMileage: wearScore > 50 ? "high" : "medium",
        drivingPattern: wearScore > 70 ? "aggressive" : "normal",
        trafficFrequency: "frequent",
        highwayRatio: wearScore > 60 ? "low" : "medium",
        shortTripFrequency: wearScore > 40 ? "frequent" : "occasional",
        aggressiveDrivingFrequency: wearScore > 50 ? "frequent" : "rare"
      };

      setWizardData({
        vehicleInfo: initialVehicleInfo,
        drivingConditions: estimatedConditions
      });

      // 알림 메시지
      toast({
        title: "엔진 테스트 결과 반영",
        description: `${engineTestData.manufacturer} ${engineTestData.model} 차량 정보와 마모 분석 결과가 반영되었습니다.`,
      });
    }
  }, [location, toast]);

  const generateRecommendation = useMutation({
    mutationFn: async (data: WizardData) => {
      const response = await apiRequest("POST", "/api/recommendations", data);
      if (!response.ok) {
        const errorData = await response.json();
        throw errorData;
      }
      return response.json();
    },
    onSuccess: (data) => {
      setRecommendationResult(data);
      setCurrentStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onError: (error: any) => {
      // 전기차/수소차 에러 처리
      if (error?.error === 'EV_OR_HYDROGEN') {
        toast({
          title: `⚡ ${error.details?.vehicleType || '전기차/수소차'} 안내`,
          description: error.details?.explanation || error.message,
          variant: "default",
          duration: 8000,
        });
      } else {
        toast({
          title: "오류 발생",
          description: error?.message || "추천 생성 중 오류가 발생했습니다. 다시 시도해주세요.",
          variant: "destructive",
        });
      }
    },
  });

  const vehicleForm = useForm<VehicleInfo>({
    resolver: zodResolver(vehicleInfoSchema),
    defaultValues: wizardData.vehicleInfo || {
      manufacturer: "",
      model: "",
      year: "",
      engineType: "",
      mileageRange: "",
      hasTurbo: false,
      currentOil: "",
    },
  });

  const drivingForm = useForm<DrivingConditions>({
    resolver: zodResolver(drivingConditionsSchema),
    defaultValues: wizardData.drivingConditions || {},
  });

  const environmentForm = useForm<EnvironmentalFactors>({
    resolver: zodResolver(environmentalFactorsSchema),
    defaultValues: {
      region: "",
      seasonalCharacteristics: "",
      parkingEnvironment: "",
      maintenanceInterval: "",
      oilPreference: "",
      budgetLevel: "",
    },
  });

  const manufacturers = getManufacturers();
  const selectedManufacturer = vehicleForm.watch("manufacturer");
  const selectedModel = vehicleForm.watch("model");
  const selectedYear = vehicleForm.watch("year");
  const models = selectedManufacturer ? getModels(selectedManufacturer) : [];
  const years = selectedManufacturer && selectedModel ? getVehicleYears(selectedManufacturer, selectedModel) : [];

  // 차량 정보 변경 시 후속 단계들 리셋
  useEffect(() => {
    // 제조사가 변경되면 모델과 연식 리셋
    if (selectedManufacturer) {
      vehicleForm.setValue("model", "");
      vehicleForm.setValue("year", "");
    }
  }, [selectedManufacturer]);

  useEffect(() => {
    // 모델이 변경되면 연식 리셋
    if (selectedModel) {
      vehicleForm.setValue("year", "");
    }
  }, [selectedModel]);

  useEffect(() => {
    // 차량 정보가 변경되면 주행조건과 환경요인 폼 리셋
    if (selectedManufacturer || selectedModel || selectedYear) {
      drivingForm.reset({});
      environmentForm.reset({
        region: "",
        seasonalCharacteristics: "",
        parkingEnvironment: "",
        maintenanceInterval: "",
        oilPreference: "",
        budgetLevel: "",
      });
      
      // 위저드 데이터에서 후속 단계 데이터 제거
      setWizardData(prev => ({
        ...prev,
        drivingConditions: undefined,
        environmentalFactors: undefined
      }));
    }
  }, [selectedManufacturer, selectedModel, selectedYear]);

  // 실제 입력된 필드를 기반으로 진행률 계산
  const calculateProgress = () => {
    const vehicleValues = vehicleForm.getValues();
    const drivingValues = drivingForm.getValues();
    const environmentValues = environmentForm.getValues();
    
    // 차량정보 필드 (필수: 5개, hasTurbo는 진행률 계산에서 제외)
    const vehicleFields = [
      vehicleValues.manufacturer,
      vehicleValues.model,
      vehicleValues.year,
      vehicleValues.engineType,
      vehicleValues.mileageRange
    ].filter(value => value && value.toString().trim() !== '');
    
    // 주행조건 필드 (6개)
    const drivingFields = [
      drivingValues.annualMileage,
      drivingValues.drivingPattern,
      drivingValues.trafficFrequency,
      drivingValues.aggressiveDrivingFrequency,
      drivingValues.highwayRatio,
      drivingValues.shortTripFrequency
    ].filter(value => value && value.toString().trim() !== '');
    
    // 환경요인 필드 (6개)
    const environmentFields = [
      environmentValues.region,
      environmentValues.seasonalCharacteristics,
      environmentValues.parkingEnvironment,
      environmentValues.maintenanceInterval,
      environmentValues.oilPreference,
      environmentValues.budgetLevel
    ].filter(value => value && value.toString().trim() !== '');
    
    const totalCompleted = vehicleFields.length + drivingFields.length + environmentFields.length;
    const totalFields = 5 + 6 + 6; // 총 17개 필수 필드 (hasTurbo 제외)
    
    return Math.min((totalCompleted / totalFields) * 100, 100);
  };
  
  const progress = calculateProgress();
  const stepTitles = ["차량 정보", "주행 조건", "환경 요인", "추천 결과"];

  const handleNext = async () => {
    if (currentStep === 1) {
      const isValid = await vehicleForm.trigger();
      if (isValid) {
        const vehicleData = vehicleForm.getValues();
        setWizardData(prev => ({ ...prev, vehicleInfo: vehicleData }));
        setCurrentStep(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (currentStep === 2) {
      // 모든 필드 값을 강제로 다시 설정
      const currentValues = drivingForm.getValues();
      console.log('Before validation - current values:', currentValues);

      // 각 필드를 명시적으로 재설정
      Object.keys(currentValues).forEach(key => {
        const value = currentValues[key as keyof typeof currentValues];
        if (value) {
          drivingForm.setValue(key as keyof typeof currentValues, value, { shouldValidate: true });
        }
      });

      const isValid = await drivingForm.trigger();
      console.log('Driving form validation:', isValid);
      console.log('Driving form values:', drivingForm.getValues());
      console.log('Driving form errors:', drivingForm.formState.errors);
      if (isValid) {
        const drivingData = drivingForm.getValues();
        setWizardData(prev => ({ ...prev, drivingConditions: drivingData }));
        setCurrentStep(3);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (currentStep === 3) {
      const isValid = await environmentForm.trigger();
      if (isValid) {
        const envData = environmentForm.getValues();
        const completeData = {
          vehicleInfo: wizardData.vehicleInfo,
          drivingConditions: wizardData.drivingConditions,
          environmentalFactors: envData,
        } as WizardData;
        setWizardData(completeData);
        generateRecommendation.mutate(completeData);
      }
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };



  const handleStartOver = () => {
    setCurrentStep(1);
    setWizardData({});
    setRecommendationResult(null);
    vehicleForm.reset();
    drivingForm.reset();
    environmentForm.reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-800 mb-2">차량 정보</h2>
              <p className="text-sm sm:text-base text-slate-600">정확한 오일 추천을 위해 차량 정보를 입력해 주세요</p>
            </div>

            <Form {...vehicleForm}>
              <form className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:gap-6">
                  <FormField
                    control={vehicleForm.control}
                    name="manufacturer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>제조사</FormLabel>
                        <Select onValueChange={(value) => {
                          field.onChange(value);
                          // 제조사 변경 시 모델과 연식 초기화
                          vehicleForm.setValue("model", "");
                          vehicleForm.setValue("year", "");
                        }} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="제조사 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {manufacturers.map((manufacturer) => {
                              const LogoIcon = getManufacturerLogo(manufacturer);
                              return (
                                <SelectItem key={manufacturer} value={manufacturer} data-testid={`select-manufacturer-${manufacturer}`}>
                                  <div className="flex items-center gap-2">
                                    <LogoIcon className="w-4 h-4 text-slate-600" />
                                    <span>{manufacturer}</span>
                                  </div>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={vehicleForm.control}
                    name="model"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>모델</FormLabel>
                        <Select onValueChange={(value) => {
                          field.onChange(value);
                          // 모델 변경 시 연식 초기화
                          vehicleForm.setValue("year", "");
                        }} value={field.value || ""} disabled={!selectedManufacturer}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={selectedManufacturer ? "모델 선택" : "먼저 제조사를 선택하세요"} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {models.map((model) => (
                              <SelectItem key={model} value={model}>
                                {model}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={vehicleForm.control}
                    name="year"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>연식</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""} disabled={!selectedModel}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={selectedModel ? "연식 선택" : "먼저 모델을 선택하세요"} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {years.slice().reverse().map((year: string) => (
                              <SelectItem key={year} value={year}>
                                {year}년
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={vehicleForm.control}
                    name="engineType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>엔진 타입</FormLabel>
                        <Select onValueChange={(value) => { console.log("엔진타입:", value); field.onChange(value); }} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="엔진 타입 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="gasoline">가솔린</SelectItem>
                            <SelectItem value="diesel">디젤</SelectItem>
                            <SelectItem value="hybrid">하이브리드</SelectItem>
                            <SelectItem value="electric">전기</SelectItem>
                            <SelectItem value="hydrogen">수소</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={vehicleForm.control}
                    name="mileageRange"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>누적 주행거리</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="주행거리 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">5만km 미만 (저주행)</SelectItem>
                            <SelectItem value="medium-low">5만~10만km (일반)</SelectItem>
                            <SelectItem value="medium">10만~15만km (보통)</SelectItem>
                            <SelectItem value="medium-high">15만~20만km (고주행)</SelectItem>
                            <SelectItem value="high">20만km 이상 (고주행)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={vehicleForm.control}
                    name="currentOil"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>현재 사용 오일 점도</FormLabel>
                        <Select onValueChange={(value) => { console.log("현재오일:", value); field.onChange(value); }} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="현재 오일 점도 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="0W-16">0W-16</SelectItem>
                            <SelectItem value="0W-20">0W-20</SelectItem>
                            <SelectItem value="0W-30">0W-30</SelectItem>
                            <SelectItem value="0W-40">0W-40</SelectItem>
                            <SelectItem value="5W-20">5W-20</SelectItem>
                            <SelectItem value="5W-30">5W-30</SelectItem>
                            <SelectItem value="5W-40">5W-40</SelectItem>
                            <SelectItem value="5W-50">5W-50</SelectItem>
                            <SelectItem value="10W-30">10W-30</SelectItem>
                            <SelectItem value="10W-40">10W-40</SelectItem>
                            <SelectItem value="15W-40">15W-40</SelectItem>
                            <SelectItem value="20W-50">20W-50</SelectItem>
                            <SelectItem value="모름">모름/처음 교체</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={vehicleForm.control}
                  name="hasTurbo"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>터보 엔진</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
              </form>
            </Form>

            <Card className="p-4 sm:p-6 bg-slate-50 border-slate-200">
              <div className="flex items-start space-x-3 sm:space-x-4">
                <div className="bg-blue-100 p-2 sm:p-3 rounded-lg">
                  <Info className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 mb-2 text-sm sm:text-base">차량 정보 입력 팁</h3>
                  <ul className="text-xs sm:text-sm text-slate-600 space-y-1">
                    <li>• 정확한 엔진 사양은 차량 매뉴얼을 확인하세요</li>
                    <li>• 차대번호(VIN) 조회로 상세 차량 정보를 확인할 수 있습니다</li>
                    <li>• 현재 사용 오일 정보는 교체 추천에 도움이 됩니다</li>
                  </ul>
                </div>
              </div>
            </Card>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-800 mb-2">주행 조건</h2>
              <p className="text-sm sm:text-base text-slate-600">최적의 오일 선택을 위해 주행 패턴을 알려주세요</p>
            </div>

            <Form {...drivingForm}>
              <form className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:gap-6">
                  <Controller
                    name="annualMileage"
                    control={drivingForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>연간 주행거리</FormLabel>
                        <Select
                          onValueChange={(value) => {
                            console.log('연간주행거리 선택:', value);
                            field.onChange(value);
                          }}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="주행거리 범위 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">적음 (0-10,000 km)</SelectItem>
                            <SelectItem value="normal">보통 (10,000-20,000 km)</SelectItem>
                            <SelectItem value="high">많음 (20,000-30,000 km)</SelectItem>
                            <SelectItem value="very-high">매우 많음 (30,000+ km)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="drivingPattern"
                    control={drivingForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>주요 주행 패턴</FormLabel>
                        <Select onValueChange={(value) => { console.log("주행패턴:", value); field.onChange(value); }} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="주행 패턴 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="city">도심 주행</SelectItem>
                            <SelectItem value="highway">고속도로 주행</SelectItem>
                            <SelectItem value="mixed">혼합 주행</SelectItem>
                            <SelectItem value="performance">스포츠 주행</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="trafficFrequency"
                    control={drivingForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>교통 체증 빈도</FormLabel>
                        <Select onValueChange={(value) => { console.log("교통체증:", value); field.onChange(value); }} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="체증 빈도 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="rare">거의 없음</SelectItem>
                            <SelectItem value="occasional">가끔</SelectItem>
                            <SelectItem value="frequent">자주</SelectItem>
                            <SelectItem value="heavy">매일 심함</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="highwayRatio"
                    control={drivingForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>고속도로 주행 비율</FormLabel>
                        <Select onValueChange={(value) => { console.log("고속도로:", value); field.onChange(value); }} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="비율 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">25% 미만</SelectItem>
                            <SelectItem value="medium">25-50%</SelectItem>
                            <SelectItem value="high">50-75%</SelectItem>
                            <SelectItem value="very-high">75% 이상</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="shortTripFrequency"
                    control={drivingForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>단거리 주행 빈도</FormLabel>
                        <Select onValueChange={(value) => { console.log("단거리주행:", value); field.onChange(value); }} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="단거리 주행 빈도 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="rare">거의 없음 (20km 이상 주행)</SelectItem>
                            <SelectItem value="occasional">가끔 단거리</SelectItem>
                            <SelectItem value="frequent">자주 단거리</SelectItem>
                            <SelectItem value="mostly">대부분 단거리 (10km 미만)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="aggressiveDrivingFrequency"
                    control={drivingForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>과격한 운전 빈도</FormLabel>
                        <Select onValueChange={(value) => { console.log("과격운전:", value); field.onChange(value); }} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="과격한 운전 빈도 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="never">전혀 하지 않음</SelectItem>
                            <SelectItem value="rarely">거의 하지 않음</SelectItem>
                            <SelectItem value="occasionally">가끔</SelectItem>
                            <SelectItem value="frequently">자주</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </form>
            </Form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6 bg-blue-50 border-blue-200">
                <div className="flex items-start space-x-4">
                  <div className="bg-blue-200 p-2 rounded-lg">
                    <MapPin className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-2">고속도로 주행</h3>
                    <p className="text-sm text-slate-600">일정한 속도로 주행하여 엔진오일 수명에 유리합니다</p>
                  </div>
                </div>
              </Card>
              <Card className="p-6 bg-amber-50 border-amber-200">
                <div className="flex items-start space-x-4">
                  <div className="bg-amber-200 p-2 rounded-lg">
                    <Car className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-2">시내 주행</h3>
                    <p className="text-sm text-slate-600">정차와 출발이 잦아 오일 교체 주기가 짧아집니다</p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">오일 선택 옵션</h2>
              <p className="text-slate-600">교환주기와 오일 타입을 선택해주세요</p>
            </div>

            {/* 한국 기후 정보 카드 */}
            <Card className="p-4 bg-gradient-to-r from-blue-50 to-green-50 border-blue-200">
              <div className="flex items-start space-x-3">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <Thermometer className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 mb-2">🇰🇷 한국 4계절 기후 특성</h3>
                  <p className="text-sm text-slate-600 mb-2">
                    한국의 온도 변화 범위는 <strong>-20°C ~ 35°C</strong>로, 계절별 온도 차이가 크지만 예측 가능합니다.
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div>• 겨울: -20°C ~ 5°C (저점도 중요)</div>
                    <div>• 여름: 25°C ~ 35°C (고온 보호 중요)</div>
                    <div>• 봄/가을: 5°C ~ 25°C (안정성 중요)</div>
                    <div>• 습도: 여름철 고습, 겨울철 건조</div>
                  </div>
                </div>
              </div>
            </Card>

            <Form {...environmentForm}>
              <form className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={environmentForm.control}
                    name="maintenanceInterval"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-semibold">🔧 오일 교환주기</FormLabel>
                        <FormDescription>
                          원하는 오일 교환 간격을 선택하세요
                        </FormDescription>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-12" data-testid="select-maintenance-interval">
                              <SelectValue placeholder="교환주기 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="severe">혹독한 조건 (5,000-7,500 km)</SelectItem>
                            <SelectItem value="standard">표준 주기 (10,000-12,000 km)</SelectItem>
                            <SelectItem value="extended">연장 주기 (15,000-20,000 km)</SelectItem>
                            <SelectItem value="manufacturer">제조사 권장</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={environmentForm.control}
                    name="oilPreference"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-semibold">🛢️ 오일 타입</FormLabel>
                        <FormDescription>
                          선호하는 오일 타입을 선택하세요
                        </FormDescription>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-12" data-testid="select-oil-preference">
                              <SelectValue placeholder="오일 타입 선택" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="conventional">일반 오일 (경제적)</SelectItem>
                            <SelectItem value="synthetic-blend">세미 합성 오일 (균형형)</SelectItem>
                            <SelectItem value="full-synthetic">완전 합성 오일 (고성능)</SelectItem>
                            <SelectItem value="high-mileage">고주행 오일 (15만km+)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </form>
            </Form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="p-4 bg-amber-50 border-amber-200">
                <div className="flex items-start space-x-3">
                  <div className="bg-amber-100 p-2 rounded-lg">
                    <Clock className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-2">교환주기 가이드</h3>
                    <ul className="text-sm text-slate-600 space-y-1">
                      <li>• 혹독한 조건: 시내 주행, 잦은 정차</li>
                      <li>• 표준 주기: 일반적인 주행 조건</li>
                      <li>• 연장 주기: 고속도로 위주 주행</li>
                    </ul>
                  </div>
                </div>
              </Card>
              <Card className="p-4 bg-green-50 border-green-200">
                <div className="flex items-start space-x-3">
                  <div className="bg-green-100 p-2 rounded-lg">
                    <Droplets className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-2">오일 타입 가이드</h3>
                    <ul className="text-sm text-slate-600 space-y-1">
                      <li>• 일반 오일: 기본적인 보호 성능</li>
                      <li>• 세미 합성: 성능과 경제성 균형</li>
                      <li>• 완전 합성: 최고 성능과 보호</li>
                    </ul>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        );

      case 4:
        return <OilRecommendationResults recommendation={recommendationResult} onStartOver={handleStartOver} wizardData={wizardData} />;

      default:
        return null;
    }
  };

  // useEffect hook for persisting driving conditions data
  useEffect(() => {
    if (wizardData.drivingConditions) {
      drivingForm.reset(wizardData.drivingConditions);
    }
  }, [wizardData.drivingConditions, drivingForm]);

  // useEffect hook for persisting environmental factors data
  useEffect(() => {
    if (wizardData.environmentalFactors) {
      environmentForm.reset(wizardData.environmentalFactors);
    }
  }, [wizardData.environmentalFactors, environmentForm]);


  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-blue-600 p-1.5 sm:p-2 rounded-lg">
                <Car className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-slate-800">차량 오일 추천 시스템</h1>
                <p className="text-xs sm:text-sm text-slate-600 hidden sm:block">전문적인 자동차 서비스 솔루션</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/engine-test">
                <Button variant="outline" size="sm" className="flex items-center gap-2" data-testid="button-engine-test">
                  <Wrench className="h-4 w-4" />
                  <span className="hidden sm:inline">엔진 테스트</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Progress Bar */}
        <div className="bg-white rounded-lg shadow-sm p-3 sm:p-4 lg:p-6 mb-4 sm:mb-6 lg:mb-8">
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <h2 className="text-base sm:text-lg font-semibold text-slate-800">{stepTitles[currentStep - 1]}</h2>
            <div className="text-xs sm:text-sm text-slate-600">{currentStep}/4 단계</div>
          </div>
          <Progress value={progress} className="mb-3 sm:mb-4" />
          <div className="flex justify-between text-xs sm:text-sm text-slate-600">
            {stepTitles.map((title, index) => (
              <span
                key={index}
                className={`text-center ${index + 1 <= currentStep ? "text-blue-600 font-medium" : ""}`}
              >
                {title}
              </span>
            ))}
          </div>
        </div>

        {/* Step Content Container */}
        <Card className="overflow-hidden">
          <CardContent className="p-4 sm:p-6 lg:p-8">
            {renderStepContent()}
          </CardContent>

          {/* Navigation Buttons */}
          {currentStep < 4 && (
            <div className="px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row justify-between gap-3 sm:gap-0">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={currentStep === 1}
                className="w-full sm:w-auto"
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                이전
              </Button>
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                <Button variant="outline" className="w-full sm:w-auto">
                  <Save className="h-4 w-4 mr-2" />
                  임시저장
                </Button>
                <Button
                  onClick={handleNext}
                  disabled={generateRecommendation.isPending}
                  className="w-full sm:w-auto"
                >
                  {generateRecommendation.isPending ? "추천 생성 중..." : currentStep === 3 ? "추천 생성" : "다음"}
                  {!generateRecommendation.isPending && <ChevronRight className="h-4 w-4 ml-2" />}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}