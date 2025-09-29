import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { 
  Wrench, 
  ClipboardCheck, 
  Activity, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  DollarSign,
  Gauge,
  BarChart3,
  ThermometerSun,
  Droplets,
  AlertCircle
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { 
  type EngineTestRequest, 
  type EngineTestPlan, 
  type EngineTestResult, 
  type TestReadings,
  type WearAssessment,
  engineTestRequestSchema,
  engineTestResultSchema
} from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { getManufacturers, getModels, getVehicleYears } from "@/data/vehicle-database";
import { useLocation } from "wouter";

const EngineTestPage = () => {
  const [activeTab, setActiveTab] = useState("test-methods");
  const [testRequest, setTestRequest] = useState<Partial<EngineTestRequest>>({
    vehicleInfo: {
      manufacturer: "",
      model: "",
      year: "",
      engineType: "gasoline",
      mileageRange: "medium",
      hasTurbo: false
    },
    odometerKm: 0,
    symptoms: [],
    equipment: {
      "OBD2 스캐너": false,
      "압축 게이지": false,
      "누설 검사기": false,
      "오일압력 게이지": false,
      "보어스코프": false,
      "오일분석 키트": false
    },
    budgetLevel: "standard",
    timeAvailable: "2-4시간" as "2-4시간",
    cylinderCount: 4 // 기본값 4기통
  });
  const [testPlan, setTestPlan] = useState<EngineTestPlan | null>(null);
  const [testResults, setTestResults] = useState<Partial<TestReadings>>({});
  const [wearAssessment, setWearAssessment] = useState<WearAssessment | null>(null);
  
  // 차량 데이터베이스 관리
  const manufacturers = getManufacturers();
  const selectedManufacturer = testRequest.vehicleInfo?.manufacturer || "";
  const selectedModel = testRequest.vehicleInfo?.model || "";
  const models = selectedManufacturer ? getModels(selectedManufacturer) : [];
  const years = selectedManufacturer && selectedModel ? getVehicleYears(selectedManufacturer, selectedModel) : [];
  
  
  const { toast } = useToast();
  const [, navigate] = useLocation();

  // 테스트 방법 생성 API 호출
  const generateTestMethods = useMutation({
    mutationFn: async (request: EngineTestRequest) => {
      console.log('테스트 방법 요청:', request);
      const response = await apiRequest('POST', '/api/engine-test/methods', request);
      return await response.json();
    },
    onSuccess: (data: any) => {
      console.log('테스트 방법 응답:', data);
      setTestPlan(data);
      toast({ 
        title: "테스트 방법 생성 완료", 
        description: `${data.steps?.length || 0}개의 테스트 단계가 준비되었습니다.`
      });
      setActiveTab("test-plan");
    },
    onError: (error) => {
      console.error('테스트 방법 생성 실패:', error);
      toast({ 
        title: "테스트 방법 생성 실패", 
        description: "다시 시도해주세요.",
        variant: "destructive"
      });
    }
  });

  // 테스트 결과 제출 API 호출
  const submitTestResults = useMutation({
    mutationFn: async (result: EngineTestResult) => {
      console.log('테스트 결과 제출:', result);
      const response = await apiRequest('POST', '/api/engine-test/results', result);
      return await response.json();
    },
    onSuccess: (data: any) => {
      console.log('테스트 결과 응답:', data);
      setWearAssessment(data.wearAssessment);
      toast({ 
        title: "테스트 결과 분석 완료", 
        description: `엔진 마모도: ${data.wearAssessment?.wearScore || 0}점`
      });
      setActiveTab("wear-analysis");
    },
    onError: (error) => {
      console.error('테스트 결과 제출 실패:', error);
      toast({ 
        title: "테스트 결과 제출 실패", 
        description: "다시 시도해주세요.",
        variant: "destructive"
      });
    }
  });

  const handleGenerateTestMethods = () => {
    try {
      if (!testRequest.vehicleInfo?.manufacturer || !testRequest.vehicleInfo?.model) {
        toast({
          title: "차량 정보 입력 필요",
          description: "제조사와 모델을 입력해주세요.",
          variant: "destructive"
        });
        return;
      }

      const validatedRequest = engineTestRequestSchema.parse(testRequest);
      generateTestMethods.mutate(validatedRequest);
    } catch (error) {
      console.error('유효성 검사 실패:', error);
      toast({
        title: "입력 정보 확인",
        description: "모든 필수 정보를 정확히 입력해주세요.",
        variant: "destructive"
      });
    }
  };

  const handleViewOilRecommendations = () => {
    // 엔진 테스트 결과를 오일 추천 시스템으로 전달
    const vehicleData = {
      manufacturer: testRequest.vehicleInfo?.manufacturer || '',
      model: testRequest.vehicleInfo?.model || '',
      year: testRequest.vehicleInfo?.year || '',
      engineType: testRequest.vehicleInfo?.engineType || '',
      mileageRange: testRequest.vehicleInfo?.mileageRange || 'high',
      wearScore: wearAssessment?.wearScore?.toString() || '0',
      wearLevel: wearAssessment?.wearLevel || 'low',
      cylindersAtRisk: wearAssessment?.cylindersAtRisk?.join(',') || ''
    };
    
    // URL 파라미터로 차량 정보와 마모 분석 결과 전달
    const params = new URLSearchParams(vehicleData);
    navigate(`/?${params.toString()}`);
  };

  const handleSubmitResults = () => {
    try {
      const vehicleKey = `${testRequest.vehicleInfo?.manufacturer}-${testRequest.vehicleInfo?.model}-${testRequest.vehicleInfo?.year}-${testRequest.vehicleInfo?.engineType}`;
      
      const resultData: EngineTestResult = {
        vehicleKey,
        odometerKm: testRequest.odometerKm || 0,
        testDate: new Date().toISOString(),
        readings: testResults as TestReadings
      };

      const validatedResult = engineTestResultSchema.parse(resultData);
      submitTestResults.mutate(validatedResult);
    } catch (error) {
      console.error('결과 제출 유효성 검사 실패:', error);
      toast({
        title: "테스트 결과 확인",
        description: "모든 테스트 결과를 정확히 입력해주세요.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-blue-900" data-testid="page-engine-test">
      <div className="container mx-auto p-4 space-y-8">
        <div className="text-center space-y-4 py-8">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 rounded-full shadow-lg">
              <Activity className="w-12 h-12 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            엔진 테스트 및 마모 분석
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            🔬 AI 기반 맞춤형 엔진 진단으로 정확한 마모 상태를 측정하고 최적의 오일을 추천받으세요
          </p>
          <div className="flex justify-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              실시간 AI 분석
            </span>
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              전문 진단 시스템
            </span>
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
              맞춤형 추천
            </span>
          </div>
        </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-white dark:bg-gray-800 shadow-lg rounded-xl p-2 border-0">
          <TabsTrigger 
            value="test-methods" 
            data-testid="tab-test-methods"
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white rounded-lg transition-all duration-300 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <Wrench className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">차량 정보</span>
            <span className="sm:hidden">차량</span>
          </TabsTrigger>
          <TabsTrigger 
            value="test-results" 
            data-testid="tab-test-results"
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-500 data-[state=active]:to-red-500 data-[state=active]:text-white rounded-lg transition-all duration-300 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <Activity className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">진단 데이터 입력</span>
            <span className="sm:hidden">진단</span>
          </TabsTrigger>
          <TabsTrigger 
            value="wear-analysis" 
            disabled={!wearAssessment} 
            data-testid="tab-wear-analysis"
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white rounded-lg transition-all duration-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
          >
            <TrendingUp className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">AI 분석 결과</span>
            <span className="sm:hidden">AI 분석</span>
          </TabsTrigger>
        </TabsList>

        {/* 측정 데이터 입력 탭 */}
        <TabsContent value="test-methods" className="space-y-6">
          <Card className="bg-gradient-to-br from-white via-blue-50 to-indigo-50 dark:from-gray-800 dark:via-gray-700 dark:to-blue-900 border-0 shadow-xl">
            <CardHeader className="pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <div className="bg-gradient-to-r from-blue-500 to-indigo-500 p-2 rounded-lg">
                      <Wrench className="w-6 h-6 text-white" />
                    </div>
                    <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      차량 정보 및 테스트 조건
                    </span>
                  </CardTitle>
                  <CardDescription className="mt-2 text-lg">
                    🚗 차량 정보를 입력하고 진단장비로 측정한 데이터를 입력하면 AI가 엔진 상태를 분석합니다
                  </CardDescription>
                </div>
                <div className="hidden lg:block">
                  <div className="bg-gradient-to-r from-green-400 to-blue-500 p-3 rounded-full animate-pulse">
                    <div className="w-6 h-6 bg-white rounded-full opacity-80"></div>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 차량 정보 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="manufacturer">제조사</Label>
                    <Select
                    value={testRequest.vehicleInfo?.manufacturer || ""}
                    onValueChange={(value) => {
                      setTestRequest(prev => ({
                        ...prev,
                        vehicleInfo: { 
                          manufacturer: value,
                          model: "", // 제조사 변경시 모델 초기화
                          year: "",   // 제조사 변경시 연도 초기화
                          engineType: prev.vehicleInfo?.engineType || "gasoline",
                          mileageRange: prev.vehicleInfo?.mileageRange || "medium",
                          hasTurbo: prev.vehicleInfo?.hasTurbo || false,
                          currentOil: prev.vehicleInfo?.currentOil || ""
                        }
                      }));
                    }}
                  >
                    <SelectTrigger data-testid="select-manufacturer">
                      <SelectValue placeholder="제조사를 선택하세요" />
                    </SelectTrigger>
                    <SelectContent>
                      {manufacturers.map((manufacturer) => (
                        <SelectItem key={manufacturer} value={manufacturer}>
                          {manufacturer}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="model">모델</Label>
                  <Select
                    value={testRequest.vehicleInfo?.model || ""}
                    onValueChange={(value) => {
                      setTestRequest(prev => ({
                        ...prev,
                        vehicleInfo: { 
                          manufacturer: prev.vehicleInfo?.manufacturer || "",
                          model: value,
                          year: "", // 모델 변경시 연도 초기화
                          engineType: prev.vehicleInfo?.engineType || "gasoline",
                          mileageRange: prev.vehicleInfo?.mileageRange || "medium",
                          hasTurbo: prev.vehicleInfo?.hasTurbo || false,
                          currentOil: prev.vehicleInfo?.currentOil || ""
                        }
                      }));
                    }}
                    disabled={!selectedManufacturer}
                  >
                    <SelectTrigger data-testid="select-model">
                      <SelectValue placeholder={selectedManufacturer ? "모델을 선택하세요" : "먼저 제조사를 선택하세요"} />
                    </SelectTrigger>
                    <SelectContent>
                      {models.map((model) => (
                        <SelectItem key={model} value={model}>
                          {model}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">연식</Label>
                  <Select
                    value={testRequest.vehicleInfo?.year || ""}
                    onValueChange={(value) => {
                      setTestRequest(prev => ({
                        ...prev,
                        vehicleInfo: { 
                          manufacturer: prev.vehicleInfo?.manufacturer || "",
                          model: prev.vehicleInfo?.model || "",
                          year: value,
                          engineType: prev.vehicleInfo?.engineType || "gasoline",
                          mileageRange: prev.vehicleInfo?.mileageRange || "medium",
                          hasTurbo: prev.vehicleInfo?.hasTurbo || false,
                          currentOil: prev.vehicleInfo?.currentOil || ""
                        }
                      }));
                    }}
                    disabled={!selectedManufacturer || !selectedModel}
                  >
                    <SelectTrigger data-testid="select-year">
                      <SelectValue placeholder={
                        !selectedManufacturer ? "먼저 제조사를 선택하세요" :
                        !selectedModel ? "먼저 모델을 선택하세요" :
                        "연식을 선택하세요"
                      } />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((year: number) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}년
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="engineType">엔진 타입</Label>
                  <Select 
                    value={testRequest.vehicleInfo?.engineType || "gasoline"}
                    onValueChange={(value) => setTestRequest(prev => ({
                      ...prev,
                      vehicleInfo: { ...prev.vehicleInfo!, engineType: value as "gasoline" | "diesel" | "hybrid" | "electric" }
                    }))}
                  >
                    <SelectTrigger data-testid="select-engine-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gasoline">가솔린</SelectItem>
                      <SelectItem value="diesel">디젤</SelectItem>
                      <SelectItem value="hybrid">하이브리드</SelectItem>
                      <SelectItem value="electric">전기</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cylinderCount">🔧 기통 수</Label>
                  <Select 
                    value={testRequest.cylinderCount?.toString() || "4"}
                    onValueChange={(value) => setTestRequest(prev => ({
                      ...prev,
                      cylinderCount: parseInt(value)
                    }))}
                  >
                    <SelectTrigger data-testid="select-cylinder-count">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2">2기통</SelectItem>
                      <SelectItem value="3">3기통</SelectItem>
                      <SelectItem value="4">4기통</SelectItem>
                      <SelectItem value="5">5기통</SelectItem>
                      <SelectItem value="6">6기통</SelectItem>
                      <SelectItem value="8">8기통</SelectItem>
                      <SelectItem value="10">10기통</SelectItem>
                      <SelectItem value="12">12기통</SelectItem>
                      <SelectItem value="16">16기통</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mileageRange">주행거리 범위</Label>
                  <Select 
                    value={testRequest.vehicleInfo?.mileageRange || ""}
                    onValueChange={(value) => setTestRequest(prev => ({
                      ...prev,
                      vehicleInfo: { ...prev.vehicleInfo!, mileageRange: value }
                    }))}
                  >
                    <SelectTrigger data-testid="select-mileage-range">
                      <SelectValue placeholder="주행거리 범위 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">5만km 이하</SelectItem>
                      <SelectItem value="medium">5-10만km</SelectItem>
                      <SelectItem value="high">10-20만km</SelectItem>
                      <SelectItem value="very-high">20만km 이상</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="odometer">현재 주행거리 (km)</Label>
                  <Input
                    id="odometer"
                    type="number"
                    placeholder="50000"
                    value={testRequest.odometerKm || ""}
                    onChange={(e) => setTestRequest(prev => ({
                      ...prev,
                      odometerKm: parseInt(e.target.value) || 0
                    }))}
                    data-testid="input-odometer"
                  />
                </div>
              </div>

              {/* 터보 엔진 여부 */}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="hasTurbo"
                  checked={testRequest.vehicleInfo?.hasTurbo || false}
                  onCheckedChange={(checked) => setTestRequest(prev => ({
                    ...prev,
                    vehicleInfo: { ...prev.vehicleInfo!, hasTurbo: !!checked }
                  }))}
                  data-testid="checkbox-turbo"
                />
                <Label htmlFor="hasTurbo" className="text-sm font-medium">
                  터보 엔진
                </Label>
              </div>

              <Separator className="my-6" />
              
              {/* 🔧 기통 수 선택 */}
              <div className="space-y-4">
                <Label className="text-base font-medium">기통 수 선택</Label>
                <Select
                  value={testRequest.cylinderCount?.toString() || "4"}
                  onValueChange={(value) => setTestRequest(prev => ({
                    ...prev,
                    cylinderCount: parseInt(value)
                  }))}
                >
                  <SelectTrigger data-testid="select-cylinder-count">
                    <SelectValue placeholder="기통 수를 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 10 }, (_, i) => i + 3).map((count) => (
                      <SelectItem key={count} value={count.toString()}>
                        {count}기통
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button 
                onClick={() => setActiveTab("test-results")}
                className="w-full"
                data-testid="button-go-to-measurement"
              >
                📊 측정 데이터 입력하기
              </Button>
            </CardContent>
          </Card>
        </TabsContent>


        {/* 테스트 결과 입력 탭 */}
        <TabsContent value="test-results" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                테스트 결과 입력
              </CardTitle>
              <CardDescription>
                각 테스트의 측정 결과를 입력하면 정확한 마모 분석을 제공합니다
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 압축비 테스트 */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Gauge className="w-4 h-4" />
                  <Label className="text-base font-medium">압축비 테스트 (PSI)</Label>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Array.from({ length: testRequest.cylinderCount || 4 }, (_, i) => i + 1).map((cylinder) => (
                    <div key={cylinder} className="space-y-2">
                      <Label htmlFor={`compression-${cylinder}`}>실린더 {cylinder}</Label>
                      <Input
                        id={`compression-${cylinder}`}
                        type="number"
                        placeholder="150"
                        onChange={(e) => {
                          const compressions = testResults.compressionPsi || [];
                          compressions[cylinder - 1] = parseInt(e.target.value) || 0;
                          setTestResults(prev => ({ ...prev, compressionPsi: compressions }));
                        }}
                        data-testid={`input-compression-${cylinder}`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* 누설 검사 */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Droplets className="w-4 h-4" />
                  <Label className="text-base font-medium">누설 검사 (%)</Label>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Array.from({ length: testRequest.cylinderCount || 4 }, (_, i) => i + 1).map((cylinder) => (
                    <div key={cylinder} className="space-y-2">
                      <Label htmlFor={`leakdown-${cylinder}`}>실린더 {cylinder}</Label>
                      <Input
                        id={`leakdown-${cylinder}`}
                        type="number"
                        placeholder="5"
                        max="100"
                        onChange={(e) => {
                          const leakdowns = testResults.leakDownPct || [];
                          leakdowns[cylinder - 1] = parseInt(e.target.value) || 0;
                          setTestResults(prev => ({ ...prev, leakDownPct: leakdowns }));
                        }}
                        data-testid={`input-leakdown-${cylinder}`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* UOA 분석 */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  <Label className="text-base font-medium">오일 분석 (UOA) - ppm</Label>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="uoa-fe">철 (Fe)</Label>
                    <Input
                      id="uoa-fe"
                      type="number"
                      placeholder="25"
                      onChange={(e) => setTestResults(prev => ({
                        ...prev,
                        uoa: { ...prev.uoa, Fe: parseInt(e.target.value) || 0 }
                      }))}
                      data-testid="input-uoa-fe"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="uoa-cu">구리 (Cu)</Label>
                    <Input
                      id="uoa-cu"
                      type="number"
                      placeholder="15"
                      onChange={(e) => setTestResults(prev => ({
                        ...prev,
                        uoa: { ...prev.uoa, Cu: parseInt(e.target.value) || 0 }
                      }))}
                      data-testid="input-uoa-cu"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="uoa-fuel">연료 희석 (%)</Label>
                    <Input
                      id="uoa-fuel"
                      type="number"
                      placeholder="3"
                      max="20"
                      onChange={(e) => setTestResults(prev => ({
                        ...prev,
                        uoa: { ...prev.uoa, fuelPct: parseFloat(e.target.value) || 0 }
                      }))}
                      data-testid="input-uoa-fuel"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="uoa-water">수분 (%)</Label>
                    <Input
                      id="uoa-water"
                      type="number"
                      placeholder="0.5"
                      max="10"
                      onChange={(e) => setTestResults(prev => ({
                        ...prev,
                        uoa: { ...prev.uoa, waterPct: parseFloat(e.target.value) || 0 }
                      }))}
                      data-testid="input-uoa-water"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* 오일 압력 */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <ThermometerSun className="w-4 h-4" />
                  <Label className="text-base font-medium">오일 압력 (PSI)</Label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="oil-pressure-idle">아이들 시 (핫)</Label>
                    <Input
                      id="oil-pressure-idle"
                      type="number"
                      placeholder="15"
                      onChange={(e) => setTestResults(prev => ({
                        ...prev,
                        oilPressureHotIdle: parseInt(e.target.value) || 0
                      }))}
                      data-testid="input-oil-pressure-idle"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="oil-pressure-rpm">2000 RPM 시</Label>
                    <Input
                      id="oil-pressure-rpm"
                      type="number"
                      placeholder="40"
                      onChange={(e) => setTestResults(prev => ({
                        ...prev,
                        oilPressure2000Rpm: parseInt(e.target.value) || 0
                      }))}
                      data-testid="input-oil-pressure-rpm"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* 블로우 바이 */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  <Label className="text-base font-medium">블로우 바이 상태</Label>
                </div>
                <Select 
                  value={testResults.blowBy || ""}
                  onValueChange={(value) => setTestResults(prev => ({
                    ...prev,
                    blowBy: value as "none" | "low" | "medium" | "high"
                  }))}
                >
                  <SelectTrigger data-testid="select-blow-by">
                    <SelectValue placeholder="블로우 바이 수준 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">없음</SelectItem>
                    <SelectItem value="low">낮음</SelectItem>
                    <SelectItem value="medium">보통</SelectItem>
                    <SelectItem value="high">높음</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-center pt-4">
                <Button 
                  onClick={handleSubmitResults}
                  disabled={submitTestResults.isPending}
                  className="w-full"
                  data-testid="button-submit-results"
                >
                  {submitTestResults.isPending ? "분석 중..." : "테스트 결과 분석하기"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 마모 분석 탭 */}
        <TabsContent value="wear-analysis" className="space-y-6">
          {wearAssessment && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    엔진 마모 분석 결과
                  </CardTitle>
                  <CardDescription>
                    측정 데이터를 기반으로 한 정확한 엔진 상태 평가
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* 마모 점수 */}
                  <div className="text-center space-y-4">
                    <div className="inline-flex items-center justify-center w-32 h-32 rounded-full border-8 border-gray-200 dark:border-gray-700 relative">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-gray-900 dark:text-white">
                          {wearAssessment.wearScore}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">점</div>
                      </div>
                      <div 
                        className="absolute inset-0 rounded-full border-8 border-transparent"
                        style={{
                          background: `conic-gradient(
                            ${wearAssessment.wearScore > 70 ? '#ef4444' : 
                              wearAssessment.wearScore > 40 ? '#f59e0b' : '#22c55e'} 
                            ${(wearAssessment.wearScore / 100) * 360}deg, 
                            transparent 0deg
                          )`
                        }}
                      />
                    </div>
                    <div>
                      <Badge 
                        variant={wearAssessment.wearLevel === 'high' ? 'destructive' : 
                                wearAssessment.wearLevel === 'moderate' ? 'secondary' : 'default'}
                        className="text-lg px-4 py-2"
                      >
                        {wearAssessment.wearLevel === 'high' ? '높은 마모' : 
                         wearAssessment.wearLevel === 'moderate' ? '중간 마모' : '낮은 마모'}
                      </Badge>
                    </div>
                  </div>

                  <Separator />

                  {/* 엔진 블록 다이어그램 */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium flex items-center gap-2">
                      <Activity className="w-5 h-5" />
                      엔진 블록 상태 (기통별 분석)
                    </h3>
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-lg p-6">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {Array.from({ length: testRequest.cylinderCount || 4 }, (_, i) => {
                          const cylinder = i + 1;
                          const isAtRisk = wearAssessment.cylindersAtRisk?.includes(cylinder);
                          const compressionValue = (testResults.compressionPsi && testResults.compressionPsi[i]) || 0;
                          const leakValue = (testResults.leakDownPct && testResults.leakDownPct[i]) || 0;
                          
                          return (
                            <div 
                              key={cylinder}
                              className={`relative rounded-lg p-4 border-2 transition-all duration-300 ${
                                isAtRisk 
                                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                                  : 'border-green-500 bg-green-50 dark:bg-green-900/20'
                              }`}
                              data-testid={`cylinder-status-${cylinder}`}
                            >
                              <div className="text-center space-y-2">
                                <div className={`w-16 h-20 mx-auto rounded-lg flex items-center justify-center text-white font-bold text-lg ${
                                  isAtRisk ? 'bg-red-500' : 'bg-green-500'
                                }`}>
                                  #{cylinder}
                                </div>
                                <div className="text-xs space-y-1">
                                  <div>압축: {compressionValue}PSI</div>
                                  <div>누설: {leakValue}%</div>
                                </div>
                                <Badge 
                                  variant={isAtRisk ? 'destructive' : 'default'}
                                  className="text-xs"
                                >
                                  {isAtRisk ? '위험' : '정상'}
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* 압축비 & 누설률 차트 */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium flex items-center gap-2">
                      <BarChart3 className="w-5 h-5" />
                      기통별 측정 데이터 분석
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* 압축비 차트 */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">압축비 (PSI)</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={Array.from({ length: testRequest.cylinderCount || 4 }, (_, i) => ({
                              cylinder: `#${i + 1}`,
                              value: (testResults.compressionPsi && testResults.compressionPsi[i]) || 0,
                              status: wearAssessment.cylindersAtRisk?.includes(i + 1) ? 'risk' : 'normal'
                            }))}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="cylinder" />
                              <YAxis />
                              <Tooltip 
                                formatter={(value) => [`${value} PSI`, '압축비']}
                                labelFormatter={(label) => `기통 ${label}`}
                              />
                              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                {Array.from({ length: testRequest.cylinderCount || 4 }, (_, i) => (
                                  <Cell 
                                    key={i} 
                                    fill={wearAssessment.cylindersAtRisk?.includes(i + 1) ? '#ef4444' : '#22c55e'} 
                                  />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>

                      {/* 누설률 차트 */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">누설률 (%)</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={Array.from({ length: testRequest.cylinderCount || 4 }, (_, i) => ({
                              cylinder: `#${i + 1}`,
                              value: (testResults.leakDownPct && testResults.leakDownPct[i]) || 0,
                              status: wearAssessment.cylindersAtRisk?.includes(i + 1) ? 'risk' : 'normal'
                            }))}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="cylinder" />
                              <YAxis />
                              <Tooltip 
                                formatter={(value) => [`${value}%`, '누설률']}
                                labelFormatter={(label) => `기통 ${label}`}
                              />
                              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                {Array.from({ length: testRequest.cylinderCount || 4 }, (_, i) => (
                                  <Cell 
                                    key={i} 
                                    fill={wearAssessment.cylindersAtRisk?.includes(i + 1) ? '#ef4444' : '#f59e0b'} 
                                  />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    </div>
                  </div>

                  <Separator />

                  {/* 종합 엔진 상태 방사형 차트 */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      종합 엔진 성능 분석
                    </h3>
                    <Card>
                      <CardContent className="pt-6">
                        <ResponsiveContainer width="100%" height={300}>
                          <RadarChart data={[
                            { 
                              factor: '압축성능', 
                              score: Math.max(0, 100 - (wearAssessment.wearScore || 0)),
                              fullMark: 100 
                            },
                            { 
                              factor: '밀폐성능', 
                              score: testResults.leakDownPct ? 
                                Math.max(0, 100 - (testResults.leakDownPct.reduce((a, b) => a + b, 0) / testResults.leakDownPct.length * 10)) : 85,
                              fullMark: 100 
                            },
                            { 
                              factor: '연소효율', 
                              score: 90, // 연소효율 기본값
                              fullMark: 100 
                            },
                            { 
                              factor: '오일상태', 
                              score: Math.max(0, 100 - (wearAssessment.wearScore || 0)),
                              fullMark: 100 
                            },
                            { 
                              factor: '신뢰도', 
                              score: wearAssessment.confidence || 85,
                              fullMark: 100 
                            }
                          ]}>
                            <PolarGrid />
                            <PolarAngleAxis dataKey="factor" className="text-sm" />
                            <PolarRadiusAxis domain={[0, 100]} tick={false} />
                            <Radar 
                              name="엔진 성능" 
                              dataKey="score" 
                              stroke="#3b82f6" 
                              fill="#3b82f6" 
                              fillOpacity={0.3}
                              strokeWidth={2}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                        <div className="text-center text-sm text-gray-600 dark:text-gray-400 mt-2">
                          각 영역별 100점 만점 기준 성능 평가
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Separator />

                  {/* 권장 조치 */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      권장 오일 및 조치사항
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card className="border-l-4 border-l-blue-500">
                        <CardContent className="pt-4">
                          <Label className="text-sm font-medium text-blue-700 dark:text-blue-300">권장 점도</Label>
                          <p className="text-lg font-bold">{wearAssessment.finalViscosityHint}</p>
                        </CardContent>
                      </Card>
                      <Card className="border-l-4 border-l-green-500">
                        <CardContent className="pt-4">
                          <Label className="text-sm font-medium text-green-700 dark:text-green-300">혼합비 권장</Label>
                          <p className="text-lg font-bold">{wearAssessment.recommendedMix}</p>
                        </CardContent>
                      </Card>
                    </div>
                    
                    {wearAssessment.intervalAdjustmentPct !== 0 && (
                      <Alert>
                        <Clock className="h-4 w-4" />
                        <AlertDescription>
                          <strong>교환주기 조정:</strong> 
                          {wearAssessment.intervalAdjustmentPct > 0 ? '연장' : '단축'} 
                          {Math.abs(wearAssessment.intervalAdjustmentPct)}%
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>

                  <Separator />

                  {/* 🔧 기통별 상세 분석 결과 */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium flex items-center gap-2">
                      🔧 기통별 상태 분석
                      <span className="text-sm font-normal text-gray-500">
                        ({testRequest.cylinderCount || 4}기통 엔진)
                      </span>
                    </h3>
                    
                    {/* 기통별 상태 그리드 */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Array.from({ length: testRequest.cylinderCount || 4 }, (_, i) => {
                        const cylinderNumber = i + 1;
                        const isAtRisk = wearAssessment.cylindersAtRisk?.includes(cylinderNumber) || false;
                        const compressionPsi = testResults.compressionPsi?.[i];
                        const leakDownPct = testResults.leakDownPct?.[i];
                        
                        return (
                          <Card 
                            key={cylinderNumber} 
                            className={`transition-all duration-300 ${
                              isAtRisk 
                                ? 'border-red-500 bg-red-50 dark:bg-red-900/20 shadow-lg' 
                                : 'border-green-200 bg-green-50 dark:bg-green-900/20'
                            }`}
                          >
                            <CardContent className="p-4 space-y-3">
                              {/* 기통 번호 헤더 */}
                              <div className="flex items-center justify-between">
                                <h4 className="font-bold text-lg">
                                  #{cylinderNumber}기통
                                </h4>
                                <div className={`w-4 h-4 rounded-full ${
                                  isAtRisk ? 'bg-red-500' : 'bg-green-500'
                                }`} />
                              </div>
                              
                              {/* 상태 표시 */}
                              <div className="text-center">
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                  isAtRisk 
                                    ? 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100' 
                                    : 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100'
                                }`}>
                                  {isAtRisk ? '⚠️ 주의 필요' : '✅ 정상'}
                                </span>
                              </div>
                              
                              {/* 측정값 표시 */}
                              <div className="space-y-2 text-sm">
                                {compressionPsi !== undefined && (
                                  <div className="flex justify-between">
                                    <span className="text-gray-600 dark:text-gray-400">압축비:</span>
                                    <span className={`font-medium ${
                                      compressionPsi < 120 ? 'text-red-600' : 'text-green-600'
                                    }`}>
                                      {compressionPsi} PSI
                                    </span>
                                  </div>
                                )}
                                
                                {leakDownPct !== undefined && (
                                  <div className="flex justify-between">
                                    <span className="text-gray-600 dark:text-gray-400">누설률:</span>
                                    <span className={`font-medium ${
                                      leakDownPct > 15 ? 'text-red-600' : 
                                      leakDownPct > 10 ? 'text-yellow-600' : 'text-green-600'
                                    }`}>
                                      {leakDownPct}%
                                    </span>
                                  </div>
                                )}
                                
                                {/* 기통별 상세 분석 데이터 표시 */}
                                {testResults.cylinderAnalysis && (
                                  <>
                                    {testResults.cylinderAnalysis.cylinderTemperatures?.[i] && (
                                      <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">온도:</span>
                                        <span className="font-medium">
                                          {testResults.cylinderAnalysis.cylinderTemperatures[i]}°C
                                        </span>
                                      </div>
                                    )}
                                    
                                    {testResults.cylinderAnalysis.cylinderVibration?.[i] && (
                                      <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">진동:</span>
                                        <span className={`font-medium ${
                                          testResults.cylinderAnalysis.cylinderVibration[i] > 70 ? 'text-red-600' : 'text-green-600'
                                        }`}>
                                          {testResults.cylinderAnalysis.cylinderVibration[i]}
                                        </span>
                                      </div>
                                    )}
                                    
                                    {testResults.cylinderAnalysis.cylinderCombustionQuality?.[i] && (
                                      <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">연소품질:</span>
                                        <span className={`font-medium ${
                                          testResults.cylinderAnalysis.cylinderCombustionQuality[i] === 'poor' ? 'text-red-600' :
                                          testResults.cylinderAnalysis.cylinderCombustionQuality[i] === 'fair' ? 'text-yellow-600' :
                                          'text-green-600'
                                        }`}>
                                          {testResults.cylinderAnalysis.cylinderCombustionQuality[i] === 'excellent' ? '우수' :
                                           testResults.cylinderAnalysis.cylinderCombustionQuality[i] === 'good' ? '양호' :
                                           testResults.cylinderAnalysis.cylinderCombustionQuality[i] === 'fair' ? '보통' : '불량'}
                                        </span>
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                    
                    {/* 위험 기통 요약 */}
                    {wearAssessment.cylindersAtRisk && wearAssessment.cylindersAtRisk.length > 0 && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>주의 필요 기통:</strong> {wearAssessment.cylindersAtRisk.join(', ')}번
                          <br />📋 해당 기통들에 대한 집중적인 모니터링과 정밀 점검이 필요합니다.
                          <br />🔧 권장사항: 압축비 재측정, 누설검사, 보어스코프 내부 점검
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>

                  {/* 추정 원인 */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">추정 마모 원인</h3>
                    <div className="space-y-2">
                      {wearAssessment.suspectedRootCauses.map((cause, index) => (
                        <div key={index} className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-orange-500 mt-2 flex-shrink-0" />
                          <p className="text-gray-700 dark:text-gray-300">{cause}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 신뢰도 */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label>분석 신뢰도</Label>
                      <span className="text-sm font-medium">{wearAssessment.confidence}%</span>
                    </div>
                    <Progress value={wearAssessment.confidence} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-center">
                <Button 
                  className="w-full" 
                  data-testid="button-view-recommendations"
                  onClick={handleViewOilRecommendations}
                >
                  🛢️ 맞춤형 오일 추천 받기
                </Button>
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
};

export default EngineTestPage;