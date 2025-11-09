import { 
  type Vehicle, 
  type InsertVehicle,
  type ServiceRecord,
  type InsertServiceRecord,
  type CloudIntegration,
  type InsertCloudIntegration,
  type UpdateCloudIntegration,
  type Category,
  type InsertCategory,
  type CategoryServiceSchedule,
  type InsertCategoryServiceSchedule,
  type UpdateServiceRecord,
  vehicles,
  serviceRecords,
  cloudIntegrations,
  categories,
  categoryServiceSchedules
} from "@shared/schema";
import { db } from "./db";
import { eq, and, inArray } from "drizzle-orm";

export interface IStorage {
  // Vehicle operations
  getAllVehicles(): Promise<Vehicle[]>;
  getVehicle(id: string): Promise<Vehicle | undefined>;
  getVehicleByVehicleId(vehicleId: string): Promise<Vehicle | undefined>;
  createVehicle(vehicle: InsertVehicle): Promise<Vehicle>;
  createManyVehicles(vehicles: InsertVehicle[]): Promise<{ created: Vehicle[]; errors: Array<{ row: number; vehicleId: string; error: string }> }>;
  updateVehicleHours(id: string, currentHours: number): Promise<Vehicle | undefined>;
  deleteVehicle(id: string): Promise<boolean>;
  
  // Service record operations
  getAllServiceRecords(): Promise<ServiceRecord[]>;
  getServiceRecordsByVehicle(vehicleId: string): Promise<ServiceRecord[]>;
  createServiceRecord(record: InsertServiceRecord): Promise<ServiceRecord>;
  updateServiceRecord(id: string, data: UpdateServiceRecord): Promise<ServiceRecord | undefined>;
  
  // Cloud integration operations
  getAllCloudIntegrations(): Promise<CloudIntegration[]>;
  getCloudIntegration(provider: string): Promise<CloudIntegration | undefined>;
  createCloudIntegration(integration: InsertCloudIntegration): Promise<CloudIntegration>;
  updateCloudIntegration(provider: string, data: UpdateCloudIntegration): Promise<CloudIntegration | undefined>;
  deleteCloudIntegration(provider: string): Promise<boolean>;
  
  // Category operations
  getAllCategories(): Promise<Category[]>;
  getCategory(name: string): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  deleteCategory(id: string): Promise<boolean>;
  
  // Category service schedule operations
  getCategoryServiceSchedules(categoryName: string): Promise<CategoryServiceSchedule[]>;
  createCategoryServiceSchedule(schedule: InsertCategoryServiceSchedule): Promise<CategoryServiceSchedule>;
  deleteCategoryServiceSchedules(categoryName: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getAllVehicles(): Promise<Vehicle[]> {
    return await db.select().from(vehicles);
  }

  async getVehicle(id: string): Promise<Vehicle | undefined> {
    const result = await db.select().from(vehicles).where(eq(vehicles.id, id));
    return result[0];
  }

  async getVehicleByVehicleId(vehicleId: string): Promise<Vehicle | undefined> {
    const result = await db.select().from(vehicles).where(eq(vehicles.vehicleId, vehicleId));
    return result[0];
  }

  async createVehicle(vehicle: InsertVehicle): Promise<Vehicle> {
    const result = await db.insert(vehicles).values(vehicle).returning();
    return result[0];
  }

  async updateVehicleHours(id: string, currentHours: number): Promise<Vehicle | undefined> {
    const result = await db
      .update(vehicles)
      .set({ currentHours })
      .where(eq(vehicles.id, id))
      .returning();
    return result[0];
  }

  async createManyVehicles(vehiclesToCreate: InsertVehicle[]): Promise<{ created: Vehicle[]; errors: Array<{ row: number; vehicleId: string; error: string }> }> {
    const created: Vehicle[] = [];
    const errors: Array<{ row: number; vehicleId: string; error: string }> = [];

    for (let i = 0; i < vehiclesToCreate.length; i++) {
      const vehicle = vehiclesToCreate[i];
      try {
        // Check if vehicle already exists
        const existing = await this.getVehicleByVehicleId(vehicle.vehicleId);
        if (existing) {
          errors.push({
            row: i + 1,
            vehicleId: vehicle.vehicleId,
            error: "Vehicle ID already exists"
          });
          continue;
        }

        const result = await db.insert(vehicles).values(vehicle).returning();
        created.push(result[0]);
      } catch (error) {
        errors.push({
          row: i + 1,
          vehicleId: vehicle.vehicleId,
          error: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }

    return { created, errors };
  }

  async deleteVehicle(id: string): Promise<boolean> {
    const result = await db.delete(vehicles).where(eq(vehicles.id, id)).returning();
    return result.length > 0;
  }

  async getAllServiceRecords(): Promise<ServiceRecord[]> {
    return await db.select().from(serviceRecords);
  }

  async getServiceRecordsByVehicle(vehicleId: string): Promise<ServiceRecord[]> {
    return await db.select().from(serviceRecords).where(eq(serviceRecords.vehicleId, vehicleId));
  }

  async createServiceRecord(record: InsertServiceRecord): Promise<ServiceRecord> {
    const result = await db.insert(serviceRecords).values(record).returning();
    return result[0];
  }

  async updateServiceRecord(id: string, data: UpdateServiceRecord): Promise<ServiceRecord | undefined> {
    const result = await db
      .update(serviceRecords)
      .set(data)
      .where(eq(serviceRecords.id, id))
      .returning();
    return result[0];
  }

  async getAllCloudIntegrations(): Promise<CloudIntegration[]> {
    return await db.select().from(cloudIntegrations);
  }

  async getCloudIntegration(provider: string): Promise<CloudIntegration | undefined> {
    const result = await db.select().from(cloudIntegrations).where(eq(cloudIntegrations.provider, provider));
    return result[0];
  }

  async createCloudIntegration(integration: InsertCloudIntegration): Promise<CloudIntegration> {
    const result = await db.insert(cloudIntegrations).values(integration).returning();
    return result[0];
  }

  async updateCloudIntegration(provider: string, data: UpdateCloudIntegration): Promise<CloudIntegration | undefined> {
    const result = await db
      .update(cloudIntegrations)
      .set(data)
      .where(eq(cloudIntegrations.provider, provider))
      .returning();
    return result[0];
  }

  async deleteCloudIntegration(provider: string): Promise<boolean> {
    const result = await db.delete(cloudIntegrations).where(eq(cloudIntegrations.provider, provider)).returning();
    return result.length > 0;
  }

  async getAllCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async getCategory(name: string): Promise<Category | undefined> {
    const result = await db.select().from(categories).where(eq(categories.name, name));
    return result[0];
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const result = await db.insert(categories).values(category).returning();
    return result[0];
  }

  async deleteCategory(id: string): Promise<boolean> {
    const result = await db.delete(categories).where(eq(categories.id, id)).returning();
    return result.length > 0;
  }

  async getCategoryServiceSchedules(categoryName: string): Promise<CategoryServiceSchedule[]> {
    return await db.select().from(categoryServiceSchedules).where(eq(categoryServiceSchedules.categoryName, categoryName));
  }

  async createCategoryServiceSchedule(schedule: InsertCategoryServiceSchedule): Promise<CategoryServiceSchedule> {
    const result = await db.insert(categoryServiceSchedules).values(schedule).returning();
    return result[0];
  }

  async deleteCategoryServiceSchedules(categoryName: string): Promise<boolean> {
    const result = await db.delete(categoryServiceSchedules).where(eq(categoryServiceSchedules.categoryName, categoryName)).returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
