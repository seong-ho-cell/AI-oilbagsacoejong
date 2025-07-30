import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { vehicleInfoSchema, drivingConditionsSchema, environmentalFactorsSchema } from "@shared/schema";
import { z } from "zod";

const recommendationRequestSchema = z.object({
  vehicleInfo: vehicleInfoSchema,
  drivingConditions: drivingConditionsSchema,
  environmentalFactors: environmentalFactorsSchema,
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Generate oil recommendation
  app.post("/api/recommendations", async (req, res) => {
    try {
      const data = recommendationRequestSchema.parse(req.body);
      
      // This would normally call the recommendation engine
      // For now, we'll create a basic recommendation structure
      const recommendations = {
        primary: {
          viscosity: "5W-30",
          type: "Full Synthetic",
          apiRating: "SP",
          aceaRating: "A3/B4",
          brands: [
            { brand: "Mobil 1", product: "ESP Formula 5W-30", rating: 5 },
            { brand: "Castrol", product: "EDGE 5W-30", rating: 5 },
            { brand: "Shell", product: "Helix Ultra 5W-30", rating: 4.5 }
          ],
          capacity: "4.2L",
          drainInterval: "10,000 km",
          filterType: "Cartridge",
          estimatedCost: "$85-120",
          matchPercentage: 98
        },
        alternatives: [
          {
            type: "Budget Option",
            viscosity: "5W-30",
            oilType: "Synthetic Blend",
            brands: ["Valvoline MaxLife"],
            interval: "7,500 km",
            estimatedCost: "$45-65",
            matchPercentage: 85
          },
          {
            type: "Performance Option",
            viscosity: "0W-30",
            oilType: "Full Synthetic",
            brands: ["Mobil 1 Extended"],
            interval: "15,000 km",
            estimatedCost: "$110-140",
            matchPercentage: 95
          }
        ],
        reasoning: {
          vehicleFactors: [
            "Engine type requires enhanced protection",
            "Manufacturer specification calls for specified viscosity",
            "High-performance engine benefits from synthetic oil"
          ],
          drivingFactors: [
            "Driving pattern suits recommended intervals",
            "Traffic conditions affect oil stress levels",
            "Climate conditions support viscosity choice"
          ]
        }
      };

      const savedRecommendation = await storage.saveRecommendation({
        vehicleInfo: data.vehicleInfo,
        drivingConditions: data.drivingConditions,
        environmentalFactors: data.environmentalFactors,
        recommendations: recommendations,
      });

      res.json(savedRecommendation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid request data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Get recommendation by ID
  app.get("/api/recommendations/:id", async (req, res) => {
    try {
      const recommendation = await storage.getRecommendation(req.params.id);
      if (!recommendation) {
        return res.status(404).json({ message: "Recommendation not found" });
      }
      res.json(recommendation);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get all recommendations
  app.get("/api/recommendations", async (req, res) => {
    try {
      const recommendations = await storage.getUserRecommendations();
      res.json(recommendations);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
