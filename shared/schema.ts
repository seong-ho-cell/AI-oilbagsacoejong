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

export const engineTestPlans = pgTable("engine_test_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleKey: text("vehicle_key").notNull(), // hash of manufacturer+model+year+engineType
  odometerKm: integer("odometer_km").notNull(),
  symptoms: jsonb("symptoms").notNull(), // string[]
  equipment: jsonb("equipment").notNull(), // equipment available
  budgetLevel: text("budget_level").notNull(),
  timeAvailable: text("time_available").notNull(),
  testSteps: jsonb("test_steps").notNull(), // detailed test plan
  estimatedCostRange: text("estimated_cost_range"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const engineTestResults = pgTable("engine_test_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleKey: text("vehicle_key").notNull(),
  odometerKm: integer("odometer_km").notNull(),
  readings: jsonb("readings").notNull(), // all test measurements
  notes: text("notes"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const wearAssessments = pgTable("wear_assessments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleKey: text("vehicle_key").notNull(),
  resultId: varchar("result_id").references(() => engineTestResults.id),
  wearScore: integer("wear_score").notNull(), // 0-100
  wearLevel: text("wear_level").notNull(), // low|moderate|high
  cylindersAtRisk: jsonb("cylinders_at_risk"), // number[]
  suspectedRootCauses: jsonb("suspected_root_causes").notNull(), // string[]
  confidence: integer("confidence").notNull(), // 0-100
  recommendedMix: text("recommended_mix"), // e.g., "70:30"
  finalViscosityHint: text("final_viscosity_hint"), // e.g., "5W-33"
  intervalAdjustmentPct: integer("interval_adjustment_pct").notNull(), // -50 to +30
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
  engineDisplacement: z.coerce.number().min(0.5, "엔진 배기량을 입력해주세요").max(10.0, "엔진 배기량이 너무 큽니다"),
  mileageRange: z.string().min(1, "주행거리를 선택해주세요"),
  hasTurbo: z.boolean().default(false),
  currentOil: z.string().optional(),
});

export const drivingConditionsSchema = z.object({
  engineHours: z.coerce.number().min(0.1, "주행시간을 입력해주세요").max(100000, "주행시간이 너무 큽니다"),
  distanceKm: z.coerce.number().min(1, "주행거리를 입력해주세요").max(1000000, "주행거리가 너무 큽니다"),
  avgFuelEconomy: z.coerce.number().min(0.1, "평균연비를 입력해주세요").max(50, "평균연비가 비정상적입니다"),
  avgSpeed: z.coerce.number().min(0.1, "평균속도를 입력해주세요").max(200, "평균속도가 비정상적입니다"),
});

export const environmentalFactorsSchema = z.object({
  maintenanceInterval: z.string().min(1, "교환주기를 선택해주세요"),
  oilPreference: z.string().min(1, "오일 타입을 선택해주세요"),
  // 한국 4계절 기후 특성을 기본값으로 처리
  region: z.string().default("korean-four-seasons"),
  seasonalCharacteristics: z.string().default("moderate"), // -20°C ~ 35°C
  parkingEnvironment: z.string().default("mixed"),
  budgetLevel: z.string().default("standard"),
});

export const insertVehicleRecommendationSchema = createInsertSchema(vehicleRecommendations).omit({
  id: true,
  createdAt: true,
});

// 엔진 테스트 관련 스키마
export const engineTestRequestSchema = z.object({
  vehicleInfo: vehicleInfoSchema,
  odometerKm: z.number().min(0, "주행거리는 0 이상이어야 합니다"),
  symptoms: z.array(z.string()).default([]),
  equipment: z.object({
    "OBD2 스캐너": z.boolean().default(false),
    "압축 게이지": z.boolean().default(false),
    "누설 검사기": z.boolean().default(false),
    "오일압력 게이지": z.boolean().default(false),
    "보어스코프": z.boolean().default(false),
    "오일분석 키트": z.boolean().default(false),
  }),
  budgetLevel: z.enum(["basic", "standard", "premium"]),
  timeAvailable: z.enum(["1시간 이내", "2-4시간", "하루 종일", "여러 날"]),
  // 기통별 분석 전용 필드 (엔진 테스트에만 사용)
  cylinderCount: z.number().min(2).max(16).optional(), // 2~16기통
});

export const testStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  tools: z.array(z.string()),
  durationMin: z.number(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  safetyNotes: z.string(),
  dataToCapture: z.array(z.string()),
  priorityOrder: z.number(),
});

export const engineTestPlanSchema = z.object({
  steps: z.array(testStepSchema),
  estimatedCostRange: z.string(),
  totalDurationMin: z.number(),
  difficultyLevel: z.enum(["easy", "medium", "hard"]),
});

export const testReadingsSchema = z.object({
  compressionPsi: z.array(z.number()).optional(),
  leakDownPct: z.array(z.number()).optional(),
  oilPressureHotIdle: z.number().optional(),
  oilPressure3000: z.number().optional(),
  uoa: z.object({
    Fe: z.number().optional(),
    Cu: z.number().optional(),
    Pb: z.number().optional(),
    Al: z.number().optional(),
    Si: z.number().optional(),
    viscosity100C: z.number().optional(),
    fuelPct: z.number().optional(),
    waterPct: z.number().optional(),
    TBN: z.number().optional(),
    TAN: z.number().optional(),
    sootPct: z.number().optional(),
    oxidation: z.number().optional(),
    nitration: z.number().optional(),
  }).optional(),
  misfireCounts: z.array(z.number()).optional(),
  dtcs: z.array(z.string()).optional(),
  blowBy: z.enum(["none", "low", "medium", "high"]).optional(),
  borescopeFindings: z.enum(["normal", "varnish", "scuffing", "scored"]).optional(),
  
  // 기통별 상세 분석 데이터
  cylinderAnalysis: z.object({
    cylinderTemperatures: z.array(z.number()).optional(), // 기통별 온도 (°C)
    cylinderVibration: z.array(z.number()).optional(), // 기통별 진동 수준 (0-100)
    cylinderNoiseLevel: z.array(z.number()).optional(), // 기통별 노이즈 (dB)
    cylinderOilConsumption: z.array(z.number()).optional(), // 기통별 오일 소모량 (ml/1000km)
    cylinderCombustionQuality: z.array(z.enum(["excellent", "good", "fair", "poor"])).optional(), // 기통별 연소 품질
    cylinderCarbonDeposit: z.array(z.enum(["minimal", "light", "moderate", "heavy"])).optional(), // 기통별 카본 축적
    cylinderWearPattern: z.array(z.enum(["normal", "irregular", "excessive"])).optional(), // 기통별 마모 패턴
  }).optional(),
});

export const engineTestResultSchema = z.object({
  vehicleKey: z.string(),
  odometerKm: z.number().min(0),
  testDate: z.string().optional(),
  readings: testReadingsSchema,
  notes: z.string().optional(),
});

export const wearAssessmentSchema = z.object({
  wearScore: z.number().min(0).max(100),
  wearLevel: z.enum(["low", "moderate", "high"]),
  cylindersAtRisk: z.array(z.number()).optional(),
  suspectedRootCauses: z.array(z.string()),
  confidence: z.number().min(0).max(100),
  recommendedMix: z.string().optional(),
  finalViscosityHint: z.string().optional(),
  intervalAdjustmentPct: z.number().min(-50).max(30),
});

export const insertEngineTestPlanSchema = createInsertSchema(engineTestPlans).omit({
  id: true,
  createdAt: true,
});

export const insertEngineTestResultSchema = createInsertSchema(engineTestResults).omit({
  id: true,
  createdAt: true,
});

export const insertWearAssessmentSchema = createInsertSchema(wearAssessments).omit({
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

// 엔진 테스트 관련 타입
export type EngineTestRequest = z.infer<typeof engineTestRequestSchema>;
export type TestStep = z.infer<typeof testStepSchema>;
export type EngineTestPlan = z.infer<typeof engineTestPlanSchema>;
export type TestReadings = z.infer<typeof testReadingsSchema>;
export type EngineTestResult = z.infer<typeof engineTestResultSchema>;
export type WearAssessment = z.infer<typeof wearAssessmentSchema>;
export type EngineTestPlanRecord = typeof engineTestPlans.$inferSelect;
export type EngineTestResultRecord = typeof engineTestResults.$inferSelect;
export type WearAssessmentRecord = typeof wearAssessments.$inferSelect;
export type InsertEngineTestPlan = z.infer<typeof insertEngineTestPlanSchema>;
export type InsertEngineTestResult = z.infer<typeof insertEngineTestResultSchema>;
export type InsertWearAssessment = z.infer<typeof insertWearAssessmentSchema>;