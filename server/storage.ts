import { 
  users, 
  vehicleRecommendations, 
  engineTestPlans,
  engineTestResults,
  wearAssessments,
  type User, 
  type InsertUser, 
  type VehicleRecommendation, 
  type InsertVehicleRecommendation,
  type EngineTestPlanRecord,
  type EngineTestResultRecord,
  type WearAssessmentRecord,
  type InsertEngineTestPlan,
  type InsertEngineTestResult,
  type InsertWearAssessment
} from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  saveRecommendation(recommendation: InsertVehicleRecommendation): Promise<VehicleRecommendation>;
  getRecommendation(id: string): Promise<VehicleRecommendation | undefined>;
  getUserRecommendations(userId?: string): Promise<VehicleRecommendation[]>;
  
  // 엔진 테스트 관련 메서드
  saveEngineTestPlan(plan: InsertEngineTestPlan): Promise<EngineTestPlanRecord>;
  getEngineTestPlan(id: string): Promise<EngineTestPlanRecord | undefined>;
  getEngineTestPlansByVehicle(vehicleKey: string): Promise<EngineTestPlanRecord[]>;
  
  saveEngineTestResult(result: InsertEngineTestResult): Promise<EngineTestResultRecord>;
  getEngineTestResult(id: string): Promise<EngineTestResultRecord | undefined>;
  getEngineTestResultsByVehicle(vehicleKey: string): Promise<EngineTestResultRecord[]>;
  
  saveWearAssessment(assessment: InsertWearAssessment): Promise<WearAssessmentRecord>;
  getWearAssessment(id: string): Promise<WearAssessmentRecord | undefined>;
  getLatestWearAssessment(vehicleKey: string): Promise<WearAssessmentRecord | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private recommendations: Map<string, VehicleRecommendation>;
  private engineTestPlans: Map<string, EngineTestPlanRecord>;
  private engineTestResults: Map<string, EngineTestResultRecord>;
  private wearAssessments: Map<string, WearAssessmentRecord>;

  constructor() {
    this.users = new Map();
    this.recommendations = new Map();
    this.engineTestPlans = new Map();
    this.engineTestResults = new Map();
    this.wearAssessments = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async saveRecommendation(insertRecommendation: InsertVehicleRecommendation): Promise<VehicleRecommendation> {
    const id = randomUUID();
    const recommendation: VehicleRecommendation = {
      ...insertRecommendation,
      id,
      createdAt: new Date().toISOString(),
    };
    this.recommendations.set(id, recommendation);
    return recommendation;
  }

  async getRecommendation(id: string): Promise<VehicleRecommendation | undefined> {
    return this.recommendations.get(id);
  }

  async getUserRecommendations(userId?: string): Promise<VehicleRecommendation[]> {
    return Array.from(this.recommendations.values()).sort(
      (a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()
    );
  }

  // 엔진 테스트 계획 관련 메서드
  async saveEngineTestPlan(insertPlan: InsertEngineTestPlan): Promise<EngineTestPlanRecord> {
    const id = randomUUID();
    const plan: EngineTestPlanRecord = {
      ...insertPlan,
      id,
      createdAt: new Date().toISOString(),
      estimatedCostRange: insertPlan.estimatedCostRange ?? null,
    };
    this.engineTestPlans.set(id, plan);
    return plan;
  }

  async getEngineTestPlan(id: string): Promise<EngineTestPlanRecord | undefined> {
    return this.engineTestPlans.get(id);
  }

  async getEngineTestPlansByVehicle(vehicleKey: string): Promise<EngineTestPlanRecord[]> {
    return Array.from(this.engineTestPlans.values())
      .filter((plan) => plan.vehicleKey === vehicleKey)
      .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime());
  }

  // 엔진 테스트 결과 관련 메서드
  async saveEngineTestResult(insertResult: InsertEngineTestResult): Promise<EngineTestResultRecord> {
    const id = randomUUID();
    const result: EngineTestResultRecord = {
      ...insertResult,
      id,
      createdAt: new Date().toISOString(),
      notes: insertResult.notes ?? null,
    };
    this.engineTestResults.set(id, result);
    return result;
  }

  async getEngineTestResult(id: string): Promise<EngineTestResultRecord | undefined> {
    return this.engineTestResults.get(id);
  }

  async getEngineTestResultsByVehicle(vehicleKey: string): Promise<EngineTestResultRecord[]> {
    return Array.from(this.engineTestResults.values())
      .filter((result) => result.vehicleKey === vehicleKey)
      .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime());
  }

  // 마모 평가 관련 메서드
  async saveWearAssessment(insertAssessment: InsertWearAssessment): Promise<WearAssessmentRecord> {
    const id = randomUUID();
    const assessment: WearAssessmentRecord = {
      ...insertAssessment,
      id,
      createdAt: new Date().toISOString(),
      resultId: insertAssessment.resultId ?? null,
      cylindersAtRisk: insertAssessment.cylindersAtRisk ?? null,
      recommendedMix: insertAssessment.recommendedMix ?? null,
      finalViscosityHint: insertAssessment.finalViscosityHint ?? null,
    };
    this.wearAssessments.set(id, assessment);
    return assessment;
  }

  async getWearAssessment(id: string): Promise<WearAssessmentRecord | undefined> {
    return this.wearAssessments.get(id);
  }

  async getLatestWearAssessment(vehicleKey: string): Promise<WearAssessmentRecord | undefined> {
    const assessments = Array.from(this.wearAssessments.values())
      .filter((assessment) => assessment.vehicleKey === vehicleKey)
      .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime());
    return assessments[0] || undefined;
  }
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async saveRecommendation(insertRecommendation: InsertVehicleRecommendation): Promise<VehicleRecommendation> {
    const [recommendation] = await db
      .insert(vehicleRecommendations)
      .values(insertRecommendation)
      .returning();
    return recommendation;
  }

  async getRecommendation(id: string): Promise<VehicleRecommendation | undefined> {
    const [recommendation] = await db.select().from(vehicleRecommendations).where(eq(vehicleRecommendations.id, id));
    return recommendation || undefined;
  }

  async getUserRecommendations(userId?: string): Promise<VehicleRecommendation[]> {
    const recommendations = await db.select().from(vehicleRecommendations).orderBy(vehicleRecommendations.createdAt);
    return recommendations.reverse(); // Most recent first
  }

  // 엔진 테스트 계획 관련 메서드
  async saveEngineTestPlan(insertPlan: InsertEngineTestPlan): Promise<EngineTestPlanRecord> {
    const [plan] = await db
      .insert(engineTestPlans)
      .values(insertPlan)
      .returning();
    return plan;
  }

  async getEngineTestPlan(id: string): Promise<EngineTestPlanRecord | undefined> {
    const [plan] = await db.select().from(engineTestPlans).where(eq(engineTestPlans.id, id));
    return plan || undefined;
  }

  async getEngineTestPlansByVehicle(vehicleKey: string): Promise<EngineTestPlanRecord[]> {
    const plans = await db
      .select()
      .from(engineTestPlans)
      .where(eq(engineTestPlans.vehicleKey, vehicleKey))
      .orderBy(desc(engineTestPlans.createdAt));
    return plans;
  }

  // 엔진 테스트 결과 관련 메서드
  async saveEngineTestResult(insertResult: InsertEngineTestResult): Promise<EngineTestResultRecord> {
    const [result] = await db
      .insert(engineTestResults)
      .values(insertResult)
      .returning();
    return result;
  }

  async getEngineTestResult(id: string): Promise<EngineTestResultRecord | undefined> {
    const [result] = await db.select().from(engineTestResults).where(eq(engineTestResults.id, id));
    return result || undefined;
  }

  async getEngineTestResultsByVehicle(vehicleKey: string): Promise<EngineTestResultRecord[]> {
    const results = await db
      .select()
      .from(engineTestResults)
      .where(eq(engineTestResults.vehicleKey, vehicleKey))
      .orderBy(desc(engineTestResults.createdAt));
    return results;
  }

  // 마모 평가 관련 메서드
  async saveWearAssessment(insertAssessment: InsertWearAssessment): Promise<WearAssessmentRecord> {
    const [assessment] = await db
      .insert(wearAssessments)
      .values(insertAssessment)
      .returning();
    return assessment;
  }

  async getWearAssessment(id: string): Promise<WearAssessmentRecord | undefined> {
    const [assessment] = await db.select().from(wearAssessments).where(eq(wearAssessments.id, id));
    return assessment || undefined;
  }

  async getLatestWearAssessment(vehicleKey: string): Promise<WearAssessmentRecord | undefined> {
    const [assessment] = await db
      .select()
      .from(wearAssessments)
      .where(eq(wearAssessments.vehicleKey, vehicleKey))
      .orderBy(desc(wearAssessments.createdAt))
      .limit(1);
    return assessment || undefined;
  }
}

// 임시로 메모리 스토리지 사용 (데이터베이스 엔드포인트 비활성화 문제 해결용)
export const storage = new MemStorage();
