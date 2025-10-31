import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Star, Download, Save, RotateCcw, Lightbulb, Brain, BarChart3, Info, Droplets, Thermometer, Settings, AlertTriangle, CheckCircle, AlertCircle } from "lucide-react";
import { getBrandLogo } from "@/data/brand-logos";
import { getOilCharacteristics } from "@/data/oil-characteristics";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import type { WearAssessment } from "@shared/schema";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface RecommendationData {
  recommendations: {
    primary: {
      viscosity: string;
      type: string;
      apiRating: string;
      aceaRating: string;
      brands: Array<{
        brand: string;
        product: string;
        price: string;
        rating: number;
        baseOil?: string;
        additives?: string;
        approvals?: string[];
      }>;
      manufacturerApproval?: string;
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
  };
}

interface AIAnalysisData {
  primaryRecommendation: {
    viscosity: string;
    confidence: number;
    reasoning: string;
  };
  uoaAnalysis?: {
    mileageRange: string;
    wearAnalysis: string;
    mixingRatio: string;
    finalViscosity: string;
    maintenanceInterval: string;
    corrections: string;
  };
  wearMetalTable?: Array<{
    mileageRange: string;
    wearTrend: string;
    mixingRatio: string;
    finalViscosity: string;
    interval: string;
    notes: string;
  }>;
  brandRanking: Array<{
    brand: string;
    rank: number;
    reasoning: string;
  }>;
  maintenanceTips: string[];
  warnings?: string[];
  aiConfidence: number;
}

interface OilRecommendationResultsProps {
  recommendation: RecommendationData | null;
  onStartOver: () => void;
  wizardData?: any; // 추천 생성에 사용된 원본 데이터
}

export function OilRecommendationResults({ recommendation, onStartOver, wizardData }: OilRecommendationResultsProps) {
  const [, setLocation] = useLocation();
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showTechnicalSpecs, setShowTechnicalSpecs] = useState(false);
  const [selectedOil, setSelectedOil] = useState<any>(null);
  
  // 엔진 테스트 결과가 있는지 확인
  const wearAssessment = wizardData?.wearAssessment as WearAssessment | undefined;

  if (!recommendation) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-600">추천 데이터가 없습니다.</p>
      </div>
    );
  }

  const { primary, alternatives, reasoning } = recommendation.recommendations;

  // 오일 특성에서 기술 수치 가져오기
  const oilSpecs = getOilCharacteristics(primary.viscosity);

  const handleAIAnalysis = async () => {
    if (!wizardData || isAnalyzing) return;
    
    setIsAnalyzing(true);
    try {
      // AI 분석을 위한 데이터 준비
      const aiRequest = {
        vehicleInfo: wizardData.vehicleInfo,
        drivingConditions: wizardData.drivingConditions,
        environmentalFactors: wizardData.environmentalFactors,
        candidateOils: [{
          viscosity: primary.viscosity,
          brands: primary.brands.map(brand => ({
            brand: brand.brand,
            product: brand.product,
            price: brand.price,
            baseOil: brand.baseOil,
            additives: brand.additives,
            approvals: brand.approvals
          }))
        }]
      };

      const response = await apiRequest("POST", "/api/ai-analysis", aiRequest);
      const result = await response.json();
      
      if (result.success) {
        setAiAnalysis(result.analysis);
      } else {
        console.error('AI 분석 실패:', result.message);
      }
    } catch (error) {
      console.error('AI 분석 요청 실패:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!recommendation) {
      console.error('추천 데이터가 없습니다.');
      return;
    }

    try {
      // 보고서용 HTML 요소 생성
      const reportElement = document.createElement('div');
      reportElement.style.width = '800px';
      reportElement.style.padding = '40px';
      reportElement.style.fontFamily = 'system-ui, -apple-system, sans-serif';
      reportElement.style.backgroundColor = 'white';
      reportElement.style.color = 'black';
      reportElement.style.fontSize = '14px';
      reportElement.style.lineHeight = '1.6';

      const currentDate = new Date().toLocaleDateString('ko-KR');
      const primary = recommendation.recommendations.primary;

      reportElement.innerHTML = `
        <div style="text-align: center; margin-bottom: 40px;">
          <h1 style="font-size: 28px; margin: 0 0 10px 0; color: #1e40af;">차량 엔진오일 추천 보고서</h1>
          <p style="margin: 0; color: #666;">생성일: ${currentDate}</p>
        </div>

        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 20px; color: #1e40af; border-bottom: 2px solid #1e40af; padding-bottom: 5px;">1. 차량 정보</h2>
          <div style="margin-left: 20px; margin-top: 15px;">
            ${wizardData?.vehicleInfo ? `
              <p><strong>제조사:</strong> ${wizardData.vehicleInfo.manufacturer}</p>
              <p><strong>모델:</strong> ${wizardData.vehicleInfo.model}</p>
              <p><strong>연식:</strong> ${wizardData.vehicleInfo.year}</p>
              <p><strong>엔진 타입:</strong> ${wizardData.vehicleInfo.engineType === 'gasoline' ? '가솔린' : '디젤'}</p>
              <p><strong>터보차저:</strong> ${wizardData.vehicleInfo.hasTurbo ? '있음' : '없음'}</p>
            ` : ''}
          </div>
        </div>

        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 20px; color: #1e40af; border-bottom: 2px solid #1e40af; padding-bottom: 5px;">2. 주 추천 오일</h2>
          <div style="margin-left: 20px; margin-top: 15px;">
            <p><strong>점도:</strong> ${primary.viscosity}</p>
            <p><strong>타입:</strong> ${primary.type}</p>
            <p><strong>API 등급:</strong> ${primary.apiRating}</p>
            <p><strong>ACEA 등급:</strong> ${primary.aceaRating}</p>
            ${primary.manufacturerApproval ? `<p><strong>제조사 승인:</strong> ${primary.manufacturerApproval}</p>` : ''}
            <p><strong>교환 주기:</strong> ${primary.drainInterval}</p>
            <p><strong>예상 비용:</strong> ${primary.estimatedCost}</p>
            <p><strong>적합도:</strong> ${primary.matchPercentage}%</p>
          </div>

          <h3 style="font-size: 16px; color: #1e40af; margin-top: 25px; margin-bottom: 10px;">추천 브랜드</h3>
          <div style="margin-left: 20px;">
            ${primary.brands.slice(0, 5).map((brand: any, index: number) => {
              const stars = '★'.repeat(Math.floor(brand.rating)) + '☆'.repeat(5 - Math.floor(brand.rating));
              return `<p>${index + 1}. ${brand.brand} ${brand.product} (${stars})</p>`;
            }).join('')}
          </div>
        </div>

        ${recommendation.recommendations.alternatives.length > 0 ? `
          <div style="margin-bottom: 30px;">
            <h2 style="font-size: 20px; color: #1e40af; border-bottom: 2px solid #1e40af; padding-bottom: 5px;">3. 대안 추천</h2>
            <div style="margin-left: 20px; margin-top: 15px;">
              ${recommendation.recommendations.alternatives.map((alt: any, index: number) => `
                <div style="margin-bottom: 15px; padding: 10px; border-left: 3px solid #60a5fa; background: #f8fafc;">
                  <h4 style="margin: 0 0 5px 0;">${index + 1}. ${alt.type}</h4>
                  <p style="margin: 2px 0;"><strong>점도:</strong> ${alt.viscosity}</p>
                  <p style="margin: 2px 0;"><strong>타입:</strong> ${alt.oilType}</p>
                  <p style="margin: 2px 0;"><strong>교환주기:</strong> ${alt.interval}</p>
                  <p style="margin: 2px 0;"><strong>예상비용:</strong> ${alt.estimatedCost}</p>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 20px; color: #1e40af; border-bottom: 2px solid #1e40af; padding-bottom: 5px;">4. 추천 이유</h2>
          
          <h3 style="font-size: 16px; color: #1e40af; margin-top: 25px; margin-bottom: 10px;">차량 특성</h3>
          <div style="margin-left: 20px;">
            ${recommendation.recommendations.reasoning.vehicleFactors.map((factor: string) => 
              `<p style="margin: 8px 0;">• ${factor}</p>`
            ).join('')}
          </div>

          <h3 style="font-size: 16px; color: #1e40af; margin-top: 25px; margin-bottom: 10px;">주행 조건</h3>
          <div style="margin-left: 20px;">
            ${recommendation.recommendations.reasoning.drivingFactors.map((factor: string) => 
              `<p style="margin: 8px 0;">• ${factor}</p>`
            ).join('')}
          </div>
        </div>

        <div style="text-align: center; margin-top: 50px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #666; font-size: 12px;">
          이 보고서는 차량 엔진오일 추천 시스템에서 자동 생성되었습니다.
        </div>
      `;

      // 임시로 body에 추가
      document.body.appendChild(reportElement);

      // html2canvas로 이미지 생성
      const canvas = await html2canvas(reportElement, {
        width: 800,
        height: reportElement.scrollHeight,
        scale: 2,
        useCORS: true,
        allowTaint: true
      });

      // 임시 요소 제거
      document.body.removeChild(reportElement);

      // PDF 생성
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      // 첫 번째 페이지 추가
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // 추가 페이지들
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // PDF 다운로드
      const fileName = `엔진오일_추천보고서_${wizardData?.vehicleInfo?.manufacturer || ''}_${wizardData?.vehicleInfo?.model || ''}_${currentDate.replace(/\./g, '')}.pdf`;
      pdf.save(fileName);
      
      console.log('PDF 보고서가 성공적으로 생성되었습니다.');
      
    } catch (error) {
      console.error('PDF 생성 중 오류 발생:', error);
      alert('보고서 생성 중 오류가 발생했습니다. 다시 시도해주세요.');
    }
  };

  const handleSaveRecommendation = () => {
    // In a real implementation, this would save to user's account
    console.log("Saving recommendation...");
  };

  const handleEngineTest = () => {
    // 차량 정보를 엔진 테스트 페이지로 전달
    const vehicleInfo = wizardData?.vehicleInfo;
    if (vehicleInfo) {
      // URL 파라미터로 차량 정보 전달
      const params = new URLSearchParams({
        manufacturer: vehicleInfo.manufacturer || '',
        model: vehicleInfo.model || '',
        year: vehicleInfo.year || '',
        engineType: vehicleInfo.engineType || ''
      });
      setLocation(`/engine-test?${params.toString()}`);
    } else {
      setLocation('/engine-test');
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${i < rating ? "text-amber-400 fill-current" : "text-gray-300"}`}
      />
    ));
  };

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8">
      <div className="mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-800 mb-2">오일 추천 결과</h2>
        <p className="text-sm sm:text-base text-slate-600">차량 정보와 주행 조건을 바탕으로 한 맞춤형 추천입니다</p>
      </div>

      {/* Primary Recommendation */}
      <Card className="border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-blue-100/50">
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-start justify-between mb-3 sm:mb-4 flex-col sm:flex-row gap-2 sm:gap-0">
            <div className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-blue-600 p-2 sm:p-3 rounded-lg">
                <Star className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-800">최적 추천</h3>
                <p className="text-sm sm:text-base text-slate-600">차량과 조건에 가장 적합한 오일</p>
              </div>
            </div>
            <Badge className="bg-green-600 text-white text-sm self-start sm:self-auto">
              일치도 {primary.matchPercentage}%
            </Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            <Card>
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-slate-800 text-sm sm:text-base">오일 사양</h4>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowTechnicalSpecs(!showTechnicalSpecs)}
                    className="text-xs"
                  >
                    <BarChart3 className="w-3 h-3 mr-1" />
                    전문수치
                  </Button>
                </div>
                
                <div className="space-y-2 text-xs sm:text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">점도:</span>
                    <span className="font-medium">{primary.viscosity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">타입:</span>
                    <span className="font-medium">{primary.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">API 등급:</span>
                    <span className="font-medium">{primary.apiRating}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">ACEA 등급:</span>
                    <span className="font-medium">{primary.aceaRating}</span>
                  </div>
                  
                  {/* 전문 기술 수치 표시 */}
                  {showTechnicalSpecs && oilSpecs && '기술수치' in oilSpecs && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="text-xs font-semibold text-blue-800 mb-2">🔬 전문 기술 수치</div>
                      <div className="space-y-1 text-xs">
                        {oilSpecs.기술수치?.HTHS && (
                          <div className="flex justify-between">
                            <span className="text-blue-600">HTHS (고온유동성):</span>
                            <span className="font-medium text-blue-800">{oilSpecs.기술수치.HTHS}</span>
                          </div>
                        )}
                        {oilSpecs.기술수치?.TBN && (
                          <div className="flex justify-between">
                            <span className="text-blue-600">TBN (전염기가):</span>
                            <span className="font-medium text-blue-800">{oilSpecs.기술수치.TBN}</span>
                          </div>
                        )}
                        {oilSpecs.기술수치?.점도지수 && (
                          <div className="flex justify-between">
                            <span className="text-blue-600">점도지수:</span>
                            <span className="font-medium text-blue-800">{oilSpecs.기술수치.점도지수}</span>
                          </div>
                        )}
                        {oilSpecs.기술수치?.NOACK증발도 && (
                          <div className="flex justify-between">
                            <span className="text-blue-600">NOACK 증발도:</span>
                            <span className="font-medium text-blue-800">{oilSpecs.기술수치.NOACK증발도}</span>
                          </div>
                        )}
                        {oilSpecs.기술수치?.인화점 && (
                          <div className="flex justify-between">
                            <span className="text-blue-600">인화점:</span>
                            <span className="font-medium text-blue-800">{oilSpecs.기술수치.인화점}</span>
                          </div>
                        )}
                        {'산화안정성' in oilSpecs.기술수치 && oilSpecs.기술수치.산화안정성 && (
                          <div className="flex justify-between">
                            <span className="text-blue-600">산화안정성:</span>
                            <span className="font-medium text-blue-800">{oilSpecs.기술수치.산화안정성}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {primary.manufacturerApproval && (
                    <div className="space-y-1">
                      <span className="text-slate-600 text-xs">제조사 승인:</span>
                      <div className="font-medium text-blue-600 text-xs break-words leading-relaxed">
                        {primary.manufacturerApproval}
                      </div>
                    </div>
                  )}
                  {primary.viscosity.includes('디젤') && (
                    <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="text-xs text-yellow-800 leading-relaxed">
                        <strong>🔧 디젤 전용 오일:</strong><br />
                        HTHS ≥ 3.5로 DPF 시스템 보호
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3 sm:p-4">
                <h4 className="font-semibold text-slate-800 mb-2 text-sm sm:text-base">추천 브랜드</h4>
                <div className="space-y-2 sm:space-y-3">
                  {primary.brands.map((brand, index) => (
                    <Dialog key={index}>
                      <DialogTrigger asChild>
                        <div 
                          className="p-3 bg-gray-50 rounded-lg border cursor-pointer hover:bg-gray-100 transition-colors"
                          data-testid={`oil-brand-${brand.brand.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2 flex-1">
                              {(() => {
                                const LogoIcon = getBrandLogo(brand.brand);
                                return <LogoIcon className="w-5 h-5 text-slate-600" />;
                              })()}
                              <span className="text-sm font-medium text-slate-800">{brand.brand}</span>
                              <Info className="w-4 h-4 text-blue-500 ml-auto" />
                            </div>
                            <div className="flex ml-2">
                              {renderStars(brand.rating)}
                            </div>
                          </div>
                          <div className="text-xs text-slate-600 mb-2 break-words leading-relaxed">{brand.product}</div>
                          <div className="text-sm font-semibold text-green-600 mb-2">{brand.price}</div>
                          {brand.baseOil && (
                            <div className="text-xs text-purple-600 mb-1">
                              베이스오일: {brand.baseOil}
                            </div>
                          )}
                          {brand.additives && (
                            <div className="text-xs text-orange-600 mb-1">
                              첨가제: {brand.additives}
                            </div>
                          )}
                          {brand.approvals && brand.approvals.length > 0 && (
                            <div className="text-xs text-blue-600 break-words leading-relaxed">
                              승인: {brand.approvals.join(', ')}
                            </div>
                          )}
                          <div className="text-xs text-blue-500 mt-2 font-medium">
                            📋 상세 정보 보기
                          </div>
                        </div>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" aria-describedby="brand-description">
                        <DialogHeader>
                          <DialogTitle className="flex items-center gap-2">
                            {(() => {
                              const LogoIcon = getBrandLogo(brand.brand);
                              return <LogoIcon className="w-6 h-6 text-slate-600" />;
                            })()}
                            {brand.brand} - {brand.product}
                          </DialogTitle>
                          <div id="brand-description" className="sr-only">
                            {brand.brand} 오일 제품의 상세 기술 사양 및 정보
                          </div>
                        </DialogHeader>
                        
                        <div className="space-y-6 mt-4">
                          {/* 제품 사양 & 특징 헤더 */}
                          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 rounded-lg shadow-lg">
                            <h3 className="text-xl font-bold flex items-center gap-2">
                              <Settings className="w-6 h-6" />
                              제품 사양 & 특징
                            </h3>
                            <p className="text-blue-100 text-sm mt-1">상세한 오일 규격 및 성능 정보</p>
                          </div>

                          {/* 기본 정보 */}
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-3">
                              <div>
                                <h4 className="font-semibold text-slate-800 mb-2 flex items-center gap-2">
                                  <Droplets className="w-4 h-4 text-blue-600" />
                                  기본 정보
                                </h4>
                                <div className="space-y-2 text-sm">
                                  <div className="flex justify-between p-2 bg-blue-50 rounded">
                                    <span className="text-slate-600">브랜드:</span>
                                    <span className="font-medium">{brand.brand}</span>
                                  </div>
                                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                                    <span className="text-slate-600">제품명:</span>
                                    <span className="font-medium text-xs">{brand.product}</span>
                                  </div>
                                  <div className="flex justify-between p-2 bg-green-50 rounded">
                                    <span className="text-slate-600">가격:</span>
                                    <span className="font-medium text-green-600">{brand.price}</span>
                                  </div>
                                  <div className="flex justify-between p-2 bg-yellow-50 rounded">
                                    <span className="text-slate-600">평점:</span>
                                    <div className="flex">{renderStars(brand.rating)}</div>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            <div className="space-y-3">
                              <div>
                                <h4 className="font-semibold text-slate-800 mb-2 flex items-center gap-2">
                                  <Thermometer className="w-4 h-4 text-red-600" />
                                  오일 사양
                                </h4>
                                <div className="space-y-2 text-sm">
                                  <div className="flex justify-between p-2 bg-purple-50 rounded">
                                    <span className="text-slate-600">점도 등급:</span>
                                    <span className="font-medium text-purple-600">{primary.viscosity}</span>
                                  </div>
                                  <div className="flex justify-between p-2 bg-orange-50 rounded">
                                    <span className="text-slate-600">타입:</span>
                                    <span className="font-medium text-orange-600">{brand.baseOil || '완전 합성유'}</span>
                                  </div>
                                  <div className="flex justify-between p-2 bg-cyan-50 rounded">
                                    <span className="text-slate-600">ACEA:</span>
                                    <span className="font-medium text-cyan-600">{primary.aceaRating}</span>
                                  </div>
                                  <div className="flex justify-between p-2 bg-pink-50 rounded">
                                    <span className="text-slate-600">API:</span>
                                    <span className="font-medium text-pink-600">{primary.apiRating}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 고급 정보 */}
                          <div className="space-y-4">
                            {brand.additives && (
                              <div className="bg-gradient-to-r from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                                <h4 className="font-semibold text-purple-800 mb-2 flex items-center gap-2">
                                  <Brain className="w-4 h-4" />
                                  적용 기술
                                </h4>
                                <p className="text-sm text-purple-700">{brand.additives}</p>
                              </div>
                            )}

                            {brand.approvals && brand.approvals.length > 0 && (
                              <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 p-4 rounded-lg border border-yellow-200">
                                <h4 className="font-semibold text-yellow-800 mb-2 flex items-center gap-2">
                                  <Star className="w-4 h-4" />
                                  OEM 인증 / 권장
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {brand.approvals.map((approval, idx) => (
                                    <Badge key={idx} variant="secondary" className="bg-yellow-200 text-yellow-800">
                                      {approval}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* 전문 기술 수치 추가 */}
                            {((brand as any).기술수치 || (oilSpecs && '기술수치' in oilSpecs)) && (
                              <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                                <h4 className="font-semibold text-blue-800 mb-3 flex items-center gap-2">
                                  <BarChart3 className="w-4 h-4" />
                                  전문 기술 수치
                                </h4>
                                <div className="space-y-2 text-sm">
                                  {(() => {
                                    // 브랜드별 기술수치가 있으면 우선 사용, 없으면 카테고리 기본값 사용
                                    const techSpecs = (brand as any).기술수치 || (oilSpecs as any).기술수치;
                                    return (
                                      <>
                                        {techSpecs?.HTHS && (
                                          <div className="p-3 bg-white rounded-lg border-l-4 border-blue-500">
                                            <div className="flex justify-between items-center mb-1">
                                              <span className="font-medium text-slate-700">고온 보호 성능</span>
                                              <span className="text-xs text-blue-600 font-mono">{techSpecs.HTHS}</span>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                              {(() => {
                                                const hthsValue = parseFloat(techSpecs.HTHS);
                                                const baselineValue = 3.5; // DPF 보호 기준값
                                                if (hthsValue >= baselineValue) {
                                                  const difference = (hthsValue - baselineValue).toFixed(1);
                                                  const improvement = Math.round(((hthsValue - baselineValue) / baselineValue) * 100);
                                                  let grade = "";
                                                  let description = "";
                                                  
                                                  if (hthsValue >= 3.9) {
                                                    grade = "🏆 최고급 고온보호";
                                                    description = "- DPF 완벽보호";
                                                  } else if (hthsValue >= 3.7) {
                                                    grade = "⭐ 프리미엄 고온보호";
                                                    description = "- 터보엔진 안전";
                                                  } else if (hthsValue > baselineValue) {
                                                    grade = "🛡️ 강화된 고온보호";
                                                    description = "- DPF 안전";
                                                  } else {
                                                    return "🛡️ DPF 완벽 보호, 터보엔진 안전, 고속주행 적합";
                                                  }
                                                  
                                                  return (
                                                    <div>
                                                      <div className="font-medium">{grade}</div>
                                                      <div className="text-xs text-blue-500 mt-1">
                                                        기준 {baselineValue} → 이 제품 {hthsValue} (+{difference} 향상)
                                                      </div>
                                                      <div className="text-xs">{description}</div>
                                                    </div>
                                                  );
                                                } else {
                                                  return "⚠️ 연비 중시형, DPF 차량 부적합";
                                                }
                                              })()}
                                            </div>
                                          </div>
                                        )}
                                        {techSpecs?.TBN && (
                                          <div className="p-3 bg-white rounded-lg border-l-4 border-green-500">
                                            <div className="flex justify-between items-center mb-1">
                                              <span className="font-medium text-slate-700">산성 중화 능력</span>
                                              <span className="text-xs text-green-600 font-mono">{techSpecs.TBN}</span>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                              {(() => {
                                                const tbnValue = parseFloat(techSpecs.TBN);
                                                const baselineValue = 7.0; // 일반 디젤 오일 기준
                                                const difference = (tbnValue - baselineValue).toFixed(1);
                                                let grade = "";
                                                let description = "";
                                                
                                                if (tbnValue >= 9.0) {
                                                  grade = "🏆 최고급 중화능력";
                                                  description = "- 극한환경 장거리 운행 최적화";
                                                } else if (tbnValue >= 8.5) {
                                                  grade = "⭐ 프리미엄 중화능력";
                                                  description = "- 고급 엔진보호 및 오일수명 연장";
                                                } else if (tbnValue >= 8.0) {
                                                  grade = "🛡️ 강화된 중화능력";
                                                  description = "- 우수한 엔진보호 성능";
                                                } else {
                                                  return "🧪 엔진 내부 산성물질 중화, 오일 수명 연장, 부품 부식 방지";
                                                }
                                                
                                                return (
                                                  <div>
                                                    <div className="font-medium">{grade}</div>
                                                    <div className="text-xs text-green-500 mt-1">
                                                      기준 {baselineValue} → 이 제품 {tbnValue} (+{difference} 향상)
                                                    </div>
                                                    <div className="text-xs">{description}</div>
                                                  </div>
                                                );
                                              })()}
                                            </div>
                                          </div>
                                        )}
                                        {techSpecs?.점도지수 && (
                                          <div className="p-3 bg-white rounded-lg border-l-4 border-purple-500">
                                            <div className="flex justify-between items-center mb-1">
                                              <span className="font-medium text-slate-700">온도 안정성</span>
                                              <span className="text-xs text-purple-600 font-mono">{techSpecs.점도지수}</span>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                              {(() => {
                                                const viValue = parseInt(techSpecs.점도지수);
                                                const baselineValue = 150; // 일반적인 점도지수 기준
                                                const difference = viValue - baselineValue;
                                                let grade = "";
                                                let description = "";
                                                
                                                if (viValue >= 170) {
                                                  grade = "🏆 최고급 온도안정성";
                                                  description = "- 극한 날씨에도 완벽 성능 유지";
                                                } else if (viValue >= 165) {
                                                  grade = "⭐ 프리미엄 온도안정성";
                                                  description = "- 사계절 우수한 점도 일관성";
                                                } else if (viValue >= 160) {
                                                  grade = "🛡️ 강화된 온도안정성";
                                                  description = "- 안정적 사계절 성능";
                                                } else {
                                                  return "🌡️ 사계절 일정한 점도 유지, 겨울 시동성 + 여름 보호성능";
                                                }
                                                
                                                return (
                                                  <div>
                                                    <div className="font-medium">{grade}</div>
                                                    <div className="text-xs text-purple-500 mt-1">
                                                      기준 {baselineValue} → 이 제품 {viValue} (+{difference} 향상)
                                                    </div>
                                                    <div className="text-xs">{description}</div>
                                                  </div>
                                                );
                                              })()} 
                                            </div>
                                          </div>
                                        )}
                                        {techSpecs?.NOACK증발도 && (
                                          <div className="p-3 bg-white rounded-lg border-l-4 border-orange-500">
                                            <div className="flex justify-between items-center mb-1">
                                              <span className="font-medium text-slate-700">증발 손실</span>
                                              <span className="text-xs text-orange-600 font-mono">{techSpecs.NOACK증발도}</span>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                              {(() => {
                                                const noackValue = parseFloat(techSpecs.NOACK증발도.replace('%', ''));
                                                const baselineValue = 11.0; // ACEA C3 기준
                                                const difference = (baselineValue - noackValue).toFixed(1); // 낮을수록 좋으므로 반대 계산
                                                let grade = "";
                                                let description = "";
                                                
                                                if (noackValue <= 9.0) {
                                                  grade = "🏆 최고급 증발저항";
                                                  description = "- 오일소모 최소화, 경제적 운용";
                                                } else if (noackValue <= 10.0) {
                                                  grade = "⭐ 프리미엄 증발저항";
                                                  description = "- 낮은 오일소모, 보충빈도 감소";
                                                } else if (noackValue <= 10.5) {
                                                  grade = "🛡️ 우수한 증발저항";
                                                  description = "- 안정적 오일레벨 유지";
                                                } else {
                                                  return "💨 고온에서 오일 소모량, 낮을수록 보충 빈도 감소";
                                                }
                                                
                                                return (
                                                  <div>
                                                    <div className="font-medium">{grade}</div>
                                                    <div className="text-xs text-orange-500 mt-1">
                                                      기준 {baselineValue}% → 이 제품 {noackValue}% (-{difference}% 개선)
                                                    </div>
                                                    <div className="text-xs">{description}</div>
                                                  </div>
                                                );
                                              })()} 
                                            </div>
                                          </div>
                                        )}
                                        {techSpecs?.인화점 && (
                                          <div className="p-3 bg-white rounded-lg border-l-4 border-red-500">
                                            <div className="flex justify-between items-center mb-1">
                                              <span className="font-medium text-slate-700">열적 안전성</span>
                                              <span className="text-xs text-red-600 font-mono">{techSpecs.인화점}</span>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                              {(() => {
                                                const flashValue = parseInt(techSpecs.인화점.replace('°C', ''));
                                                const baselineValue = 220; // 일반적인 인화점 기준
                                                const difference = flashValue - baselineValue;
                                                let grade = "";
                                                let description = "";
                                                
                                                if (flashValue >= 240) {
                                                  grade = "🏆 최고급 열안전성";
                                                  description = "- 극한 고온환경 완벽 대응";
                                                } else if (flashValue >= 238) {
                                                  grade = "⭐ 프리미엄 열안전성";
                                                  description = "- 고성능 터보엔진 최적화";
                                                } else if (flashValue >= 236) {
                                                  grade = "🛡️ 강화된 열안전성";
                                                  description = "- 안전한 고온 주행";
                                                } else {
                                                  return "🔥 고온 환경 안전성, 터보/스포츠 주행 시 화재 방지";
                                                }
                                                
                                                return (
                                                  <div>
                                                    <div className="font-medium">{grade}</div>
                                                    <div className="text-xs text-red-500 mt-1">
                                                      기준 {baselineValue}°C → 이 제품 {flashValue}°C (+{difference}°C 향상)
                                                    </div>
                                                    <div className="text-xs">{description}</div>
                                                  </div>
                                                );
                                              })()} 
                                            </div>
                                          </div>
                                        )}
                                        {techSpecs?.유동점 && (
                                          <div className="p-3 bg-white rounded-lg border-l-4 border-cyan-500">
                                            <div className="flex justify-between items-center mb-1">
                                              <span className="font-medium text-slate-700">저온 시동성</span>
                                              <span className="text-xs text-cyan-600 font-mono">{techSpecs.유동점}</span>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                              {(() => {
                                                const pourValue = parseInt(techSpecs.유동점.replace('°C', ''));
                                                const baselineValue = -35; // 5W 등급 기준
                                                const difference = (baselineValue - pourValue); // 낮을수록 좋으므로 반대 계산
                                                let grade = "";
                                                let description = "";
                                                
                                                if (pourValue <= -45) {
                                                  grade = "🏆 최고급 저온성능";
                                                  description = "- 극한추위 완벽 시동보장";
                                                } else if (pourValue <= -44) {
                                                  grade = "⭐ 프리미엄 저온성능";
                                                  description = "- 혹한기 안정적 시동";
                                                } else if (pourValue <= -43) {
                                                  grade = "🛡️ 우수한 저온성능";
                                                  description = "- 겨울철 신뢰성 확보";
                                                } else {
                                                  return "❄️ 겨울철 시동 용이성, 낮을수록 추위에 강함";
                                                }
                                                
                                                return (
                                                  <div>
                                                    <div className="font-medium">{grade}</div>
                                                    <div className="text-xs text-cyan-500 mt-1">
                                                      기준 {baselineValue}°C → 이 제품 {pourValue}°C (-{difference}°C 개선)
                                                    </div>
                                                    <div className="text-xs">{description}</div>
                                                  </div>
                                                );
                                              })()} 
                                            </div>
                                          </div>
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>
                                {/* DPF 호환성 표시 */}
                                {(oilSpecs as any).기술수치?.HTHS && (
                                  <div className="mt-3 p-2 rounded-lg text-xs">
                                    {parseFloat((oilSpecs as any).기술수치.HTHS) >= 3.5 ? (
                                      <div className="bg-green-100 text-green-800 p-2 rounded flex items-center gap-1">
                                        <CheckCircle className="w-3 h-3" />
                                        DPF 시스템 완전 호환 (HTHS ≥ 3.5)
                                      </div>
                                    ) : (
                                      <div className="bg-amber-100 text-amber-800 p-2 rounded flex items-center gap-1">
                                        <AlertTriangle className="w-3 h-3" />
                                        DPF 시스템 부분 호환 (HTHS &lt; 3.5)
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                              <h4 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                                <Lightbulb className="w-4 h-4" />
                                사용 권장사항
                              </h4>
                              <div className="grid grid-cols-2 gap-4 text-sm text-green-700">
                                <div className="space-y-1">
                                  <div>• 용량: {primary.capacity}</div>
                                  <div>• 교환주기: {primary.drainInterval}</div>
                                </div>
                                <div className="space-y-1">
                                  <div>• 필터타입: {primary.filterType}</div>
                                  <div>• 예상비용: {primary.estimatedCost}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3 sm:p-4">
                <h4 className="font-semibold text-slate-800 mb-2 text-sm sm:text-base">서비스 정보</h4>
                <div className="space-y-2 text-xs sm:text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">용량:</span>
                    <span className="font-medium">{primary.capacity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">교환 주기:</span>
                    <span className="font-medium">{primary.drainInterval}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">필터 타입:</span>
                    <span className="font-medium">{primary.filterType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">예상 비용:</span>
                    <span className="font-medium text-green-600">{primary.estimatedCost}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 교환주기 권고사항 */}
          {wizardData?.drivingConditions && (
            <Card className={
              wizardData.drivingConditions.avgSpeed < 30 
                ? "border-2 border-orange-300 bg-gradient-to-r from-orange-50 to-red-50"
                : wizardData.drivingConditions.avgSpeed < 40
                ? "border-amber-200 bg-amber-50"
                : "border-blue-200 bg-blue-50"
            }>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-start gap-3">
                  <AlertTriangle className={`w-6 h-6 flex-shrink-0 mt-0.5 ${
                    wizardData.drivingConditions.avgSpeed < 30 ? "text-orange-600" :
                    wizardData.drivingConditions.avgSpeed < 40 ? "text-amber-600" :
                    "text-blue-600"
                  }`} />
                  <div className="flex-1">
                    <h4 className={`font-bold mb-3 text-base sm:text-lg ${
                      wizardData.drivingConditions.avgSpeed < 30 ? "text-orange-800" :
                      wizardData.drivingConditions.avgSpeed < 40 ? "text-amber-800" :
                      "text-blue-800"
                    }`}>
                      {wizardData.drivingConditions.avgSpeed < 30 ? "⚠️ 교환주기 단축 강력 권고" :
                       wizardData.drivingConditions.avgSpeed < 40 ? "💡 교환주기 단축 권장" :
                       "📋 교환주기 관리 지침"}
                    </h4>
                    
                    {wizardData.drivingConditions.avgSpeed < 30 && (
                      <div className="space-y-3 text-sm">
                        <div className="bg-white/60 p-3 rounded-lg border border-orange-200">
                          <p className="font-semibold text-orange-900 mb-2">
                            🚨 시내 주행 집중 패턴 (평균 {wizardData.drivingConditions.avgSpeed.toFixed(1)}km/h)
                          </p>
                          <p className="text-orange-800 leading-relaxed">
                            귀하의 주행 패턴은 <strong>엔진오일 수명을 30-50% 단축</strong>시키는 가혹 조건에 해당합니다. 
                            표준 교환주기의 <strong className="text-red-700">60-70% 수준으로 단축</strong>을 강력히 권장합니다.
                          </p>
                        </div>

                        {/* 주행 시간 기준 분석 */}
                        <div className="bg-gradient-to-r from-red-100 to-orange-100 p-3 rounded-lg border-2 border-red-400">
                          <div className="flex items-start gap-2 mb-2">
                            <AlertTriangle className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" />
                            <p className="font-bold text-red-900">⏱️ 엔진 가동 시간 기준 분석</p>
                          </div>
                          <div className="space-y-2 bg-white/70 p-3 rounded">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-slate-700">현재 엔진 가동 시간:</span>
                              <span className="font-bold text-red-800">{wizardData.drivingConditions.engineHours.toFixed(1)}시간</span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-slate-700">교체 권장 임계치:</span>
                              <span className="font-bold text-orange-800">250-300시간</span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-slate-700">임계치까지 남은 시간:</span>
                              <span className={`font-bold ${
                                250 - wizardData.drivingConditions.engineHours < 10 ? "text-red-700" :
                                250 - wizardData.drivingConditions.engineHours < 50 ? "text-orange-700" :
                                "text-green-700"
                              }`}>
                                {(250 - wizardData.drivingConditions.engineHours).toFixed(1)}시간
                              </span>
                            </div>
                          </div>
                          {wizardData.drivingConditions.engineHours >= 240 && (
                            <div className="mt-2 p-2 bg-red-200 rounded border border-red-400">
                              <p className="font-bold text-red-900 text-xs">
                                🚨 즉시 교체 권장: 임계치(250h) 도달 직전입니다!
                              </p>
                            </div>
                          )}
                          {wizardData.drivingConditions.engineHours >= 200 && wizardData.drivingConditions.engineHours < 240 && (
                            <div className="mt-2 p-2 bg-orange-100 rounded border border-orange-300">
                              <p className="font-medium text-orange-900 text-xs">
                                ⚠️ 교체 시점 근접: 곧 교체가 필요합니다.
                              </p>
                            </div>
                          )}
                        </div>

                        {/* 주행 데이터 일치성 검증 */}
                        <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                          <p className="font-semibold text-blue-900 mb-2">🔍 주행 데이터 검증</p>
                          <div className="space-y-1 text-xs text-blue-800">
                            <div className="flex justify-between">
                              <span>계산식:</span>
                              <span className="font-mono">
                                {wizardData.drivingConditions.engineHours.toFixed(1)}h × {wizardData.drivingConditions.avgSpeed.toFixed(1)}km/h
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>이론 주행거리:</span>
                              <span className="font-bold text-blue-900">
                                {Math.round(wizardData.drivingConditions.engineHours * wizardData.drivingConditions.avgSpeed).toLocaleString()}km
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>실제 주행거리:</span>
                              <span className="font-bold text-blue-900">
                                {wizardData.drivingConditions.distanceKm.toLocaleString()}km
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>거리 차이:</span>
                              <span className="font-bold text-orange-800">
                                {Math.abs(Math.round(wizardData.drivingConditions.engineHours * wizardData.drivingConditions.avgSpeed) - wizardData.drivingConditions.distanceKm).toLocaleString()}km
                              </span>
                            </div>
                            <div className="flex justify-between border-t border-blue-300 pt-1 mt-1">
                              <span className="font-semibold">추정 공회전시간:</span>
                              <span className="font-bold text-red-700">
                                {(Math.abs(Math.round(wizardData.drivingConditions.engineHours * wizardData.drivingConditions.avgSpeed) - wizardData.drivingConditions.distanceKm) / wizardData.drivingConditions.avgSpeed).toFixed(1)}시간
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>데이터 일치도:</span>
                              <span className={`font-bold ${
                                Math.abs((wizardData.drivingConditions.engineHours * wizardData.drivingConditions.avgSpeed) - wizardData.drivingConditions.distanceKm) / wizardData.drivingConditions.distanceKm * 100 < 10
                                  ? "text-green-700"
                                  : "text-amber-700"
                              }`}>
                                {(100 - Math.abs((wizardData.drivingConditions.engineHours * wizardData.drivingConditions.avgSpeed - wizardData.drivingConditions.distanceKm) / wizardData.drivingConditions.distanceKm * 100)).toFixed(1)}%
                              </span>
                            </div>
                          </div>
                          <div className="mt-2 p-2 bg-blue-100 rounded">
                            <p className="text-xs text-blue-900 leading-relaxed">
                              💡 <strong>공회전시간 {(Math.abs(Math.round(wizardData.drivingConditions.engineHours * wizardData.drivingConditions.avgSpeed) - wizardData.drivingConditions.distanceKm) / wizardData.drivingConditions.avgSpeed).toFixed(1)}시간</strong>은 신호대기, 정차, 주차 중 시동켜짐 등으로 발생했습니다.
                            </p>
                            <p className="mt-1 text-xs text-blue-800">
                              시내주행 패턴에서는 <strong>시간 기준(250h)</strong>으로 관리하는 것이 더 정확합니다.
                            </p>
                          </div>
                        </div>

                        <div className="bg-white/60 p-3 rounded-lg">
                          <p className="font-semibold text-slate-800 mb-2">⚙️ 왜 시내 주행이 오일 수명을 단축시킬까요?</p>
                          <ul className="space-y-2 text-slate-700 ml-4">
                            <li className="flex items-start gap-2">
                              <span className="text-orange-600 font-bold mt-0.5">•</span>
                              <span><strong>열적 부하 증가:</strong> 저속 주행 시 엔진 냉각 효율 저하로 오일 온도 상승 (80-110°C)</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-orange-600 font-bold mt-0.5">•</span>
                              <span><strong>연료 희석:</strong> 불완전 연소로 가솔린이 오일에 혼입되어 점도 저하</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-orange-600 font-bold mt-0.5">•</span>
                              <span><strong>슬러지 생성 가속:</strong> 빈번한 정지/출발로 카본 입자 및 산화물 축적</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-orange-600 font-bold mt-0.5">•</span>
                              <span><strong>부하 회전수 증가:</strong> 동일 거리 대비 엔진 회전수 약 1.5-2배 (예: 10km당 30만 회전)</span>
                            </li>
                          </ul>
                        </div>

                        <div className="bg-gradient-to-r from-red-50 to-orange-50 p-3 rounded-lg border-2 border-red-300">
                          <p className="font-bold text-red-800 mb-2">📊 권장 교환 주기 조정</p>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between items-center bg-white/70 p-2 rounded">
                              <span className="text-slate-700">표준 주기 ({primary.drainInterval}):</span>
                              <span className="font-medium text-slate-600">→</span>
                            </div>
                            <div className="flex justify-between items-center bg-red-100 p-2 rounded border border-red-300">
                              <span className="text-red-900 font-semibold">시내 주행 권장:</span>
                              <span className="font-bold text-red-700">
                                {(() => {
                                  const match = primary.drainInterval.match(/(\d+),?(\d+)?/);
                                  if (match) {
                                    const km = parseInt(match[1] + (match[2] || '0'));
                                    return `${Math.round(km * 0.6).toLocaleString()}-${Math.round(km * 0.7).toLocaleString()}km`;
                                  }
                                  return "조기 교환 필요";
                                })()}
                              </span>
                            </div>
                          </div>
                          <div className="mt-3 p-2 bg-white/80 rounded border border-red-200">
                            <p className="text-xs text-slate-700 leading-relaxed">
                              <strong className="text-red-800">💡 계산 방식:</strong> 시내 주행 패턴에서는 열적 부하, 연료 희석, 슬러지 축적으로 
                              오일 수명이 30-50% 단축됩니다. 따라서 <strong>표준 주기 × 60-70% = 권장 주기</strong>로 계산합니다.
                            </p>
                            <p className="mt-1.5 text-xs text-slate-600">
                              예: 표준 10,000km → 시내 주행 권장 6,000-7,000km (40-30% 조기 교환)
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {wizardData.drivingConditions.avgSpeed >= 30 && wizardData.drivingConditions.avgSpeed < 40 && (
                      <div className="space-y-3 text-sm">
                        <p className="text-amber-800 leading-relaxed">
                          평균 주행속도 <strong>{wizardData.drivingConditions.avgSpeed.toFixed(1)}km/h</strong>는 
                          복합 주행 패턴으로, 표준 교환주기의 <strong>80-85% 수준으로 단축</strong>을 권장합니다.
                        </p>
                        <div className="bg-white/70 p-3 rounded-lg border border-amber-200">
                          <p className="font-semibold text-amber-900 mb-2">📊 권장 교환 주기:</p>
                          <div className="flex justify-between items-center bg-white/90 p-2 rounded mb-2">
                            <span className="text-slate-700">표준 주기:</span>
                            <span className="font-medium text-slate-600">{primary.drainInterval}</span>
                          </div>
                          <div className="flex justify-between items-center bg-amber-100 p-2 rounded border border-amber-300">
                            <span className="text-amber-900 font-semibold">복합 주행 권장:</span>
                            <span className="font-bold text-amber-800">
                              {(() => {
                                const match = primary.drainInterval.match(/(\d+),?(\d+)?/);
                                if (match) {
                                  const km = parseInt(match[1] + (match[2] || '0'));
                                  return `${Math.round(km * 0.8).toLocaleString()}km`;
                                }
                                return "단축 권장";
                              })()}
                            </span>
                          </div>
                          <div className="mt-2 p-2 bg-white/80 rounded border border-amber-200">
                            <p className="text-xs text-slate-700 leading-relaxed">
                              <strong className="text-amber-800">💡 계산 방식:</strong> 복합 주행 패턴(시내+도심외곽)에서는 
                              표준 주기의 <strong>80% = 권장 주기</strong>로 계산합니다.
                            </p>
                            <p className="mt-1 text-xs text-slate-600">
                              예: 표준 10,000km → 복합 주행 권장 8,000km (20% 조기 교환)
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {wizardData.drivingConditions.avgSpeed >= 40 && (
                      <div className="space-y-3 text-sm text-blue-800">
                        <p className="leading-relaxed">
                          양호한 주행 패턴 (평균 {wizardData.drivingConditions.avgSpeed.toFixed(1)}km/h)입니다. 
                          표준 교환주기를 준수하되, 정기적인 오일 상태 점검을 권장합니다.
                        </p>
                      </div>
                    )}

                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <p className="font-semibold text-slate-800 mb-2">🔍 오일 상태 육안 점검 가이드</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="bg-white/70 p-2 rounded border border-slate-200">
                          <p className="font-medium text-slate-700 mb-1">색상 확인</p>
                          <p className="text-slate-600">호박색 → 정상<br/>흑색/슬러지 → 교환 필요</p>
                        </div>
                        <div className="bg-white/70 p-2 rounded border border-slate-200">
                          <p className="font-medium text-slate-700 mb-1">점도 변화</p>
                          <p className="text-slate-600">손가락으로 비벼<br/>묽거나 끈적이면 교환</p>
                        </div>
                        <div className="bg-white/70 p-2 rounded border border-slate-200">
                          <p className="font-medium text-slate-700 mb-1">냄새 점검</p>
                          <p className="text-slate-600">가솔린/산성 냄새<br/>→ 즉시 교환</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 p-3 bg-slate-100 rounded-lg text-xs text-slate-600">
                      <p className="font-medium text-slate-700 mb-1">📌 과학적 근거:</p>
                      <p className="leading-relaxed">
                        주행거리는 엔진 회전수(RPM) × 시간의 적분값으로, 오일에 가해지는 부하를 정량화합니다. 
                        100km 주행 시 평균 120-150만 회전(2,000RPM 기준)이 발생하며, 제조사는 실차 테스트와 
                        벤치 테스트로 열화 곡선을 도출하여 안전 마진을 포함한 교환주기를 규정합니다.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* Alternative Recommendations */}
      <div>
        <h3 className="text-base sm:text-lg font-bold text-slate-800 mb-3 sm:mb-4">대안 옵션</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          {alternatives.map((alt, index) => (
            <Card key={index}>
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between mb-2 sm:mb-3 flex-col sm:flex-row gap-1 sm:gap-0">
                  <h4 className="font-semibold text-slate-800 text-sm sm:text-base">{alt.type}</h4>
                  <Badge 
                    variant="outline" 
                    className={
                      alt.matchPercentage >= 90 ? "border-green-500 text-green-700" : 
                      alt.matchPercentage >= 80 ? "border-amber-500 text-amber-700" : 
                      "border-gray-500 text-gray-700"
                    }
                  >
                    일치도 {alt.matchPercentage}%
                  </Badge>
                </div>
                <div className="space-y-2 text-xs sm:text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">오일 타입:</span>
                    <span className="font-medium">{alt.oilType} {alt.viscosity}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-600">브랜드:</span>
                    <div className="font-medium text-xs break-words leading-relaxed">
                      {alt.brands.join(", ")}
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">주기:</span>
                    <span className="font-medium">{alt.interval}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">예상 비용:</span>
                    <span className="font-medium text-green-600">{alt.estimatedCost}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Recommendation Reasoning */}
      <Card className="bg-slate-50 border-slate-200">
        <CardContent className="p-6">
          <h3 className="font-semibold text-slate-800 mb-3 flex items-center">
            <Lightbulb className="h-5 w-5 text-amber-500 mr-2" />
이 추천의 근거는?
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-600">
            <div>
              <h4 className="font-medium text-slate-700 mb-3">차량 요인:</h4>
              <ul className="space-y-2">
                {reasoning.vehicleFactors.map((factor, index) => (
                  <li key={index} className="leading-relaxed break-words">
                    <span className="text-blue-600 mr-2">•</span>
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-slate-700 mb-3">주행 조건:</h4>
              <ul className="space-y-2">
                {reasoning.drivingFactors.map((factor, index) => (
                  <li key={index} className="leading-relaxed break-words">
                    <span className="text-green-600 mr-2">•</span>
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Engine Status Section */}
      <Card className="bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 flex items-center">
              <Settings className="h-5 w-5 text-orange-600 mr-2" />
              엔진 상태 분석
            </h3>
            {!wearAssessment && (
              <Button
                onClick={handleEngineTest}
                className="bg-orange-600 hover:bg-orange-700 text-white"
                data-testid="button-engine-test"
              >
                <Settings className="h-4 w-4 mr-2" />
                엔진 테스트하기
              </Button>
            )}
          </div>
          
          {wearAssessment ? (
            <div className="space-y-4">
              {/* 엔진 마모도 표시 */}
              <div className="p-4 bg-white rounded-lg border border-orange-200">
                <h4 className="font-medium text-orange-800 mb-3 flex items-center">
                  {wearAssessment.wearScore >= 80 ? (
                    <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                  ) : wearAssessment.wearScore >= 60 ? (
                    <AlertCircle className="h-4 w-4 text-yellow-600 mr-2" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
                  )}
                  엔진 마모도 분석
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-600">전체 마모도:</span>
                    <Badge className={`ml-2 ${
                      wearAssessment.wearScore >= 80 ? 'bg-green-100 text-green-800' :
                      wearAssessment.wearScore >= 60 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {wearAssessment.wearScore}점
                    </Badge>
                  </div>
                  <div>
                    <span className="text-slate-600">상태:</span>
                    <span className={`ml-2 font-medium ${
                      wearAssessment.wearLevel === 'low' ? 'text-green-600' :
                      wearAssessment.wearLevel === 'moderate' ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {wearAssessment.wearLevel === 'low' ? '양호' :
                       wearAssessment.wearLevel === 'moderate' ? '보통' : '주의'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 추정 원인 및 조치사항 */}
              {wearAssessment.suspectedRootCauses && wearAssessment.suspectedRootCauses.length > 0 && (
                <div className="p-4 bg-white rounded-lg border border-orange-200">
                  <h4 className="font-medium text-orange-800 mb-2">추정 원인 및 조치사항</h4>
                  <ul className="space-y-1 text-sm text-slate-700">
                    {wearAssessment.suspectedRootCauses.map((cause: string, index: number) => (
                      <li key={index} className="leading-relaxed">
                        <span className="text-orange-600 mr-2">•</span>
                        {cause}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 위험 실린더 */}
              {wearAssessment.cylindersAtRisk && wearAssessment.cylindersAtRisk.length > 0 && (
                <div className="p-4 bg-white rounded-lg border border-orange-200">
                  <h4 className="font-medium text-orange-800 mb-2">주의 필요 실린더</h4>
                  <div className="flex gap-2 text-sm">
                    {wearAssessment.cylindersAtRisk.map((cylinder: number, index: number) => (
                      <Badge key={index} className="bg-red-100 text-red-800">
                        {cylinder}번 실린더
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 mt-2">
                    위 실린더들에서 정상보다 높은 마모가 감지되었습니다.
                  </p>
                </div>
              )}

              {/* 점검 주기 조정 */}
              {wearAssessment.intervalAdjustmentPct !== 0 && (
                <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <h4 className="font-medium text-amber-800 mb-2">💡 점검 주기 조정</h4>
                  <p className="text-sm text-amber-700">
                    엔진 상태를 고려하여 {wearAssessment.intervalAdjustmentPct > 0 
                      ? `기본 주기보다 ${wearAssessment.intervalAdjustmentPct}% 늘려서` 
                      : `기본 주기보다 ${Math.abs(wearAssessment.intervalAdjustmentPct)}% 줄여서`
                    } 점검하는 것을 권장합니다.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-6 text-slate-600">
              <Settings className="h-12 w-12 text-orange-400 mx-auto mb-3" />
              <p className="text-sm mb-4">
                엔진의 실제 상태를 분석하여<br />
                더욱 정확한 오일 추천을 받아보세요.
              </p>
              <div className="text-xs text-slate-500 space-y-1">
                <div>• 엔진 마모도 측정 및 분석</div>
                <div>• 맞춤형 점검 주기 제안</div>
                <div>• 차량별 최적화된 관리 방법</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI Analysis Section */}
      {wizardData && (
        <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-800 flex items-center">
                <Brain className="h-5 w-5 text-purple-600 mr-2" />
                AI 전문 분석 (GPT-5)
              </h3>
              <Button
                onClick={handleAIAnalysis}
                disabled={isAnalyzing || !!aiAnalysis}
                className="bg-purple-600 hover:bg-purple-700 text-white"
                data-testid="button-ai-analysis"
              >
                {isAnalyzing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    분석 중...
                  </>
                ) : aiAnalysis ? (
                  '분석 완료'
                ) : (
                  <>
                    <Brain className="h-4 w-4 mr-2" />
                    전문 분석 시작
                  </>
                )}
              </Button>
            </div>
            
            {aiAnalysis && (
              <div className="space-y-4">
                <div className="p-4 bg-white rounded-lg border border-purple-200">
                  <h4 className="font-medium text-purple-800 mb-2">AI 추천 분석</h4>
                  <div className="text-sm text-slate-700 mb-3 leading-relaxed">
                    {aiAnalysis.primaryRecommendation?.reasoning || "AI 분석 결과를 처리하는 중입니다..."}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-purple-600">AI 신뢰도:</span>
                    <Badge className="bg-purple-100 text-purple-800">
                      {aiAnalysis.aiConfidence || 0}%
                    </Badge>
                  </div>
                </div>
                
                {/* UOA 분석 결과 */}
                {aiAnalysis.uoaAnalysis && (
                  <div className="p-4 bg-white rounded-lg border border-purple-200">
                    <h4 className="font-medium text-purple-800 mb-3">🔬 UOA 데이터 기반 마모 분석</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="space-y-2">
                        <div>
                          <span className="text-purple-600 font-medium">주행거리 구간:</span>
                          <div className="text-slate-700">{aiAnalysis.uoaAnalysis.mileageRange}</div>
                        </div>
                        <div>
                          <span className="text-purple-600 font-medium">마모 금속 농도:</span>
                          <div className="text-slate-700">{aiAnalysis.uoaAnalysis.wearAnalysis}</div>
                        </div>
                        <div>
                          <span className="text-purple-600 font-medium">권장 혼합 비율:</span>
                          <div className="text-slate-700 font-medium">{aiAnalysis.uoaAnalysis.mixingRatio}</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div>
                          <span className="text-purple-600 font-medium">최종 점도:</span>
                          <div className="text-slate-700 font-medium">{aiAnalysis.uoaAnalysis.finalViscosity}</div>
                        </div>
                        <div>
                          <span className="text-purple-600 font-medium">교환 주기:</span>
                          <div className="text-slate-700">{aiAnalysis.uoaAnalysis.maintenanceInterval}</div>
                        </div>
                        <div>
                          <span className="text-purple-600 font-medium">운전 조건별 보정:</span>
                          <div className="text-slate-700 text-xs leading-relaxed">{aiAnalysis.uoaAnalysis.corrections}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 주행거리별 마모 데이터 표 */}
                {aiAnalysis.wearMetalTable && aiAnalysis.wearMetalTable.length > 0 && (
                  <div className="p-4 bg-white rounded-lg border border-purple-200">
                    <h4 className="font-medium text-purple-800 mb-3">📊 주행거리별 마모 데이터 표</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-purple-50">
                            <th className="border border-purple-200 p-2 text-left text-purple-800">주행거리 구간</th>
                            <th className="border border-purple-200 p-2 text-left text-purple-800">예상 마모 경향</th>
                            <th className="border border-purple-200 p-2 text-left text-purple-800">혼합 비율</th>
                            <th className="border border-purple-200 p-2 text-left text-purple-800">최종 점도</th>
                            <th className="border border-purple-200 p-2 text-left text-purple-800">교환 주기</th>
                            <th className="border border-purple-200 p-2 text-left text-purple-800">주의사항</th>
                          </tr>
                        </thead>
                        <tbody>
                          {aiAnalysis.wearMetalTable.map((row, index) => (
                            <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                              <td className="border border-purple-200 p-2 font-medium text-slate-800">{row.mileageRange}</td>
                              <td className="border border-purple-200 p-2 text-slate-700">{row.wearTrend}</td>
                              <td className="border border-purple-200 p-2 text-slate-700 font-medium">{row.mixingRatio}</td>
                              <td className="border border-purple-200 p-2 text-slate-700 font-medium">{row.finalViscosity}</td>
                              <td className="border border-purple-200 p-2 text-slate-700">{row.interval}</td>
                              <td className="border border-purple-200 p-2 text-slate-600">{row.notes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {aiAnalysis.brandRanking && aiAnalysis.brandRanking.length > 0 && (
                  <div className="p-4 bg-white rounded-lg border border-purple-200">
                    <h4 className="font-medium text-purple-800 mb-2">브랜드 순위 분석</h4>
                    <div className="space-y-2">
                      {aiAnalysis.brandRanking.map((brand, index) => (
                        <div key={index} className="text-sm">
                          <span className="font-medium text-slate-800">
                            {brand.rank}위. {brand.brand}
                          </span>
                          <div className="text-xs text-slate-600 mt-1 leading-relaxed">
                            {brand.reasoning}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {aiAnalysis.maintenanceTips && aiAnalysis.maintenanceTips.length > 0 && (
                  <div className="p-4 bg-white rounded-lg border border-purple-200">
                    <h4 className="font-medium text-purple-800 mb-2">유지보수 팁</h4>
                    <ul className="space-y-1 text-sm text-slate-700">
                      {aiAnalysis.maintenanceTips.map((tip, index) => (
                        <li key={index} className="leading-relaxed">
                          <span className="text-purple-600 mr-2">•</span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {aiAnalysis.warnings && aiAnalysis.warnings.length > 0 && (
                  <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <h4 className="font-medium text-yellow-800 mb-2">⚠️ 주의사항</h4>
                    <ul className="space-y-1 text-sm text-yellow-700">
                      {aiAnalysis.warnings.map((warning, index) => (
                        <li key={index} className="leading-relaxed">
                          <span className="text-yellow-600 mr-2">•</span>
                          {warning}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            
            {!aiAnalysis && !isAnalyzing && (
              <div className="text-center py-6 text-slate-600">
                <Brain className="h-12 w-12 text-purple-400 mx-auto mb-3" />
                <p className="text-sm">
                  전문 AI가 차량 조건과 오일 기술 수치를 분석하여<br />
                  더욱 정확한 추천 근거를 제공합니다.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
        <Button className="w-full sm:flex-1 bg-blue-600 hover:bg-blue-700" onClick={handleDownloadReport}>
          <Download className="h-4 w-4 mr-2" />
          보고서 다운로드
        </Button>
        <Button variant="outline" className="w-full sm:flex-1" onClick={handleSaveRecommendation}>
          <Save className="h-4 w-4 mr-2" />
          추천 저장
        </Button>
        <Button variant="outline" className="w-full sm:w-auto" onClick={onStartOver}>
          <RotateCcw className="h-4 w-4 mr-2" />
          처음부터 다시
        </Button>
      </div>
    </div>
  );
}
