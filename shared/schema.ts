import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const vehicleRecommendations = pgTable("vehicle_recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleInfo: jsonb("vehicle_info").notNull(),
  drivingConditions: jsonb("driving_conditions").notNull(),
  environmentalFactors: jsonb("environmental_factors").notNull(),
  recommendations: jsonb("recommendations").notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const vehicleInfoSchema = z.object({
  manufacturer: z.string().min(1, "제조사를 선택해주세요"),
  model: z.string().min(1, "모델을 선택해주세요"),
  year: z.string().min(1, "연식을 선택해주세요"),
  engineType: z.string().min(1, "엔진 타입을 선택해주세요"),
  displacement: z.string().optional(),
  hasTurbo: z.boolean().default(false),
  currentOil: z.string().optional(),
});

export const drivingConditionsSchema = z.object({
  annualMileage: z.string().min(1, "Annual mileage is required"),
  drivingPattern: z.string().min(1, "Driving pattern is required"),
  trafficFrequency: z.string().min(1, "Traffic frequency is required"),
  aggressiveDrivingFrequency: z.string().min(1, "Aggressive driving frequency is required"),
  highwayRatio: z.string().min(1, "Highway ratio is required"),
  shortTripFrequency: z.string().min(1, "Short trip frequency is required"),
});

export const environmentalFactorsSchema = z.object({
  region: z.string().min(1, "기후 지역을 선택해주세요"),
  seasonalCharacteristics: z.string().min(1, "계절별 온도 범위를 선택해주세요"),
  parkingEnvironment: z.string().min(1, "주차 환경을 선택해주세요"),
  maintenanceInterval: z.string().min(1, "유지보수 주기를 선택해주세요"),
  oilPreference: z.string().optional(),
  budgetLevel: z.string().min(1, "예산 수준을 선택해주세요"),
});

export const insertVehicleRecommendationSchema = createInsertSchema(vehicleRecommendations).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type VehicleInfo = z.infer<typeof vehicleInfoSchema>;
export type DrivingConditions = z.infer<typeof drivingConditionsSchema>;
export type EnvironmentalFactors = z.infer<typeof environmentalFactorsSchema>;
export type VehicleRecommendation = typeof vehicleRecommendations.$inferSelect;
export type InsertVehicleRecommendation = z.infer<typeof insertVehicleRecommendationSchema>;