import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Car, ChevronLeft, ChevronRight, Save, Info, MapPin, Clock, Thermometer } from "lucide-react";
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

  const generateRecommendation = useMutation({
    mutationFn: async (data: WizardData) => {
      const response = await apiRequest("POST", "/api/recommendations", data);
      return response.json();
    },
    onSuccess: (data) => {
      setRecommendationResult(data);
      setCurrentStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to generate recommendation. Please try again.",
        variant: "destructive",
      });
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
    defaultValues: {},
  });

  const manufacturers = getManufacturers();
  const selectedManufacturer = vehicleForm.watch("manufacturer");
  const selectedModel = vehicleForm.watch("model");
  const models = selectedManufacturer ? getModels(selectedManufacturer) : [];
  const years = selectedManufacturer && selectedModel ? getVehicleYears(selectedManufacturer, selectedModel) : [];

  const progress = (currentStep / 4) * 100;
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
                          defaultValue={field.value}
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
                        <Select onValueChange={(value) => { console.log("주행패턴:", value); field.onChange(value); }} value={field.value} defaultValue={field.value}>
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
                        <Select onValueChange={(value) => { console.log("교통체증:", value); field.onChange(value); }} value={field.value} defaultValue={field.value}>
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
                        <Select onValueChange={(value) => { console.log("고속도로:", value); field.onChange(value); }} value={field.value} defaultValue={field.value}>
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
                        <Select onValueChange={(value) => { console.log("단거리주행:", value); field.onChange(value); }} value={field.value} defaultValue={field.value}>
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
                        <Select onValueChange={(value) => { console.log("과격운전:", value); field.onChange(value); }} value={field.value} defaultValue={field.value}>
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
              <h2 className="text-2xl font-bold text-slate-800 mb-2">환경 요인</h2>
              <p className="text-slate-600">오일 성능에 영향을 주는 환경 조건들</p>
            </div>

            <Form {...environmentForm}>
              <form className="space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:gap-6">
                  <Controller
                    name="region"
                    control={environmentForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>기후 지역</FormLabel>
                        <Select 
                          onValueChange={(value) => { 
                            console.log("지역:", value); 
                            field.onChange(value); 
                          }} 
                          value={field.value}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="지역 선택">
                                {field.value ? (() => {
                                  const options = {
                                    'temperate': '온대 기후',
                                    'cold': '한랭 기후', 
                                    'hot': '고온 건조 기후',
                                    'tropical': '열대 습윤 기후',
                                    'variable': '사계절 변화 기후'
                                  };
                                  return options[field.value as keyof typeof options] || field.value;
                                })() : undefined}
                              </SelectValue>
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="temperate">온대 기후</SelectItem>
                            <SelectItem value="cold">한랭 기후</SelectItem>
                            <SelectItem value="hot">고온 건조 기후</SelectItem>
                            <SelectItem value="tropical">열대 습윤 기후</SelectItem>
                            <SelectItem value="variable">사계절 변화 기후</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="seasonalCharacteristics"
                    control={environmentForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>계절별 온도 범위</FormLabel>
                        <Select 
                          onValueChange={(value) => { 
                            console.log("계절별온도:", value); 
                            field.onChange(value); 
                          }} 
                          value={field.value}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="온도 범위 선택">
                                {field.value ? (() => {
                                  const options = {
                                    'mild': '온화함 (-10°C ~ 30°C)',
                                    'moderate': '보통 (-20°C ~ 35°C)',
                                    'extreme': '극한 (-30°C ~ 40°C+)',
                                    'hot': '고온 (10°C ~ 45°C+)'
                                  };
                                  return options[field.value as keyof typeof options] || field.value;
                                })() : undefined}
                              </SelectValue>
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="mild">온화함 (-10°C ~ 30°C)</SelectItem>
                            <SelectItem value="moderate">보통 (-20°C ~ 35°C)</SelectItem>
                            <SelectItem value="extreme">극한 (-30°C ~ 40°C+)</SelectItem>
                            <SelectItem value="hot">고온 (10°C ~ 45°C+)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="parkingEnvironment"
                    control={environmentForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>주차 환경</FormLabel>
                        <Select 
                          onValueChange={(value) => { 
                            console.log("주차환경:", value); 
                            field.onChange(value); 
                          }} 
                          value={field.value}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="주차 환경 선택">
                                {field.value ? (() => {
                                  const options = {
                                    'garage': '실내 차고지',
                                    'covered': '지붕 있는 주차장',
                                    'outdoor': '실외 주차장',
                                    'street': '노상 주차'
                                  };
                                  return options[field.value as keyof typeof options] || field.value;
                                })() : undefined}
                              </SelectValue>
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="garage">실내 차고지</SelectItem>
                            <SelectItem value="covered">지붕 있는 주차장</SelectItem>
                            <SelectItem value="outdoor">실외 주차장</SelectItem>
                            <SelectItem value="street">노상 주차</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="maintenanceInterval"
                    control={environmentForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>정비 주기 선호도</FormLabel>
                        <Select 
                          onValueChange={(value) => { 
                            console.log("정비주기:", value); 
                            field.onChange(value); 
                          }} 
                          value={field.value}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="정비 주기 선택">
                                {field.value ? (() => {
                                  const options = {
                                    'standard': '표준 (10,000-15,000 km)',
                                    'extended': '연장 (15,000-20,000 km)',
                                    'severe': '혹독한 조건 (5,000-10,000 km)',
                                    'manufacturer': '제조사 권장'
                                  };
                                  return options[field.value as keyof typeof options] || field.value;
                                })() : undefined}
                              </SelectValue>
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="standard">표준 (10,000-15,000 km)</SelectItem>
                            <SelectItem value="extended">연장 (15,000-20,000 km)</SelectItem>
                            <SelectItem value="severe">혹독한 조건 (5,000-10,000 km)</SelectItem>
                            <SelectItem value="manufacturer">제조사 권장</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="oilPreference"
                    control={environmentForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>오일 타입 선호도</FormLabel>
                        <Select 
                          onValueChange={(value) => { 
                            console.log("오일타입:", value); 
                            field.onChange(value); 
                          }} 
                          value={field.value}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="오일 타입 선택">
                                {field.value ? (() => {
                                  const options = {
                                    'conventional': '일반 오일',
                                    'synthetic-blend': '세미 합성 오일',
                                    'full-synthetic': '완전 합성 오일',
                                    'high-mileage': '고주행 오일'
                                  };
                                  return options[field.value as keyof typeof options] || field.value;
                                })() : undefined}
                              </SelectValue>
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="conventional">일반 오일</SelectItem>
                            <SelectItem value="synthetic-blend">세미 합성 오일</SelectItem>
                            <SelectItem value="full-synthetic">완전 합성 오일</SelectItem>
                            <SelectItem value="high-mileage">고주행 오일</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Controller
                    name="budgetLevel"
                    control={environmentForm.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>예산 수준</FormLabel>
                        <Select 
                          onValueChange={(value) => { 
                            console.log("예산수준:", value); 
                            field.onChange(value); 
                          }} 
                          value={field.value}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="예산 수준 선택">
                                {field.value ? (() => {
                                  const options = {
                                    'economy': '경제형',
                                    'standard': '표준형',
                                    'premium': '프리미엄',
                                    'no-limit': '고성능/예산 무관'
                                  };
                                  return options[field.value as keyof typeof options] || field.value;
                                })() : undefined}
                              </SelectValue>
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="economy">경제형</SelectItem>
                            <SelectItem value="standard">표준형</SelectItem>
                            <SelectItem value="premium">프리미엄</SelectItem>
                            <SelectItem value="no-limit">고성능/예산 무관</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </form>
            </Form>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
              <Card className="p-3 sm:p-4 bg-blue-50 border-blue-200 text-center">
                <div className="bg-blue-100 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                  <Thermometer className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1 text-sm sm:text-base">온도 범위</h3>
                <p className="text-xs text-slate-600">오일 점도 선택에 영향</p>
              </Card>
              <Card className="p-3 sm:p-4 bg-green-50 border-green-200 text-center">
                <div className="bg-green-100 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                  <Car className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1 text-sm sm:text-base">주차 환경</h3>
                <p className="text-xs text-slate-600">오일 열화 속도에 영향</p>
              </Card>
              <Card className="p-3 sm:p-4 bg-amber-50 border-amber-200 text-center">
                <div className="bg-amber-100 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3">
                  <Clock className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1 text-sm sm:text-base">정비 주기</h3>
                <p className="text-xs text-slate-600">서비스 주기 결정</p>
              </Card>
            </div>
          </div>
        );

      case 4:
        return <OilRecommendationResults recommendation={recommendationResult} onStartOver={handleStartOver} />;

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