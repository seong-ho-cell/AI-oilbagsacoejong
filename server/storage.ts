import { type User, type InsertUser, type VehicleRecommendation, type InsertVehicleRecommendation } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  saveRecommendation(recommendation: InsertVehicleRecommendation): Promise<VehicleRecommendation>;
  getRecommendation(id: string): Promise<VehicleRecommendation | undefined>;
  getUserRecommendations(userId?: string): Promise<VehicleRecommendation[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private recommendations: Map<string, VehicleRecommendation>;

  constructor() {
    this.users = new Map();
    this.recommendations = new Map();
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
}

export const storage = new MemStorage();
