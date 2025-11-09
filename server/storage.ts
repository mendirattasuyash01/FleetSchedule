import { 
  type Vehicle, 
  type InsertVehicle,
  type ServiceRecord,
  type InsertServiceRecord,
  vehicles,
  serviceRecords
} from "@shared/schema";
import { db } from "./db";
import { eq, and, inArray } from "drizzle-orm";

export interface IStorage {
  // Vehicle operations
  getAllVehicles(): Promise<Vehicle[]>;
  getVehicle(id: string): Promise<Vehicle | undefined>;
  getVehicleByVehicleId(vehicleId: string): Promise<Vehicle | undefined>;
  createVehicle(vehicle: InsertVehicle): Promise<Vehicle>;
  updateVehicleHours(id: string, currentHours: number): Promise<Vehicle | undefined>;
  
  // Service record operations
  getAllServiceRecords(): Promise<ServiceRecord[]>;
  getServiceRecordsByVehicle(vehicleId: string): Promise<ServiceRecord[]>;
  createServiceRecord(record: InsertServiceRecord): Promise<ServiceRecord>;
  updateServiceRecord(id: string, lastServiceHours: number): Promise<ServiceRecord | undefined>;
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

  async updateServiceRecord(id: string, lastServiceHours: number): Promise<ServiceRecord | undefined> {
    const result = await db
      .update(serviceRecords)
      .set({ lastServiceHours })
      .where(eq(serviceRecords.id, id))
      .returning();
    return result[0];
  }
}

export const storage = new DatabaseStorage();
