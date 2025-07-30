import { useState } from "react";
import { useForm } from "react-hook-form";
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
import { getManufacturers, getModels } from "../data/vehicle-database";
import { OilRecommendationResults } from "./oil-recommendation-results";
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
      displacement: "",
      hasTurbo: false,
      currentOil: "",
    },
  });

  const drivingForm = useForm<DrivingConditions>({
    resolver: zodResolver(drivingConditionsSchema),
    defaultValues: wizardData.drivingConditions || {
      annualMileage: "",
      drivingPattern: "",
      trafficFrequency: "",
      aggressiveDrivingFrequency: "",
      highwayRatio: "",
      shortTripFrequency: "",
    },
  });

  const environmentForm = useForm<EnvironmentalFactors>({
    resolver: zodResolver(environmentalFactorsSchema),
    defaultValues: wizardData.environmentalFactors || {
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
  const models = selectedManufacturer ? getModels(selectedManufacturer) : [];

  const progress = (currentStep / 4) * 100;
  const stepTitles = ["Vehicle Information", "Driving Conditions", "Environmental Factors", "Recommendation Results"];

  const handleNext = async () => {
    if (currentStep === 1) {
      const isValid = await vehicleForm.trigger();
      if (isValid) {
        setWizardData(prev => ({ ...prev, vehicleInfo: vehicleForm.getValues() }));
        setCurrentStep(2);
      }
    } else if (currentStep === 2) {
      const isValid = await drivingForm.trigger();
      if (isValid) {
        setWizardData(prev => ({ ...prev, drivingConditions: drivingForm.getValues() }));
        setCurrentStep(3);
      }
    } else if (currentStep === 3) {
      const isValid = await environmentForm.trigger();
      if (isValid) {
        const envData = environmentForm.getValues();
        const completeData = {
          ...wizardData,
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
    }
  };

  const handleStartOver = () => {
    setCurrentStep(1);
    setWizardData({});
    setRecommendationResult(null);
    vehicleForm.reset();
    drivingForm.reset();
    environmentForm.reset();
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Vehicle Information</h2>
              <p className="text-slate-600">Please provide your vehicle details for accurate oil recommendations</p>
            </div>

            <Form {...vehicleForm}>
              <form className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={vehicleForm.control}
                    name="manufacturer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Manufacturer</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select manufacturer" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {manufacturers.map((manufacturer) => (
                              <SelectItem key={manufacturer} value={manufacturer}>
                                {manufacturer}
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
                    name="model"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Model</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!selectedManufacturer}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={selectedManufacturer ? "Select model" : "Select manufacturer first"} />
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
                        <FormLabel>Year</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select year" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Array.from({ length: 15 }, (_, i) => 2024 - i).map((year) => (
                              <SelectItem key={year} value={year.toString()}>
                                {year}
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
                        <FormLabel>Engine Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select engine type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="gasoline">Gasoline</SelectItem>
                            <SelectItem value="diesel">Diesel</SelectItem>
                            <SelectItem value="hybrid">Hybrid</SelectItem>
                            <SelectItem value="electric">Electric</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={vehicleForm.control}
                    name="displacement"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Engine Displacement (L)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 2.0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={vehicleForm.control}
                    name="currentOil"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Oil (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 5W-30 Synthetic" {...field} />
                        </FormControl>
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
                        <FormLabel>Turbocharged Engine</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
              </form>
            </Form>

            <Card className="p-6 bg-slate-50 border-slate-200">
              <div className="flex items-start space-x-4">
                <div className="bg-blue-100 p-3 rounded-lg">
                  <Info className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 mb-2">Vehicle Information Tips</h3>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li>• Check your owner's manual for accurate engine specifications</li>
                    <li>• VIN lookup can provide detailed vehicle information</li>
                    <li>• Current oil information helps in transition recommendations</li>
                  </ul>
                </div>
              </div>
            </Card>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Driving Conditions</h2>
              <p className="text-slate-600">Tell us about your driving patterns for optimal oil selection</p>
            </div>

            <Form {...drivingForm}>
              <form className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={drivingForm.control}
                    name="annualMileage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Annual Mileage</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select mileage range" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">Low (0-10,000 km)</SelectItem>
                            <SelectItem value="normal">Normal (10,000-20,000 km)</SelectItem>
                            <SelectItem value="high">High (20,000-30,000 km)</SelectItem>
                            <SelectItem value="very-high">Very High (30,000+ km)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={drivingForm.control}
                    name="drivingPattern"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Driving Pattern</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select pattern" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="city">City Driving</SelectItem>
                            <SelectItem value="highway">Highway Driving</SelectItem>
                            <SelectItem value="mixed">Mixed Driving</SelectItem>
                            <SelectItem value="performance">Performance Driving</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={drivingForm.control}
                    name="trafficFrequency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Traffic Frequency</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="rare">Rarely in traffic</SelectItem>
                            <SelectItem value="occasional">Occasional traffic</SelectItem>
                            <SelectItem value="frequent">Frequent traffic</SelectItem>
                            <SelectItem value="heavy">Heavy traffic daily</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={drivingForm.control}
                    name="highwayRatio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Highway Driving Ratio</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select ratio" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">Less than 25%</SelectItem>
                            <SelectItem value="medium">25-50%</SelectItem>
                            <SelectItem value="high">50-75%</SelectItem>
                            <SelectItem value="very-high">More than 75%</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={drivingForm.control}
                    name="shortTripFrequency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Short Trip Frequency</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="rare">Rarely (trips {'>'} 20km)</SelectItem>
                            <SelectItem value="occasional">Occasional short trips</SelectItem>
                            <SelectItem value="frequent">Frequent short trips</SelectItem>
                            <SelectItem value="mostly">Mostly short trips ({'<'} 10km)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={drivingForm.control}
                    name="aggressiveDrivingFrequency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Aggressive Driving Frequency</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="never">Never</SelectItem>
                            <SelectItem value="rarely">Rarely</SelectItem>
                            <SelectItem value="occasionally">Occasionally</SelectItem>
                            <SelectItem value="frequently">Frequently</SelectItem>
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
                    <h3 className="font-semibold text-slate-800 mb-2">Highway Driving</h3>
                    <p className="text-sm text-slate-600">Consistent speeds, better for engine oil longevity</p>
                  </div>
                </div>
              </Card>
              <Card className="p-6 bg-amber-50 border-amber-200">
                <div className="flex items-start space-x-4">
                  <div className="bg-amber-200 p-2 rounded-lg">
                    <Car className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-2">City Driving</h3>
                    <p className="text-sm text-slate-600">Stop-and-go traffic requires more frequent oil changes</p>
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
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Environmental Factors</h2>
              <p className="text-slate-600">Environmental conditions affect oil performance and longevity</p>
            </div>

            <Form {...environmentForm}>
              <form className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={environmentForm.control}
                    name="region"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Climate Region</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select region" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="temperate">Temperate</SelectItem>
                            <SelectItem value="cold">Cold/Arctic</SelectItem>
                            <SelectItem value="hot">Hot/Desert</SelectItem>
                            <SelectItem value="tropical">Tropical/Humid</SelectItem>
                            <SelectItem value="variable">Variable Seasons</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={environmentForm.control}
                    name="seasonalCharacteristics"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Seasonal Temperature Range</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select range" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="mild">Mild (-10°C to 30°C)</SelectItem>
                            <SelectItem value="moderate">Moderate (-20°C to 35°C)</SelectItem>
                            <SelectItem value="extreme">Extreme (-30°C to 40°C+)</SelectItem>
                            <SelectItem value="hot">Hot Climate (10°C to 45°C+)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={environmentForm.control}
                    name="parkingEnvironment"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Parking Environment</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select environment" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="garage">Heated Garage</SelectItem>
                            <SelectItem value="covered">Covered Parking</SelectItem>
                            <SelectItem value="outdoor">Outdoor Parking</SelectItem>
                            <SelectItem value="street">Street Parking</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={environmentForm.control}
                    name="maintenanceInterval"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preferred Maintenance Interval</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select interval" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="standard">Standard (10,000-15,000 km)</SelectItem>
                            <SelectItem value="extended">Extended (15,000-20,000 km)</SelectItem>
                            <SelectItem value="severe">Severe Service (5,000-10,000 km)</SelectItem>
                            <SelectItem value="manufacturer">Follow Manufacturer</SelectItem>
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
                        <FormLabel>Oil Type Preference</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="No preference" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="conventional">Conventional Oil</SelectItem>
                            <SelectItem value="synthetic-blend">Synthetic Blend</SelectItem>
                            <SelectItem value="full-synthetic">Full Synthetic</SelectItem>
                            <SelectItem value="high-mileage">High Mileage</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={environmentForm.control}
                    name="budgetLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Budget Consideration</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select budget level" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="economy">Economy</SelectItem>
                            <SelectItem value="standard">Standard</SelectItem>
                            <SelectItem value="premium">Premium</SelectItem>
                            <SelectItem value="no-limit">Performance/No Limit</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </form>
            </Form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="p-4 bg-blue-50 border-blue-200 text-center">
                <div className="bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Thermometer className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1">Temperature Range</h3>
                <p className="text-xs text-slate-600">Affects oil viscosity selection</p>
              </Card>
              <Card className="p-4 bg-green-50 border-green-200 text-center">
                <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Car className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1">Parking</h3>
                <p className="text-xs text-slate-600">Influences oil degradation rate</p>
              </Card>
              <Card className="p-4 bg-amber-50 border-amber-200 text-center">
                <div className="bg-amber-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Clock className="h-6 w-6 text-amber-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1">Maintenance</h3>
                <p className="text-xs text-slate-600">Determines service intervals</p>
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

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Car className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-800">Vehicle Oil Recommendation System</h1>
                <p className="text-sm text-slate-600">Professional automotive service solution</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-blue-600">Step {currentStep} of 4</span>
            <span className="text-sm text-slate-600">{stepTitles[currentStep - 1]}</span>
          </div>
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between mt-2 text-xs text-slate-600">
            <span className={currentStep >= 1 ? "text-blue-600 font-medium" : ""}>Vehicle Info</span>
            <span className={currentStep >= 2 ? "text-blue-600 font-medium" : ""}>Driving Conditions</span>
            <span className={currentStep >= 3 ? "text-blue-600 font-medium" : ""}>Environment</span>
            <span className={currentStep >= 4 ? "text-blue-600 font-medium" : ""}>Results</span>
          </div>
        </div>

        {/* Step Content Container */}
        <Card className="overflow-hidden">
          <CardContent className="p-8">
            {renderStepContent()}
          </CardContent>

          {/* Navigation Buttons */}
          {currentStep < 4 && (
            <div className="px-8 py-6 bg-gray-50 border-t border-gray-200 flex justify-between">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={currentStep === 1}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>
              <div className="flex space-x-3">
                <Button variant="outline">
                  <Save className="h-4 w-4 mr-2" />
                  Save Progress
                </Button>
                <Button 
                  onClick={handleNext}
                  disabled={generateRecommendation.isPending}
                >
                  {generateRecommendation.isPending ? "Generating..." : currentStep === 3 ? "Generate Recommendation" : "Next"}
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
