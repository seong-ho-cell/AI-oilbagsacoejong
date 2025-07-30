import { VehicleInfo, DrivingConditions, EnvironmentalFactors } from "@shared/schema";
import { getVehicleInfo } from "../data/vehicle-database";
import { getOilCharacteristics } from "../data/oil-characteristics";

export interface OilRecommendation {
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
}

export function generateOilRecommendation(
  vehicleInfo: VehicleInfo,
  drivingConditions: DrivingConditions,
  environmentalFactors: EnvironmentalFactors
): OilRecommendation {
  // Get vehicle specific information
  const vehicleData = getVehicleInfo(vehicleInfo.manufacturer, vehicleInfo.model);
  const baseOil = (vehicleData as any)?.기본오일 || '5W-30';
  
  // Determine primary oil recommendation based on various factors
  let recommendedViscosity = baseOil;
  let oilType = 'Full Synthetic';
  
  // Adjust based on driving conditions
  if (drivingConditions.annualMileage === 'high' || drivingConditions.annualMileage === 'very-high') {
    if (baseOil === '5W-30') {
      recommendedViscosity = '5W-40'; // Higher viscosity for high mileage
    }
    oilType = 'Full Synthetic';
  }
  
  if (drivingConditions.aggressiveDrivingFrequency === 'frequently') {
    recommendedViscosity = '5W-40';
    oilType = 'Full Synthetic';
  }
  
  // Adjust based on environmental factors
  if (environmentalFactors.region === 'hot' || environmentalFactors.seasonalCharacteristics === 'hot') {
    if (recommendedViscosity === '5W-30') {
      recommendedViscosity = '5W-40';
    }
  }
  
  if (environmentalFactors.region === 'cold') {
    if (recommendedViscosity === '5W-40') {
      recommendedViscosity = '0W-30';
    } else if (recommendedViscosity === '5W-30') {
      recommendedViscosity = '0W-20';
    }
  }
  
  // Budget considerations
  if (environmentalFactors.budgetLevel === 'economy') {
    oilType = 'Synthetic Blend';
  } else if (environmentalFactors.budgetLevel === 'premium' || environmentalFactors.budgetLevel === 'no-limit') {
    oilType = 'Full Synthetic';
  }
  
  // Get oil characteristics
  const oilChar = getOilCharacteristics(recommendedViscosity);
  const recommendedBrands = oilChar?.추천브랜드 || [];
  
  // Calculate drain interval
  let drainInterval = '10,000 km';
  if (oilType === 'Full Synthetic' && environmentalFactors.maintenanceInterval === 'extended') {
    drainInterval = '15,000 km';
  } else if (environmentalFactors.maintenanceInterval === 'severe') {
    drainInterval = '7,500 km';
  }
  
  // Estimate capacity based on engine displacement
  let capacity = '4.2L';
  if (vehicleInfo.displacement) {
    const displacement = parseFloat(vehicleInfo.displacement);
    if (displacement <= 1.5) capacity = '3.5L';
    else if (displacement <= 2.0) capacity = '4.0L';
    else if (displacement <= 2.5) capacity = '4.5L';
    else if (displacement <= 3.0) capacity = '5.0L';
    else capacity = '5.5L';
  }
  
  // Estimate cost based on oil type and capacity
  let estimatedCost = '$85-120';
  if (oilType === 'Synthetic Blend') {
    estimatedCost = '$45-65';
  } else if (oilType === 'Full Synthetic' && environmentalFactors.budgetLevel === 'premium') {
    estimatedCost = '$110-140';
  }
  
  // Generate reasoning
  const vehicleFactors = [
    `${vehicleInfo.engineType} engine requires specific protection`,
    `Manufacturer specification calls for ${baseOil} viscosity`,
    `${vehicleInfo.hasTurbo ? 'Turbocharged' : 'Natural aspirated'} engine characteristics considered`
  ];
  
  const drivingFactors = [
    `${drivingConditions.drivingPattern} pattern suits recommended intervals`,
    `${drivingConditions.trafficFrequency} traffic affects oil stress levels`,
    `${environmentalFactors.seasonalCharacteristics} climate supports viscosity choice`
  ];
  
  return {
    primary: {
      viscosity: recommendedViscosity,
      type: oilType,
      apiRating: 'SP',
      aceaRating: 'A3/B4',
      brands: recommendedBrands.slice(0, 3).map(brand => ({
        brand: brand.브랜드,
        product: brand.제품명,
        rating: 5
      })),
      capacity,
      drainInterval,
      filterType: 'Cartridge',
      estimatedCost,
      matchPercentage: 98
    },
    alternatives: [
      {
        type: 'Budget Option',
        viscosity: baseOil,
        oilType: 'Synthetic Blend',
        brands: ['Valvoline MaxLife'],
        interval: '7,500 km',
        estimatedCost: '$45-65',
        matchPercentage: 85
      },
      {
        type: 'Performance Option',
        viscosity: recommendedViscosity === '5W-30' ? '0W-30' : '0W-40',
        oilType: 'Full Synthetic',
        brands: ['Mobil 1 Extended'],
        interval: '15,000 km',
        estimatedCost: '$110-140',
        matchPercentage: 95
      }
    ],
    reasoning: {
      vehicleFactors,
      drivingFactors
    }
  };
}
