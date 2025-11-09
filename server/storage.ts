import { 
  type Vehicle, 
  type InsertVehicle,
  type ServiceRecord,
  type InsertServiceRecord,
  type ServiceHistory,
  type InsertServiceHistory,
  type CloudIntegration,
  type InsertCloudIntegration,
  type UpdateCloudIntegration,
  type Category,
  type InsertCategory,
  type CategoryServiceSchedule,
  type InsertCategoryServiceSchedule,
  type UpdateServiceRecord,
  type User,
  type UpsertUser,
  type Tyre,
  type InsertTyre,
  type Battery,
  type InsertBattery,
  type Maintenance,
  type InsertMaintenance,
  type MaintenancePart,
  type InsertMaintenancePart,
  vehicles,
  serviceRecords,
  serviceHistory,
  cloudIntegrations,
  categories,
  categoryServiceSchedules,
  users,
  tyres,
  batteries,
  maintenance,
  maintenanceParts
} from "@shared/schema";
import { db } from "./db";
import { eq, and, inArray, desc, sql } from "drizzle-orm";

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
  
  // Service history operations
  getServiceHistory(vehicleId: string): Promise<ServiceHistory[]>;
  createServiceHistory(history: InsertServiceHistory): Promise<ServiceHistory>;
  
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
  updateCategoryServiceSchedule(id: string, schedule: Partial<InsertCategoryServiceSchedule>): Promise<CategoryServiceSchedule | undefined>;
  deleteCategoryServiceSchedule(id: string): Promise<boolean>;
  deleteCategoryServiceSchedules(categoryName: string): Promise<boolean>;
  
  // User operations
  getAllUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Tyre operations
  getAllTyres(): Promise<Tyre[]>;
  getTyre(id: string): Promise<Tyre | undefined>;
  createTyre(tyre: InsertTyre): Promise<Tyre>;
  deleteTyre(id: string): Promise<boolean>;
  getTyreStats(): Promise<{ recent: number; medium: number; old: number }>;
  
  // Battery operations
  getAllBatteries(): Promise<Battery[]>;
  getBattery(id: string): Promise<Battery | undefined>;
  createBattery(battery: InsertBattery): Promise<Battery>;
  deleteBattery(id: string): Promise<boolean>;
  getBatteryStats(): Promise<{ recent: number; medium: number; old: number }>;
  
  // Maintenance operations
  getAllMaintenance(): Promise<Maintenance[]>;
  getMaintenance(id: string): Promise<Maintenance | undefined>;
  getMaintenanceByVehicleId(vehicleId: string): Promise<Maintenance[]>;
  createMaintenance(record: InsertMaintenance): Promise<Maintenance>;
  createMaintenanceWithParts(mainData: InsertMaintenance, additionalParts: Array<Omit<InsertMaintenancePart, 'maintenanceId'>>): Promise<{ maintenance: Maintenance; parts: MaintenancePart[] }>;
  updateMaintenance(id: string, record: Partial<InsertMaintenance>): Promise<Maintenance | undefined>;
  deleteMaintenance(id: string): Promise<boolean>;
  getMaintenanceCostSummary(vehicleId?: string): Promise<{
    totalCost: number;
    averageCostPerVehicle: number;
    vehicleCount: number;
    recordCount: number;
    costsByVehicle: Array<{
      vehicleId: string;
      category: string;
      totalCost: number;
      recordCount: number;
      lastMaintenanceDate: Date | null;
      currentHours: number;
    }>;
  }>;
  getVehicleMaintenanceBreakdown(vehicleId: string): Promise<Array<{
    id: string;
    partName: string;
    price: number;
    mechanicName: string;
    maintenanceDate: Date;
    notes: string | null;
  }>>;
  
  // Maintenance parts operations
  getMaintenanceParts(maintenanceId: string): Promise<MaintenancePart[]>;
  createMaintenancePart(part: InsertMaintenancePart): Promise<MaintenancePart>;
  deleteMaintenancePart(id: string): Promise<boolean>;
  
  // Maintenance analytics operations
  getMaintenanceTimeSeries(days: number): Promise<Array<{
    date: string;
    cost: number;
  }>>;
  getMaintenanceCategoryStats(): Promise<Array<{
    category: string;
    totalCost: number;
    recordCount: number;
    vehicleCount: number;
  }>>;
  getMaintenanceMechanicStats(): Promise<Array<{
    mechanicName: string;
    totalCost: number;
    recordCount: number;
    avgCostPerRecord: number;
  }>>;
  getMaintenanceInsights(): Promise<{
    topCostVehicles: Array<{ vehicleId: string; category: string; totalCost: number; recordCount: number }>;
    topCostCategories: Array<{ category: string; totalCost: number; vehicleCount: number }>;
    recentHighCostRecords: Array<{ vehicleId: string; partName: string; cost: number; date: Date; daysAgo: number }>;
  }>;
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
    console.log(`[Storage] Updating service record ${id} with data:`, data);
    
    const currentRecord = await db
      .select()
      .from(serviceRecords)
      .where(eq(serviceRecords.id, id))
      .limit(1);
    
    console.log(`[Storage] Current record:`, currentRecord[0]);
    
    if (currentRecord.length > 0 && currentRecord[0]) {
      const record = currentRecord[0];
      const shouldCreateHistory = record.lastServiceHours > 0 || record.lastServiceDate;
      console.log(`[Storage] Should create history: ${shouldCreateHistory} (hours: ${record.lastServiceHours}, date: ${record.lastServiceDate})`);
      
      if (shouldCreateHistory) {
        console.log(`[Storage] Creating history entry for service type: ${record.serviceType}`);
        try {
          const historyEntry = await this.createServiceHistory({
            vehicleId: record.vehicleId,
            serviceType: record.serviceType,
            serviceHours: record.lastServiceHours,
            serviceDate: record.lastServiceDate,
            interval: record.interval,
          });
          console.log(`[Storage] History entry created:`, historyEntry.id);
        } catch (error) {
          console.error(`[Storage] Error creating history:`, error);
          throw error;
        }
      }
    }
    
    const result = await db
      .update(serviceRecords)
      .set(data)
      .where(eq(serviceRecords.id, id))
      .returning();
    console.log(`[Storage] Service record updated:`, result[0]);
    return result[0];
  }

  async getServiceHistory(vehicleId: string): Promise<ServiceHistory[]> {
    return await db
      .select()
      .from(serviceHistory)
      .where(eq(serviceHistory.vehicleId, vehicleId))
      .orderBy(desc(serviceHistory.createdAt));
  }

  async createServiceHistory(history: InsertServiceHistory): Promise<ServiceHistory> {
    const result = await db.insert(serviceHistory).values(history).returning();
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

  async updateCategoryServiceSchedule(id: string, schedule: Partial<InsertCategoryServiceSchedule>): Promise<CategoryServiceSchedule | undefined> {
    const result = await db.update(categoryServiceSchedules)
      .set(schedule)
      .where(eq(categoryServiceSchedules.id, id))
      .returning();
    return result[0] || undefined;
  }

  async deleteCategoryServiceSchedule(id: string): Promise<boolean> {
    const result = await db.delete(categoryServiceSchedules).where(eq(categoryServiceSchedules.id, id)).returning();
    return result.length > 0;
  }

  async deleteCategoryServiceSchedules(categoryName: string): Promise<boolean> {
    const result = await db.delete(categoryServiceSchedules).where(eq(categoryServiceSchedules.categoryName, categoryName)).returning();
    return result.length > 0;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          firstName: userData.firstName,
          lastName: userData.lastName,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getAllTyres(): Promise<Tyre[]> {
    return await db.select().from(tyres);
  }

  async getTyre(id: string): Promise<Tyre | undefined> {
    const result = await db.select().from(tyres).where(eq(tyres.id, id));
    return result[0];
  }

  async createTyre(tyre: InsertTyre): Promise<Tyre> {
    const result = await db.insert(tyres).values(tyre).returning();
    return result[0];
  }

  async deleteTyre(id: string): Promise<boolean> {
    const result = await db.delete(tyres).where(eq(tyres.id, id)).returning();
    return result.length > 0;
  }

  async getTyreStats(): Promise<{ recent: number; medium: number; old: number }> {
    const result = await db.select({
      recent: sql<number>`COUNT(*) FILTER (WHERE fitting_date >= NOW() - INTERVAL '1 month')`,
      medium: sql<number>`COUNT(*) FILTER (WHERE fitting_date > NOW() - INTERVAL '6 months' AND fitting_date < NOW() - INTERVAL '1 month')`,
      old: sql<number>`COUNT(*) FILTER (WHERE fitting_date <= NOW() - INTERVAL '6 months')`,
    }).from(tyres);
    
    return {
      recent: Number(result[0]?.recent || 0),
      medium: Number(result[0]?.medium || 0),
      old: Number(result[0]?.old || 0),
    };
  }

  async getAllBatteries(): Promise<Battery[]> {
    return await db.select().from(batteries);
  }

  async getBattery(id: string): Promise<Battery | undefined> {
    const result = await db.select().from(batteries).where(eq(batteries.id, id));
    return result[0];
  }

  async createBattery(battery: InsertBattery): Promise<Battery> {
    const result = await db.insert(batteries).values(battery).returning();
    return result[0];
  }

  async deleteBattery(id: string): Promise<boolean> {
    const result = await db.delete(batteries).where(eq(batteries.id, id)).returning();
    return result.length > 0;
  }

  async getBatteryStats(): Promise<{ recent: number; medium: number; old: number }> {
    const result = await db.select({
      recent: sql<number>`COUNT(*) FILTER (WHERE fitting_date >= NOW() - INTERVAL '1 month')`,
      medium: sql<number>`COUNT(*) FILTER (WHERE fitting_date > NOW() - INTERVAL '6 months' AND fitting_date < NOW() - INTERVAL '1 month')`,
      old: sql<number>`COUNT(*) FILTER (WHERE fitting_date <= NOW() - INTERVAL '6 months')`,
    }).from(batteries);
    
    return {
      recent: Number(result[0]?.recent || 0),
      medium: Number(result[0]?.medium || 0),
      old: Number(result[0]?.old || 0),
    };
  }

  async getAllMaintenance(): Promise<Maintenance[]> {
    return await db.select().from(maintenance).orderBy(desc(maintenance.maintenanceDate));
  }

  async getMaintenance(id: string): Promise<Maintenance | undefined> {
    const result = await db.select().from(maintenance).where(eq(maintenance.id, id));
    return result[0];
  }

  async createMaintenance(record: InsertMaintenance): Promise<Maintenance> {
    const result = await db.insert(maintenance).values(record).returning();
    return result[0];
  }

  async createMaintenanceWithParts(mainData: InsertMaintenance, additionalParts: Array<Omit<InsertMaintenancePart, 'maintenanceId'>>): Promise<{ maintenance: Maintenance; parts: MaintenancePart[] }> {
    return await db.transaction(async (tx) => {
      const maintenanceResult = await tx.insert(maintenance).values(mainData).returning();
      const maintenanceRecord = maintenanceResult[0];

      let createdParts: MaintenancePart[] = [];
      if (additionalParts && additionalParts.length > 0) {
        const partsToInsert = additionalParts.map(part => ({
          ...part,
          maintenanceId: maintenanceRecord.id,
        }));
        
        createdParts = await tx.insert(maintenanceParts).values(partsToInsert).returning();
      }

      return { maintenance: maintenanceRecord, parts: createdParts };
    });
  }

  async updateMaintenance(id: string, record: Partial<InsertMaintenance>): Promise<Maintenance | undefined> {
    const result = await db
      .update(maintenance)
      .set(record)
      .where(eq(maintenance.id, id))
      .returning();
    return result[0];
  }

  async deleteMaintenance(id: string): Promise<boolean> {
    const result = await db.delete(maintenance).where(eq(maintenance.id, id)).returning();
    return result.length > 0;
  }

  async getMaintenanceByVehicleId(vehicleId: string): Promise<Maintenance[]> {
    return await db
      .select()
      .from(maintenance)
      .where(eq(maintenance.vehicleId, vehicleId))
      .orderBy(desc(maintenance.maintenanceDate));
  }

  async getMaintenanceCostSummary(vehicleId?: string): Promise<{
    totalCost: number;
    averageCostPerVehicle: number;
    vehicleCount: number;
    recordCount: number;
    costsByVehicle: Array<{
      vehicleId: string;
      category: string;
      totalCost: number;
      recordCount: number;
      lastMaintenanceDate: Date | null;
      currentHours: number;
    }>;
  }> {
    let query = db
      .select({
        vehicleId: vehicles.vehicleId,
        category: vehicles.category,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}::numeric), 0)`,
        recordCount: sql<number>`COUNT(${maintenance.id})`,
        lastMaintenanceDate: sql<Date | null>`MAX(${maintenance.maintenanceDate})`,
        currentHours: vehicles.currentHours,
      })
      .from(vehicles)
      .leftJoin(maintenance, eq(vehicles.id, maintenance.vehicleId))
      .groupBy(vehicles.id, vehicles.vehicleId, vehicles.category, vehicles.currentHours)
      .orderBy(sql`SUM(${maintenance.price}::numeric) DESC NULLS LAST`)
      .$dynamic();

    if (vehicleId) {
      query = query.where(eq(vehicles.id, vehicleId));
    }

    const costsByVehicle = await query;

    const totalCost = costsByVehicle.reduce((sum, v) => sum + Number(v.totalCost), 0);
    const vehiclesWithMaintenance = costsByVehicle.filter(v => Number(v.recordCount) > 0);
    const totalRecords = costsByVehicle.reduce((sum, v) => sum + Number(v.recordCount), 0);

    return {
      totalCost: Number(totalCost.toFixed(2)),
      averageCostPerVehicle: vehiclesWithMaintenance.length > 0 
        ? Number((totalCost / vehiclesWithMaintenance.length).toFixed(2))
        : 0,
      vehicleCount: vehiclesWithMaintenance.length,
      recordCount: totalRecords,
      costsByVehicle: costsByVehicle.map(v => ({
        vehicleId: v.vehicleId,
        category: v.category,
        totalCost: Number(Number(v.totalCost).toFixed(2)),
        recordCount: Number(v.recordCount),
        lastMaintenanceDate: v.lastMaintenanceDate,
        currentHours: v.currentHours,
      })),
    };
  }

  async getVehicleMaintenanceBreakdown(vehicleId: string): Promise<Array<{
    id: string;
    partName: string;
    price: number;
    mechanicName: string;
    maintenanceDate: Date;
    notes: string | null;
  }>> {
    const records = await db
      .select({
        id: maintenance.id,
        partName: maintenance.partName,
        price: maintenance.price,
        mechanicName: maintenance.mechanicName,
        maintenanceDate: maintenance.maintenanceDate,
        notes: maintenance.notes,
      })
      .from(maintenance)
      .where(eq(maintenance.vehicleId, vehicleId))
      .orderBy(desc(maintenance.maintenanceDate));

    return records.map(r => ({
      ...r,
      price: Number(r.price),
    }));
  }

  async getMaintenanceParts(maintenanceId: string): Promise<MaintenancePart[]> {
    return await db.select().from(maintenanceParts).where(eq(maintenanceParts.maintenanceId, maintenanceId));
  }

  async createMaintenancePart(part: InsertMaintenancePart): Promise<MaintenancePart> {
    const result = await db.insert(maintenanceParts).values(part).returning();
    return result[0];
  }

  async deleteMaintenancePart(id: string): Promise<boolean> {
    const result = await db.delete(maintenanceParts).where(eq(maintenanceParts.id, id)).returning();
    return result.length > 0;
  }

  async getMaintenanceTimeSeries(days: number): Promise<Array<{ date: string; cost: number }>> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    // Get main maintenance records
    const records = await db
      .select({
        maintenanceDate: maintenance.maintenanceDate,
        price: maintenance.price,
      })
      .from(maintenance)
      .where(sql`${maintenance.maintenanceDate} >= ${cutoffDate}`);

    // Get parts costs by joining with maintenance table to get dates
    const parts = await db
      .select({
        maintenanceDate: maintenance.maintenanceDate,
        price: maintenanceParts.price,
      })
      .from(maintenanceParts)
      .innerJoin(maintenance, eq(maintenanceParts.maintenanceId, maintenance.id))
      .where(sql`${maintenance.maintenanceDate} >= ${cutoffDate}`);

    const costByDate = new Map<string, number>();

    for (const record of records) {
      const dateStr = record.maintenanceDate.toISOString().split('T')[0];
      costByDate.set(dateStr, (costByDate.get(dateStr) || 0) + Number(record.price));
    }

    for (const part of parts) {
      const dateStr = part.maintenanceDate.toISOString().split('T')[0];
      costByDate.set(dateStr, (costByDate.get(dateStr) || 0) + Number(part.price));
    }

    const result = Array.from(costByDate.entries())
      .map(([date, cost]) => ({ date, cost: Number(cost.toFixed(2)) }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return result;
  }

  async getMaintenanceCategoryStats(): Promise<Array<{
    category: string;
    totalCost: number;
    recordCount: number;
    vehicleCount: number;
  }>> {
    const stats = await db
      .select({
        category: maintenance.category,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}), 0)`,
        recordCount: sql<number>`COUNT(*)`,
        vehicleCount: sql<number>`COUNT(DISTINCT ${maintenance.vehicleId})`,
      })
      .from(maintenance)
      .groupBy(maintenance.category);

    return stats.map(s => ({
      category: s.category,
      totalCost: Number(Number(s.totalCost).toFixed(2)),
      recordCount: Number(s.recordCount),
      vehicleCount: Number(s.vehicleCount),
    }));
  }

  async getMaintenanceMechanicStats(): Promise<Array<{
    mechanicName: string;
    totalCost: number;
    recordCount: number;
    avgCostPerRecord: number;
  }>> {
    const stats = await db
      .select({
        mechanicName: maintenance.mechanicName,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}), 0)`,
        recordCount: sql<number>`COUNT(*)`,
      })
      .from(maintenance)
      .groupBy(maintenance.mechanicName);

    return stats.map(s => ({
      mechanicName: s.mechanicName,
      totalCost: Number(Number(s.totalCost).toFixed(2)),
      recordCount: Number(s.recordCount),
      avgCostPerRecord: Number((Number(s.totalCost) / Number(s.recordCount)).toFixed(2)),
    })).sort((a, b) => b.totalCost - a.totalCost);
  }

  async getMaintenanceInsights(): Promise<{
    topCostVehicles: Array<{ vehicleId: string; category: string; totalCost: number; recordCount: number }>;
    topCostCategories: Array<{ category: string; totalCost: number; vehicleCount: number }>;
    recentHighCostRecords: Array<{ vehicleId: string; partName: string; cost: number; date: Date; daysAgo: number }>;
  }> {
    const topCostVehicles = await db
      .select({
        vehicleId: vehicles.vehicleId,
        category: vehicles.category,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}), 0)`,
        recordCount: sql<number>`COUNT(${maintenance.id})`,
      })
      .from(vehicles)
      .leftJoin(maintenance, eq(vehicles.id, maintenance.vehicleId))
      .groupBy(vehicles.id, vehicles.vehicleId, vehicles.category)
      .orderBy(sql`COALESCE(SUM(${maintenance.price}), 0) DESC`)
      .limit(5);

    const topCostCategories = await db
      .select({
        category: maintenance.category,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}), 0)`,
        vehicleCount: sql<number>`COUNT(DISTINCT ${maintenance.vehicleId})`,
      })
      .from(maintenance)
      .groupBy(maintenance.category)
      .orderBy(sql`COALESCE(SUM(${maintenance.price}), 0) DESC`)
      .limit(5);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentRecords = await db
      .select({
        vehicleId: vehicles.vehicleId,
        partName: maintenance.partName,
        price: maintenance.price,
        maintenanceDate: maintenance.maintenanceDate,
      })
      .from(maintenance)
      .leftJoin(vehicles, eq(maintenance.vehicleId, vehicles.id))
      .where(sql`${maintenance.maintenanceDate} >= ${thirtyDaysAgo}`)
      .orderBy(desc(maintenance.price))
      .limit(5);

    return {
      topCostVehicles: topCostVehicles.map(v => ({
        vehicleId: v.vehicleId,
        category: v.category,
        totalCost: Number(Number(v.totalCost).toFixed(2)),
        recordCount: Number(v.recordCount),
      })),
      topCostCategories: topCostCategories.map(c => ({
        category: c.category,
        totalCost: Number(Number(c.totalCost).toFixed(2)),
        vehicleCount: Number(c.vehicleCount),
      })),
      recentHighCostRecords: recentRecords.map(r => {
        const daysAgo = Math.floor((new Date().getTime() - r.maintenanceDate.getTime()) / (1000 * 60 * 60 * 24));
        return {
          vehicleId: r.vehicleId || 'Unknown',
          partName: r.partName,
          cost: Number(r.price),
          date: r.maintenanceDate,
          daysAgo,
        };
      }),
    };
  }
}

export const storage = new DatabaseStorage();
