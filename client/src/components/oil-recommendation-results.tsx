import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Download, Save, RotateCcw, Lightbulb } from "lucide-react";
import { getBrandLogo } from "@/data/brand-logos";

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

interface OilRecommendationResultsProps {
  recommendation: RecommendationData | null;
  onStartOver: () => void;
}

export function OilRecommendationResults({ recommendation, onStartOver }: OilRecommendationResultsProps) {
  if (!recommendation) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-600">추천 데이터가 없습니다.</p>
      </div>
    );
  }

  const { primary, alternatives, reasoning } = recommendation.recommendations;

  const handleDownloadReport = () => {
    // In a real implementation, this would generate a PDF report
    console.log("Generating PDF report...");
  };

  const handleSaveRecommendation = () => {
    // In a real implementation, this would save to user's account
    console.log("Saving recommendation...");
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
                <h4 className="font-semibold text-slate-800 mb-2 text-sm sm:text-base">오일 사양</h4>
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
                    <div key={index} className="p-3 bg-gray-50 rounded-lg border">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2 flex-1">
                          {(() => {
                            const LogoIcon = getBrandLogo(brand.brand);
                            return <LogoIcon className="w-5 h-5 text-slate-600" />;
                          })()}
                          <span className="text-sm font-medium text-slate-800">{brand.brand}</span>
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
                    </div>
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
