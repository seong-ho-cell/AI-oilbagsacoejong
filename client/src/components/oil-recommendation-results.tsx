import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Download, Save, RotateCcw, Lightbulb } from "lucide-react";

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
        rating: number;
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
        <p className="text-slate-600">No recommendation data available.</p>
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
    <div className="space-y-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Oil Recommendation Results</h2>
        <p className="text-slate-600">Based on your vehicle and driving conditions, here are our recommendations</p>
      </div>

      {/* Primary Recommendation */}
      <Card className="border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-blue-100/50">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 p-3 rounded-lg">
                <Star className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800">Primary Recommendation</h3>
                <p className="text-slate-600">Best match for your vehicle and conditions</p>
              </div>
            </div>
            <Badge className="bg-green-600 text-white">
              {primary.matchPercentage}% Match
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-4">
                <h4 className="font-semibold text-slate-800 mb-2">Oil Specification</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Viscosity:</span>
                    <span className="font-medium">{primary.viscosity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Type:</span>
                    <span className="font-medium">{primary.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">API Rating:</span>
                    <span className="font-medium">{primary.apiRating}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">ACEA Rating:</span>
                    <span className="font-medium">{primary.aceaRating}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h4 className="font-semibold text-slate-800 mb-2">Recommended Brands</h4>
                <div className="space-y-2">
                  {primary.brands.map((brand, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm font-medium">{brand.product}</span>
                      <div className="flex">
                        {renderStars(brand.rating)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h4 className="font-semibold text-slate-800 mb-2">Service Information</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Capacity:</span>
                    <span className="font-medium">{primary.capacity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Drain Interval:</span>
                    <span className="font-medium">{primary.drainInterval}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Filter Type:</span>
                    <span className="font-medium">{primary.filterType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Est. Cost:</span>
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
        <h3 className="text-lg font-bold text-slate-800 mb-4">Alternative Options</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {alternatives.map((alt, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-slate-800">{alt.type}</h4>
                  <Badge 
                    variant="outline" 
                    className={
                      alt.matchPercentage >= 90 ? "border-green-500 text-green-700" : 
                      alt.matchPercentage >= 80 ? "border-amber-500 text-amber-700" : 
                      "border-gray-500 text-gray-700"
                    }
                  >
                    {alt.matchPercentage}% Match
                  </Badge>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Oil Type:</span>
                    <span className="font-medium">{alt.oilType} {alt.viscosity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Brands:</span>
                    <span className="font-medium">{alt.brands.join(", ")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Interval:</span>
                    <span className="font-medium">{alt.interval}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Est. Cost:</span>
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
            Why This Recommendation?
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600">
            <div>
              <h4 className="font-medium text-slate-700 mb-1">Vehicle Factors:</h4>
              <ul className="space-y-1">
                {reasoning.vehicleFactors.map((factor, index) => (
                  <li key={index}>• {factor}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-slate-700 mb-1">Driving Conditions:</h4>
              <ul className="space-y-1">
                {reasoning.drivingFactors.map((factor, index) => (
                  <li key={index}>• {factor}</li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Button className="flex-1 bg-blue-600 hover:bg-blue-700" onClick={handleDownloadReport}>
          <Download className="h-4 w-4 mr-2" />
          Download Report
        </Button>
        <Button variant="outline" className="flex-1" onClick={handleSaveRecommendation}>
          <Save className="h-4 w-4 mr-2" />
          Save Recommendation
        </Button>
        <Button variant="outline" onClick={onStartOver}>
          <RotateCcw className="h-4 w-4 mr-2" />
          Start Over
        </Button>
      </div>
    </div>
  );
}
