import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertVehicleSchema, insertServiceRecordSchema, insertTyreSchema, insertBatterySchema, insertMaintenanceSchema, insertMaintenanceWithPartsSchema, insertMaintenancePartSchema, insertSiteSchema, updateSiteSchema, type SiteScope, type SiteAccessContext } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import { Readable } from "stream";
import * as XLSX from "xlsx";
import { setupAuth, isAuthenticated, isOwner } from "./replitAuth";
import { setupWebSocket, broadcast } from "./websocket";

// Export storage for use in other modules
export { storage };

function buildSiteScope(user: any, siteId?: string): SiteScope {
  //  Ensure middleware has loaded site info
  if (!user.allowedSites) {
    throw new Error("Site access not initialized - loadUserSites middleware must run first");
  }
  
  if (user.role === "owner") {
    // Owners can see all sites or a specific site
    return {
      includeAll: !siteId,
      siteId: siteId || undefined,
    };
  } else {
    // Non-owners: validate siteId is in their allowed sites
    const allowedSites = user.allowedSites;
    
    if (siteId && !allowedSites.includes(siteId)) {
      throw new Error("Access denied: You do not have permission to access this site");
    }
    
    const validatedSiteId = siteId || (allowedSites.length > 0 ? allowedSites[0] : undefined);
    
    return {
      includeAll: false,
      siteId: validatedSiteId,
    };
  }
}

// Middleware to load user's allowed sites and attach to request
async function loadUserSites(req: any, res: any, next: any) {
  if (!req.user) {
    return next();
  }
  
  try {
    if (req.user.role === "owner") {
      // Owners can access all sites
      req.user.allowedSites = [];
    } else {
      // Regular users - fetch their allowed sites
      const userSites = await storage.getSitesForUser(req.user.claims.sub);
      req.user.allowedSites = userSites.map((site: any) => site.id);
      
      // If no sites assigned, deny access
      if (req.user.allowedSites.length === 0) {
        res.status(403).json({ 
          message: "Access denied: No sites assigned to your account. Please contact the owner to get site access." 
        });
        return;
      }
    }
    next();
  } catch (error) {
    console.error("Error loading user sites:", error);
    next(error);
  }
}

function buildSiteAccessContext(user: any, siteId?: string): SiteAccessContext {
  // Ensure middleware has loaded site info
  if (!user.allowedSites) {
    throw new Error("Site access not initialized - loadUserSites middleware must run first");
  }
  
  const allowedSites = user.allowedSites;
  
  // For owners, allowedSiteIds is empty (they can access all sites)
  if (user.role === "owner") {
    const defaultSiteId = siteId || DEFAULT_SITE_ID;
    return {
      userId: user.id,
      role: user.role,
      allowedSiteIds: [],
      defaultSiteId,
    };
  }
  
  // For regular users, validate siteId is in their allowed sites
  if (siteId && !allowedSites.includes(siteId)) {
    throw new Error("Access denied: You do not have permission to access this site");
  }
  
  const defaultSiteId = siteId || (allowedSites.length > 0 ? allowedSites[0] : DEFAULT_SITE_ID);
  
  return {
    userId: user.id,
    role: user.role,
    allowedSiteIds: allowedSites,
    defaultSiteId,
  };
}

const DEFAULT_SITE_ID = "df22753d-785b-4883-bc26-b8337e1ebebd";

// Helper function to notify clients of data changes
function notifyChange(
  resource: 'vehicles' | 'categories' | 'tyres' | 'batteries' | 'maintenance' | 'service_records' | 'sites',
  action: 'create' | 'update' | 'delete',
  siteId: string,
  id?: string
) {
  broadcast({
    type: 'data_updated',
    resource,
    action,
    siteId,
    id
  });
}

// Configure multer for CSV and Excel uploads with security limits
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
    files: 1 // Only allow 1 file
  },
  fileFilter: (req, file, cb) => {
    // Accept CSV and Excel files
    const allowedMimeTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    const allowedExtensions = ['.csv', '.xls', '.xlsx'];
    const fileExtension = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf('.'));
    
    if (allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV and Excel files (.csv, .xls, .xlsx) are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  const server = createServer(app);
  
  // Note: WebSocket setup will happen after Vite setup in index.ts
  // to avoid HMR hijacking the upgrade event
  
  await setupAuth(app);
  
  // Register site-loading middleware for all authenticated routes
  app.use('/api', isAuthenticated, loadUserSites);

  app.get('/api/auth/user', async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.get("/api/sites", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sites = await storage.getSitesForUser(userId);
      res.json(sites);
    } catch (error) {
      console.error("Error fetching sites:", error);
      res.status(500).json({ message: "Failed to fetch sites" });
    }
  });

  app.post("/api/sites", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertSiteSchema.parse(req.body);
      const context = buildSiteAccessContext(req.user);
      
      const site = await storage.createSite(
        { ...validatedData, ownerId: userId },
        context
      );
      
      await storage.createUserSite({ userId, siteId: site.id });
      
      notifyChange('sites', 'create', site.id, site.id);
      
      res.status(201).json(site);
    } catch (error: any) {
      console.error("Error creating site:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create site" });
    }
  });

  app.patch("/api/sites/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const siteId = req.params.id;
      
      if (siteId === DEFAULT_SITE_ID) {
        return res.status(403).json({ message: "Cannot edit the default site" });
      }
      
      const existingSite = await storage.getSiteById(siteId);
      if (!existingSite) {
        return res.status(404).json({ message: "Site not found" });
      }
      
      if (existingSite.ownerId !== userId) {
        return res.status(403).json({ message: "You can only edit sites you own" });
      }
      
      const validatedData = updateSiteSchema.parse(req.body);
      const context = buildSiteAccessContext(req.user, siteId);
      
      const updatedSite = await storage.updateSite(siteId, validatedData, context);
      
      if (!updatedSite) {
        return res.status(404).json({ message: "Site not found" });
      }
      
      notifyChange('sites', 'update', context.defaultSiteId, siteId);
      
      res.json(updatedSite);
    } catch (error: any) {
      console.error("Error updating site:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update site" });
    }
  });

  app.delete("/api/sites/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const siteId = req.params.id;
      
      if (siteId === DEFAULT_SITE_ID) {
        return res.status(403).json({ message: "Cannot delete the default site" });
      }
      
      const existingSite = await storage.getSiteById(siteId);
      if (!existingSite) {
        return res.status(404).json({ message: "Site not found" });
      }
      
      if (existingSite.ownerId !== userId) {
        return res.status(403).json({ message: "You can only delete sites you own" });
      }
      
      const context = buildSiteAccessContext(req.user, siteId);
      const deleted = await storage.deleteSite(siteId, context);
      
      if (!deleted) {
        return res.status(404).json({ message: "Site not found" });
      }
      
      notifyChange('sites', 'delete', context.defaultSiteId, siteId);
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting site:", error);
      res.status(500).json({ message: "Failed to delete site" });
    }
  });

  app.get("/api/vehicles", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const vehicles = await storage.getAllVehicles(scope);
      
      if (vehicles.length === 0) {
        return res.json([]);
      }
      
      // Get all service records in one query
      const allServices = await storage.getAllServiceRecords(scope);
      
      // Group services by vehicle ID
      const servicesByVehicleId = allServices.reduce((acc, service) => {
        if (!acc[service.vehicleId]) {
          acc[service.vehicleId] = [];
        }
        acc[service.vehicleId].push(service);
        return acc;
      }, {} as Record<string, typeof allServices>);
      
      // Combine vehicles with their services
      const vehiclesWithServices = vehicles.map((vehicle) => ({
        ...vehicle,
        services: servicesByVehicleId[vehicle.id] || [],
      }));
      
      res.json(vehiclesWithServices);
    } catch (error) {
      console.error("Error fetching vehicles:", error);
      res.status(500).json({ message: "Failed to fetch vehicles" });
    }
  });

  // CSV/Excel Import - Must come before /:id route
  app.post("/api/vehicles/import", isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      let rows: any[] = [];
      const fileExtension = req.file.originalname.toLowerCase().slice(req.file.originalname.lastIndexOf('.'));

      // Parse Excel files
      if (fileExtension === '.xlsx' || fileExtension === '.xls') {
        const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      } 
      // Parse CSV files
      else {
        const csvContent = req.file.buffer.toString('utf-8');
        const lines = csvContent.split('\n').filter((line: string) => line.trim());
        rows = lines.map((line: string) => line.split(',').map((v: string) => v.trim()));
      }
      
      if (rows.length < 2) {
        return res.status(400).json({ message: "File must contain header and at least one data row" });
      }

      const header = rows[0].map((h: any) => String(h).trim());
      const expectedHeaders = ['vehicleId', 'category', 'currentHours'];
      
      if (!expectedHeaders.every(h => header.includes(h))) {
        return res.status(400).json({ 
          message: "File must contain columns: vehicleId, category, currentHours",
          expectedHeaders,
          receivedHeaders: header
        });
      }

      const vehicleIdIndex = header.indexOf('vehicleId');
      const categoryIndex = header.indexOf('category');
      const currentHoursIndex = header.indexOf('currentHours');

      const vehiclesToCreate = [];
      for (let i = 1; i < rows.length; i++) {
        const values = rows[i];
        if (!values || values.length < 3) continue;

        vehiclesToCreate.push({
          vehicleId: String(values[vehicleIdIndex]).trim(),
          category: String(values[categoryIndex]).trim(),
          currentHours: parseInt(String(values[currentHoursIndex]), 10)
        });
      }

      // Validate all vehicles before inserting
      const validatedVehicles = [];
      const validationErrors = [];
      
      for (let i = 0; i < vehiclesToCreate.length; i++) {
        try {
          const validated = insertVehicleSchema.parse(vehiclesToCreate[i]);
          validatedVehicles.push(validated);
        } catch (error) {
          if (error instanceof z.ZodError) {
            validationErrors.push({
              row: i + 2, // +2 for 0-index and header row
              vehicleId: vehiclesToCreate[i].vehicleId,
              error: error.errors.map(e => e.message).join(', ')
            });
          }
        }
      }

      const context = buildSiteAccessContext(req.user);
      const result = await storage.createManyVehicles(validatedVehicles, context);
      
      res.json({
        created: result.created.length,
        duplicatesSkipped: result.errors.filter(e => e.error.includes('already exists')).length,
        validationErrors: validationErrors.length,
        errors: [...validationErrors, ...result.errors],
        totalProcessed: vehiclesToCreate.length
      });
    } catch (error) {
      console.error("Error importing vehicles:", error);
      res.status(500).json({ message: "Failed to import vehicles" });
    }
  });

  // CSV Export - Must come before /:id route
  app.get("/api/vehicles/export", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const scope = buildSiteScope(req.user);
      const vehicles = await storage.getAllVehicles(scope);
      
      // Create CSV content
      const header = 'vehicleId,category,currentHours\n';
      const rows = vehicles.map(v => 
        `${v.vehicleId},${v.category},${v.currentHours}`
      ).join('\n');
      
      const csv = header + rows;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=vehicles.csv');
      res.send(csv);
    } catch (error) {
      console.error("Error exporting vehicles:", error);
      res.status(500).json({ message: "Failed to export vehicles" });
    }
  });

  // Download Template - Must come before /:id route
  app.get("/api/vehicles/template", async (req, res) => {
    try {
      const format = req.query.format || 'csv';
      
      if (format === 'excel') {
        // Create Excel template with sample data
        const templateData = [
          ['vehicleId', 'category', 'currentHours'],
          ['LOADER-001', 'loader', 1500],
          ['TIPPER-001', 'tipper', 2300],
          ['DRILL-001', 'drill', 800]
        ];
        
        const worksheet = XLSX.utils.aoa_to_sheet(templateData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Vehicles');
        
        const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=vehicle-template.xlsx');
        res.send(excelBuffer);
      } else {
        // Create CSV template with sample data
        const csv = `vehicleId,category,currentHours
LOADER-001,loader,1500
TIPPER-001,tipper,2300
DRILL-001,drill,800`;
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=vehicle-template.csv');
        res.send(csv);
      }
    } catch (error) {
      console.error("Error generating template:", error);
      res.status(500).json({ message: "Failed to generate template" });
    }
  });

  // Get single vehicle with service records
  app.get("/api/vehicles/:id", isAuthenticated, async (req: any, res) => {
    try {
      const context = buildSiteAccessContext(req.user);
      const vehicle = await storage.getVehicle(req.params.id, context);
      
      if (!vehicle) {
        return res.status(404).json({ message: "Vehicle not found" });
      }
      
      const context2 = buildSiteAccessContext(req.user);
      const services = await storage.getServiceRecordsByVehicle(vehicle.id, context2);
      
      res.json({
        ...vehicle,
        services,
      });
    } catch (error) {
      console.error("Error fetching vehicle:", error);
      res.status(500).json({ message: "Failed to fetch vehicle" });
    }
  });

  // Create new vehicle
  app.post("/api/vehicles", isAuthenticated, async (req: any, res) => {
    try {
      const validatedData = insertVehicleSchema.parse(req.body);
      const context = buildSiteAccessContext(req.user);
      const scope = buildSiteScope(req.user);
      
      // Validate that the category exists
      const category = await storage.getCategory(validatedData.category);
      if (!category) {
        return res.status(400).json({ message: "Invalid category. Please select a valid category." });
      }
      
      const vehicle = await storage.createVehicle(validatedData, context);
      
      // Get service schedules for this category
      const schedules = await storage.getCategoryServiceSchedules(validatedData.category);
      
      // Create service records based on category schedules
      for (const schedule of schedules) {
        await storage.createServiceRecord({
          vehicleId: vehicle.id,
          serviceType: schedule.serviceType,
          interval: schedule.interval,
          lastServiceHours: 0,
          lastServiceDate: null,
        }, context);
      }
      
      // Notify clients of new vehicle
      notifyChange('vehicles', 'create', context.defaultSiteId, vehicle.id);
      
      res.status(201).json(vehicle);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid vehicle data", errors: error.errors });
      }
      console.error("Error creating vehicle:", error);
      res.status(500).json({ message: "Failed to create vehicle" });
    }
  });

  // Update vehicle hours
  app.put("/api/vehicles/:id/hours", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const updateHoursSchema = z.object({
        currentHours: z.number().min(0, "Hours must be non-negative"),
      });
      
      const { currentHours } = updateHoursSchema.parse(req.body);
      const context = buildSiteAccessContext(req.user);
      
      const vehicle = await storage.updateVehicleHours(req.params.id, currentHours, context);
      
      if (!vehicle) {
        return res.status(404).json({ message: "Vehicle not found" });
      }
      
      // Notify clients of updated vehicle
      notifyChange('vehicles', 'update', context.defaultSiteId, vehicle.id);
      
      res.json(vehicle);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid hours value", errors: error.errors });
      }
      console.error("Error updating vehicle hours:", error);
      res.status(500).json({ message: "Failed to update vehicle hours" });
    }
  });

  // Get service records for a vehicle
  app.get("/api/vehicles/:id/services", isAuthenticated, async (req: any, res) => {
    try {
      const context = buildSiteAccessContext(req.user);
      const services = await storage.getServiceRecordsByVehicle(req.params.id, context);
      res.json(services);
    } catch (error) {
      console.error("Error fetching service records:", error);
      res.status(500).json({ message: "Failed to fetch service records" });
    }
  });

  // Get service history for a vehicle
  app.get("/api/vehicles/:id/service-history", isAuthenticated, async (req: any, res) => {
    try {
      const scope = buildSiteScope(req.user);
      const history = await storage.getServiceHistory(req.params.id, scope);
      res.json(history);
    } catch (error) {
      console.error("Error fetching service history:", error);
      res.status(500).json({ message: "Failed to fetch service history" });
    }
  });

  // Create service record
  app.post("/api/service-records", isAuthenticated, async (req: any, res) => {
    try {
      const validatedData = insertServiceRecordSchema.parse(req.body);
      const context = buildSiteAccessContext(req.user);
      const record = await storage.createServiceRecord(validatedData, context);
      
      notifyChange('service_records', 'create', context.defaultSiteId, record.id);
      
      res.status(201).json(record);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid service record data", errors: error.errors });
      }
      console.error("Error creating service record:", error);
      res.status(500).json({ message: "Failed to create service record" });
    }
  });

  // Update service record
  app.put("/api/service-records/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const updateSchema = z.object({
        lastServiceHours: z.coerce.number().min(0, "Hours must be non-negative").optional(),
        lastServiceDate: z.string().datetime().nullable().optional().transform(val => val ? new Date(val) : null),
      });
      
      const validatedData = updateSchema.parse(req.body);
      const context = buildSiteAccessContext(req.user);
      
      const data: any = {};
      if (validatedData.lastServiceHours !== undefined) {
        data.lastServiceHours = validatedData.lastServiceHours;
      }
      if (validatedData.lastServiceDate !== undefined) {
        data.lastServiceDate = validatedData.lastServiceDate;
      }
      
      const record = await storage.updateServiceRecord(req.params.id, data, context);
      
      if (!record) {
        return res.status(404).json({ message: "Service record not found" });
      }
      
      notifyChange('service_records', 'update', context.defaultSiteId, req.params.id);
      
      res.json(record);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid service record data", errors: error.errors });
      }
      console.error("Error updating service record:", error);
      res.status(500).json({ message: "Failed to update service record" });
    }
  });

  // Delete vehicle
  app.delete("/api/vehicles/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const context = buildSiteAccessContext(req.user);
      const vehicleId = req.params.id;
      const deleted = await storage.deleteVehicle(vehicleId, context);
      
      if (!deleted) {
        return res.status(404).json({ message: "Vehicle not found" });
      }
      
      // Notify clients of deleted vehicle
      notifyChange('vehicles', 'delete', context.defaultSiteId, vehicleId);
      
      res.json({ message: "Vehicle deleted successfully" });
    } catch (error) {
      console.error("Error deleting vehicle:", error);
      res.status(500).json({ message: "Failed to delete vehicle" });
    }
  });

  // Cloud Integrations - Get all integrations
  app.get("/api/settings/integrations", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      let integrations = await storage.getAllCloudIntegrations();
      
      // Initialize default integrations if they don't exist
      const providers = ["google-sheets", "onedrive"];
      for (const provider of providers) {
        const exists = integrations.find(i => i.provider === provider);
        if (!exists) {
          await storage.createCloudIntegration({
            provider,
            status: "disconnected",
            autoSyncEnabled: false,
          });
        }
      }
      
      // Fetch again to include newly created ones
      integrations = await storage.getAllCloudIntegrations();
      res.json(integrations);
    } catch (error) {
      console.error("Error fetching cloud integrations:", error);
      res.status(500).json({ message: "Failed to fetch cloud integrations" });
    }
  });

  // Update cloud integration settings
  app.patch("/api/settings/integrations/:provider", async (req, res) => {
    try {
      const { provider } = req.params;
      const updates = req.body;
      
      const integration = await storage.updateCloudIntegration(provider, updates);
      
      if (!integration) {
        return res.status(404).json({ message: "Integration not found" });
      }
      
      res.json(integration);
    } catch (error) {
      console.error("Error updating cloud integration:", error);
      res.status(500).json({ message: "Failed to update cloud integration" });
    }
  });

  // Trigger manual sync
  app.post("/api/settings/integrations/:provider/sync", async (req, res) => {
    try {
      const { provider } = req.params;
      
      const integration = await storage.getCloudIntegration(provider);
      if (!integration) {
        return res.status(404).json({ message: "Integration not found" });
      }
      
      if (integration.status !== "connected") {
        return res.status(400).json({ message: "Integration not connected" });
      }
      
      // TODO: Implement actual sync logic with Google Sheets/OneDrive
      // For now, just update the last synced timestamp
      await storage.updateCloudIntegration(provider, {
        lastSyncedAt: new Date(),
        lastSyncStatus: "Success - Data synced",
      });
      
      res.json({ message: "Sync completed successfully" });
    } catch (error) {
      console.error("Error syncing with cloud provider:", error);
      res.status(500).json({ message: "Failed to sync with cloud provider" });
    }
  });

  // Connect to cloud provider
  app.post("/api/settings/integrations/:provider/connect", async (req, res) => {
    try {
      const { provider } = req.params;
      
      const integration = await storage.getCloudIntegration(provider);
      if (!integration) {
        return res.status(404).json({ message: "Integration not found" });
      }
      
      // TODO: Implement OAuth flow initiation
      // For now, just mark as connected for testing
      await storage.updateCloudIntegration(provider, {
        status: "connected",
      });
      
      res.json({ message: "Connection initiated successfully" });
    } catch (error) {
      console.error("Error connecting to cloud provider:", error);
      res.status(500).json({ message: "Failed to connect to cloud provider" });
    }
  });

  // Disconnect from cloud provider
  app.post("/api/settings/integrations/:provider/disconnect", async (req, res) => {
    try {
      const { provider } = req.params;
      
      const integration = await storage.getCloudIntegration(provider);
      if (!integration) {
        return res.status(404).json({ message: "Integration not found" });
      }
      
      // Clear connection data
      await storage.updateCloudIntegration(provider, {
        status: "disconnected",
        autoSyncEnabled: false,
      });
      
      res.json({ message: "Disconnected successfully" });
    } catch (error) {
      console.error("Error disconnecting from cloud provider:", error);
      res.status(500).json({ message: "Failed to disconnect from cloud provider" });
    }
  });

  // Helper function to seed default service schedules for a category
  // Category-specific default service schedules
  const DEFAULT_SCHEDULES_BY_CATEGORY: Record<string, Array<{ serviceType: string; interval: number }>> = {
    hyva: [
      { serviceType: "Oil Service", interval: 500 },
      { serviceType: "100 Service", interval: 2500 },
      { serviceType: "200 Service", interval: 3500 },
      { serviceType: "300 Service", interval: 4500 },
      { serviceType: "400 Service", interval: 6500 },
      { serviceType: "500 Service", interval: 7000 },
      { serviceType: "Filter Service", interval: 2000 },
      { serviceType: "Gear Oil Service", interval: 5000 },
      { serviceType: "Hydraulic Oil Service", interval: 5000 },
    ],
    loader: [
      { serviceType: "Oil Service", interval: 250 },
      { serviceType: "Filter Service", interval: 500 },
      { serviceType: "Hydraulic Oil Service", interval: 1000 },
      { serviceType: "Transmission Service", interval: 1500 },
      { serviceType: "Major Service", interval: 2000 },
    ],
    tipper: [
      { serviceType: "Oil Service", interval: 500 },
      { serviceType: "Filter Service", interval: 1000 },
      { serviceType: "Brake Service", interval: 2500 },
      { serviceType: "Major Service", interval: 5000 },
    ],
    drill: [
      { serviceType: "Oil Service", interval: 100 },
      { serviceType: "Filter Service", interval: 200 },
      { serviceType: "Hydraulic System Check", interval: 500 },
      { serviceType: "Major Service", interval: 1000 },
    ],
    // Generic default for any other category
    default: [
      { serviceType: "Oil Service", interval: 500 },
      { serviceType: "Filter Service", interval: 1000 },
      { serviceType: "Major Service", interval: 2500 },
    ],
  };

  async function seedDefaultServiceSchedules(categoryName: string) {
    const schedules = DEFAULT_SCHEDULES_BY_CATEGORY[categoryName] || DEFAULT_SCHEDULES_BY_CATEGORY.default;
    
    for (const schedule of schedules) {
      await storage.createCategoryServiceSchedule({
        categoryName,
        serviceType: schedule.serviceType,
        interval: schedule.interval,
      });
    }
  }

  // Categories - Get all categories
  app.get("/api/categories", isAuthenticated, async (req: any, res) => {
    try {
      let allCategories = await storage.getAllCategories();
      
      // Initialize default categories if none exist
      if (allCategories.length === 0) {
        const defaultCategories = [
          { name: "loader", displayName: "Loader" },
          { name: "tipper", displayName: "Tipper" },
          { name: "drill", displayName: "Drill" },
          { name: "kobelco", displayName: "Kobelco" },
          { name: "jcb", displayName: "JCB" },
          { name: "hyva", displayName: "Hyva" },
        ];
        
        for (const category of defaultCategories) {
          await storage.createCategory(category);
          await seedDefaultServiceSchedules(category.name);
        }
        
        allCategories = await storage.getAllCategories();
      }
      
      res.json(allCategories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Create new category
  app.post("/api/categories", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { name, displayName } = req.body;
      const context = buildSiteAccessContext(req.user);
      
      // Validate inputs
      if (!name || !displayName) {
        return res.status(400).json({ message: "Name and display name are required" });
      }
      
      if (typeof name !== 'string' || typeof displayName !== 'string') {
        return res.status(400).json({ message: "Name and display name must be strings" });
      }
      
      if (name.trim().length === 0 || displayName.trim().length === 0) {
        return res.status(400).json({ message: "Name and display name cannot be empty" });
      }
      
      // Validate slug format (lowercase, alphanumeric, hyphens only)
      const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
      if (!slugRegex.test(name)) {
        return res.status(400).json({ 
          message: "Category name must be lowercase with hyphens only (e.g., my-category)" 
        });
      }
      
      // Check if category already exists
      const existing = await storage.getCategory(name);
      if (existing) {
        return res.status(409).json({ message: "Category already exists" });
      }
      
      const category = await storage.createCategory({ name, displayName });
      
      // Seed default service schedules for the new category
      await seedDefaultServiceSchedules(name);
      
      notifyChange('categories', 'create', context.defaultSiteId, category.name);
      
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  // Delete category
  app.delete("/api/categories/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      const scope = buildSiteScope(req.user);
      const context = buildSiteAccessContext(req.user);
      
      // Find the category to get its name for vehicle check
      const allCategories = await storage.getAllCategories();
      const categoryToDelete = allCategories.find(c => c.id === id);
      
      if (!categoryToDelete) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      // Check if any vehicles use this category
      const allVehicles = await storage.getAllVehicles(scope);
      const vehiclesUsingCategory = allVehicles.filter(v => v.category === categoryToDelete.name);
      
      if (vehiclesUsingCategory.length > 0) {
        return res.status(400).json({ 
          message: `Cannot delete category: ${vehiclesUsingCategory.length} vehicle(s) are using this category` 
        });
      }
      
      const deleted = await storage.deleteCategory(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      notifyChange('categories', 'delete', context.defaultSiteId, req.params.id);
      
      res.json({ message: "Category deleted successfully" });
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  // Get service schedules for a category
  app.get("/api/categories/:categoryName/schedules", isAuthenticated, async (req: any, res) => {
    try {
      const { categoryName } = req.params;
      const schedules = await storage.getCategoryServiceSchedules(categoryName);
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching category schedules:", error);
      res.status(500).json({ message: "Failed to fetch category schedules" });
    }
  });

  // Add service schedule to a category
  app.post("/api/categories/:categoryName/schedules", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { categoryName } = req.params;
      const { serviceType, interval } = req.body;

      if (!serviceType || !interval || interval <= 0) {
        return res.status(400).json({ message: "Invalid service type or interval" });
      }

      const schedule = await storage.createCategoryServiceSchedule({
        categoryName,
        serviceType,
        interval,
      });

      res.json(schedule);
    } catch (error) {
      console.error("Error creating category schedule:", error);
      res.status(500).json({ message: "Failed to create category schedule" });
    }
  });

  // Update a service schedule
  app.put("/api/categories/:categoryName/schedules/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { serviceType, interval } = req.body;

      const updateData: Record<string, any> = {};
      if (serviceType) updateData.serviceType = serviceType;
      if (interval) updateData.interval = interval;

      const schedule = await storage.updateCategoryServiceSchedule(id, updateData);
      
      if (!schedule) {
        return res.status(404).json({ message: "Schedule not found" });
      }
      
      res.json(schedule);
    } catch (error) {
      console.error("Error updating category schedule:", error);
      res.status(500).json({ message: "Failed to update category schedule" });
    }
  });

  // Delete a service schedule
  app.delete("/api/categories/:categoryName/schedules/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteCategoryServiceSchedule(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Schedule not found" });
      }
      
      res.json({ message: "Schedule deleted successfully" });
    } catch (error) {
      console.error("Error deleting category schedule:", error);
      res.status(500).json({ message: "Failed to delete category schedule" });
    }
  });

  // Restore default schedules for a category
  app.post("/api/categories/:categoryName/schedules/restore-defaults", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { categoryName } = req.params;
      
      // Delete existing schedules
      await storage.deleteCategoryServiceSchedules(categoryName);
      
      // Seed default schedules
      await seedDefaultServiceSchedules(categoryName);
      
      // Return updated schedules
      const schedules = await storage.getCategoryServiceSchedules(categoryName);
      res.json(schedules);
    } catch (error) {
      console.error("Error restoring default schedules:", error);
      res.status(500).json({ message: "Failed to restore default schedules" });
    }
  });

  // Tyre routes
  // Template download - Must come before other routes
  app.get("/api/tyres/template", async (req, res) => {
    try {
      const format = req.query.format || 'csv';
      
      if (format === 'excel') {
        const templateData = [
          ['newTyreNo', 'oldTyreNo', 'fittingDate', 'purchaseDate', 'category', 'vehicleId'],
          ['TYR-2024-001', 'TYR-2023-045', '2024-11-01', '2024-10-25', 'loader', 'LOADER-001'],
          ['TYR-2024-002', '', '2024-11-05', '', 'tipper', 'TIPPER-001']
        ];
        
        const worksheet = XLSX.utils.aoa_to_sheet(templateData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Tyres');
        
        const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=tyre-template.xlsx');
        res.send(excelBuffer);
      } else {
        const csv = `newTyreNo,oldTyreNo,fittingDate,purchaseDate,category,vehicleId
TYR-2024-001,TYR-2023-045,2024-11-01,2024-10-25,loader,LOADER-001
TYR-2024-002,,2024-11-05,,tipper,TIPPER-001`;
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=tyre-template.csv');
        res.send(csv);
      }
    } catch (error) {
      console.error("Error generating tyre template:", error);
      res.status(500).json({ message: "Failed to generate template" });
    }
  });

  // Import - Must come before other routes
  app.post("/api/tyres/import", isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const scope = buildSiteScope(req.user);
      const context = buildSiteAccessContext(req.user);

      let data: any[] = [];
      const fileExt = req.file.originalname.split('.').pop()?.toLowerCase();

      if (fileExt === 'xlsx' || fileExt === 'xls') {
        const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
      } else {
        const csvText = req.file.buffer.toString('utf-8');
        const lines = csvText.split('\n').filter((line: string) => line.trim());
        const headers = lines[0].split(',').map((h: string) => h.trim());
        
        data = lines.slice(1).map((line: string) => {
          const values = line.split(',').map((v: string) => v.trim());
          const obj: any = {};
          headers.forEach((header: string, index: number) => {
            obj[header] = values[index] || '';
          });
          return obj;
        });
      }

      const results = {
        success: 0,
        failed: 0,
        errors: [] as string[]
      };

      // Get all vehicles to map vehicleId to database ID
      const allVehicles = await storage.getAllVehicles(scope);
      const vehicleIdMap = new Map(allVehicles.map(v => [v.vehicleId, v.id]));

      for (const row of data) {
        try {
          if (!row.newTyreNo && !row.oldTyreNo) {
            results.failed++;
            results.errors.push(`Row skipped: At least one tyre number required`);
            continue;
          }

          if (!row.fittingDate || !row.category || !row.vehicleId) {
            results.failed++;
            results.errors.push(`Row skipped: Missing required fields (fittingDate, category, or vehicleId)`);
            continue;
          }

          // Convert vehicleId (display ID) to database ID
          const dbVehicleId = vehicleIdMap.get(row.vehicleId);
          if (!dbVehicleId) {
            results.failed++;
            results.errors.push(`Vehicle not found: ${row.vehicleId}`);
            continue;
          }

          const tyreData = {
            newTyreNo: row.newTyreNo || undefined,
            oldTyreNo: row.oldTyreNo || undefined,
            fittingDate: new Date(row.fittingDate),
            purchaseDate: row.purchaseDate ? new Date(row.purchaseDate) : undefined,
            category: row.category,
            vehicleId: dbVehicleId
          };

          await storage.createTyre(tyreData, context);
          results.success++;
        } catch (error: any) {
          results.failed++;
          if (error.code === '23505') {
            results.errors.push(`Duplicate tyre number: ${row.newTyreNo || row.oldTyreNo}`);
          } else {
            results.errors.push(`Failed to import tyre: ${error.message}`);
          }
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Error importing tyres:", error);
      res.status(500).json({ message: "Failed to import tyres" });
    }
  });

  // Export - Must come before other routes
  app.get("/api/tyres/export", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const scope = buildSiteScope(req.user);
      const tyres = await storage.getAllTyres(scope);
      
      const header = 'newTyreNo,oldTyreNo,fittingDate,purchaseDate,category,vehicleId\n';
      const rows = tyres.map(t => 
        `${t.newTyreNo || ''},${t.oldTyreNo || ''},${t.fittingDate ? new Date(t.fittingDate).toISOString().split('T')[0] : ''},${t.purchaseDate ? new Date(t.purchaseDate).toISOString().split('T')[0] : ''},${t.category},${t.vehicleId}`
      ).join('\n');
      
      const csv = header + rows;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=tyres.csv');
      res.send(csv);
    } catch (error) {
      console.error("Error exporting tyres:", error);
      res.status(500).json({ message: "Failed to export tyres" });
    }
  });

  app.get("/api/tyres", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const tyres = await storage.getAllTyres(scope);
      res.json(tyres);
    } catch (error) {
      console.error("Error fetching tyres:", error);
      res.status(500).json({ message: "Failed to fetch tyres" });
    }
  });

  app.get("/api/tyres/stats", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const stats = await storage.getTyreStats(scope);
      const total = stats.recent + stats.medium + stats.old;
      
      res.json({
        recent: stats.recent,
        medium: stats.medium,
        old: stats.old,
        total,
        ranges: {
          recent: "Within 1 month",
          medium: "1-6 months ago",
          old: "Over 6 months ago"
        }
      });
    } catch (error) {
      console.error("Error fetching tyre stats:", error);
      res.status(500).json({ message: "Failed to fetch tyre statistics" });
    }
  });

  app.get("/api/tyres/details", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      
      const allTyres = await storage.getAllTyres(scope);

      const now = new Date();
      const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());

      const grouped = {
        recent: allTyres.filter(t => t.fittingDate && new Date(t.fittingDate) >= oneMonthAgo),
        medium: allTyres.filter(t => t.fittingDate && new Date(t.fittingDate) < oneMonthAgo && new Date(t.fittingDate) >= sixMonthsAgo),
        old: allTyres.filter(t => t.fittingDate && new Date(t.fittingDate) < sixMonthsAgo),
      };

      res.json(grouped);
    } catch (error) {
      console.error("Error fetching tyre details:", error);
      res.status(500).json({ message: "Failed to fetch tyre details" });
    }
  });

  app.get("/api/tyres/analytics/timeseries", isAuthenticated, async (req: any, res) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const timeseries = await storage.getTyreTimeSeries(days, scope);
      res.json(timeseries);
    } catch (error) {
      console.error("Error fetching tyre time series:", error);
      res.status(500).json({ message: "Failed to fetch tyre time series" });
    }
  });

  app.get("/api/tyres/analytics/categories", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const categoryStats = await storage.getTyreCategoryStats(scope);
      res.json(categoryStats);
    } catch (error) {
      console.error("Error fetching tyre category statistics:", error);
      res.status(500).json({ message: "Failed to fetch tyre category statistics" });
    }
  });

  app.get("/api/tyres/analytics/insights", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const insights = await storage.getTyreInsights(scope);
      res.json(insights);
    } catch (error) {
      console.error("Error fetching tyre insights:", error);
      res.status(500).json({ message: "Failed to fetch tyre insights" });
    }
  });

  app.post("/api/tyres", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = insertTyreSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid tyre data", errors: parsed.error.errors });
      }
      
      const context = buildSiteAccessContext(req.user);
      const tyre = await storage.createTyre(parsed.data, context);
      
      notifyChange('tyres', 'create', context.defaultSiteId, tyre.id);
      
      res.status(201).json(tyre);
    } catch (error: any) {
      console.error("Error creating tyre:", error);
      
      // Handle unique constraint violation
      if (error.code === '23505') {
        return res.status(409).json({ message: "Tyre number already exists" });
      }
      
      res.status(500).json({ message: "Failed to create tyre" });
    }
  });

  app.delete("/api/tyres/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      const context = buildSiteAccessContext(req.user);
      const deleted = await storage.deleteTyre(id, context);
      
      if (!deleted) {
        return res.status(404).json({ message: "Tyre not found" });
      }
      
      notifyChange('tyres', 'delete', context.defaultSiteId, req.params.id);
      
      res.json({ message: "Tyre deleted successfully" });
    } catch (error) {
      console.error("Error deleting tyre:", error);
      res.status(500).json({ message: "Failed to delete tyre" });
    }
  });

  // Battery routes
  // Template download - Must come before other routes
  app.get("/api/batteries/template", async (req, res) => {
    try {
      const format = req.query.format || 'csv';
      
      if (format === 'excel') {
        const templateData = [
          ['newBatteryNo', 'oldBatteryNo', 'fittingDate', 'purchaseDate', 'category', 'vehicleId'],
          ['BAT-2024-001', 'BAT-2023-045', '2024-11-01', '2024-10-25', 'loader', 'LOADER-001'],
          ['BAT-2024-002', '', '2024-11-05', '', 'tipper', 'TIPPER-001']
        ];
        
        const worksheet = XLSX.utils.aoa_to_sheet(templateData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Batteries');
        
        const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=battery-template.xlsx');
        res.send(excelBuffer);
      } else {
        const csv = `newBatteryNo,oldBatteryNo,fittingDate,purchaseDate,category,vehicleId
BAT-2024-001,BAT-2023-045,2024-11-01,2024-10-25,loader,LOADER-001
BAT-2024-002,,2024-11-05,,tipper,TIPPER-001`;
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=battery-template.csv');
        res.send(csv);
      }
    } catch (error) {
      console.error("Error generating battery template:", error);
      res.status(500).json({ message: "Failed to generate template" });
    }
  });

  // Import - Must come before other routes
  app.post("/api/batteries/import", isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const scope = buildSiteScope(req.user);
      const context = buildSiteAccessContext(req.user);

      let data: any[] = [];
      const fileExt = req.file.originalname.split('.').pop()?.toLowerCase();

      if (fileExt === 'xlsx' || fileExt === 'xls') {
        const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
      } else {
        const csvText = req.file.buffer.toString('utf-8');
        const lines = csvText.split('\n').filter((line: string) => line.trim());
        const headers = lines[0].split(',').map((h: string) => h.trim());
        
        data = lines.slice(1).map((line: string) => {
          const values = line.split(',').map((v: string) => v.trim());
          const obj: any = {};
          headers.forEach((header: string, index: number) => {
            obj[header] = values[index] || '';
          });
          return obj;
        });
      }

      const results = {
        success: 0,
        failed: 0,
        errors: [] as string[]
      };

      // Get all vehicles to map vehicleId to database ID
      const allVehicles = await storage.getAllVehicles(scope);
      const vehicleIdMap = new Map(allVehicles.map(v => [v.vehicleId, v.id]));

      for (const row of data) {
        try {
          if (!row.newBatteryNo && !row.oldBatteryNo) {
            results.failed++;
            results.errors.push(`Row skipped: At least one battery number required`);
            continue;
          }

          if (!row.fittingDate || !row.category || !row.vehicleId) {
            results.failed++;
            results.errors.push(`Row skipped: Missing required fields (fittingDate, category, or vehicleId)`);
            continue;
          }

          // Convert vehicleId (display ID) to database ID
          const dbVehicleId = vehicleIdMap.get(row.vehicleId);
          if (!dbVehicleId) {
            results.failed++;
            results.errors.push(`Vehicle not found: ${row.vehicleId}`);
            continue;
          }

          const batteryData = {
            newBatteryNo: row.newBatteryNo || undefined,
            oldBatteryNo: row.oldBatteryNo || undefined,
            fittingDate: new Date(row.fittingDate),
            purchaseDate: row.purchaseDate ? new Date(row.purchaseDate) : undefined,
            category: row.category,
            vehicleId: dbVehicleId
          };

          await storage.createBattery(batteryData, context);
          results.success++;
        } catch (error: any) {
          results.failed++;
          if (error.code === '23505') {
            results.errors.push(`Duplicate battery number: ${row.newBatteryNo || row.oldBatteryNo}`);
          } else {
            results.errors.push(`Failed to import battery: ${error.message}`);
          }
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Error importing batteries:", error);
      res.status(500).json({ message: "Failed to import batteries" });
    }
  });

  // Export - Must come before other routes
  app.get("/api/batteries/export", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const scope = buildSiteScope(req.user);
      const batteries = await storage.getAllBatteries(scope);
      
      const header = 'newBatteryNo,oldBatteryNo,fittingDate,purchaseDate,category,vehicleId\n';
      const rows = batteries.map(b => 
        `${b.newBatteryNo || ''},${b.oldBatteryNo || ''},${b.fittingDate ? new Date(b.fittingDate).toISOString().split('T')[0] : ''},${b.purchaseDate ? new Date(b.purchaseDate).toISOString().split('T')[0] : ''},${b.category},${b.vehicleId}`
      ).join('\n');
      
      const csv = header + rows;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=batteries.csv');
      res.send(csv);
    } catch (error) {
      console.error("Error exporting batteries:", error);
      res.status(500).json({ message: "Failed to export batteries" });
    }
  });

  app.get("/api/batteries", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const batteries = await storage.getAllBatteries(scope);
      res.json(batteries);
    } catch (error) {
      console.error("Error fetching batteries:", error);
      res.status(500).json({ message: "Failed to fetch batteries" });
    }
  });

  app.get("/api/batteries/stats", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const stats = await storage.getBatteryStats(scope);
      const total = stats.recent + stats.medium + stats.old;
      
      res.json({
        recent: stats.recent,
        medium: stats.medium,
        old: stats.old,
        total,
        ranges: {
          recent: "Within 1 month",
          medium: "1-6 months ago",
          old: "Over 6 months ago"
        }
      });
    } catch (error) {
      console.error("Error fetching battery stats:", error);
      res.status(500).json({ message: "Failed to fetch battery statistics" });
    }
  });

  app.get("/api/batteries/details", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      
      const allBatteries = await storage.getAllBatteries(scope);

      const now = new Date();
      const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());

      const grouped = {
        recent: allBatteries.filter(b => b.fittingDate && new Date(b.fittingDate) >= oneMonthAgo),
        medium: allBatteries.filter(b => b.fittingDate && new Date(b.fittingDate) < oneMonthAgo && new Date(b.fittingDate) >= sixMonthsAgo),
        old: allBatteries.filter(b => b.fittingDate && new Date(b.fittingDate) < sixMonthsAgo),
      };

      res.json(grouped);
    } catch (error) {
      console.error("Error fetching battery details:", error);
      res.status(500).json({ message: "Failed to fetch battery details" });
    }
  });

  app.get("/api/batteries/analytics/timeseries", isAuthenticated, async (req: any, res) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const timeseries = await storage.getBatteryTimeSeries(days, scope);
      res.json(timeseries);
    } catch (error) {
      console.error("Error fetching battery time series:", error);
      res.status(500).json({ message: "Failed to fetch battery time series" });
    }
  });

  app.get("/api/batteries/analytics/categories", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const categoryStats = await storage.getBatteryCategoryStats(scope);
      res.json(categoryStats);
    } catch (error) {
      console.error("Error fetching battery category statistics:", error);
      res.status(500).json({ message: "Failed to fetch battery category statistics" });
    }
  });

  app.get("/api/batteries/analytics/insights", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const insights = await storage.getBatteryInsights(scope);
      res.json(insights);
    } catch (error) {
      console.error("Error fetching battery insights:", error);
      res.status(500).json({ message: "Failed to fetch battery insights" });
    }
  });

  app.post("/api/batteries", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = insertBatterySchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid battery data", errors: parsed.error.errors });
      }
      
      const context = buildSiteAccessContext(req.user);
      const battery = await storage.createBattery(parsed.data, context);
      
      notifyChange('batteries', 'create', context.defaultSiteId, battery.id);
      
      res.status(201).json(battery);
    } catch (error: any) {
      console.error("Error creating battery:", error);
      
      // Handle unique constraint violation
      if (error.code === '23505') {
        return res.status(409).json({ message: "Battery number already exists" });
      }
      
      res.status(500).json({ message: "Failed to create battery" });
    }
  });

  app.delete("/api/batteries/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      const context = buildSiteAccessContext(req.user);
      const deleted = await storage.deleteBattery(id, context);
      
      if (!deleted) {
        return res.status(404).json({ message: "Battery not found" });
      }
      
      notifyChange('batteries', 'delete', context.defaultSiteId, req.params.id);
      
      res.json({ message: "Battery deleted successfully" });
    } catch (error) {
      console.error("Error deleting battery:", error);
      res.status(500).json({ message: "Failed to delete battery" });
    }
  });

  // Maintenance routes
  app.get("/api/maintenance/stats", isAuthenticated, async (req: any, res) => {
    try {
      const { vehicleId } = req.query;
      const scope = buildSiteScope(req.user);
      const stats = await storage.getMaintenanceCostSummary(vehicleId as string | undefined, scope);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching maintenance cost statistics:", error);
      res.status(500).json({ message: "Failed to fetch maintenance cost statistics" });
    }
  });

  app.get("/api/maintenance/analytics/timeseries", isAuthenticated, async (req: any, res) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const timeseries = await storage.getMaintenanceTimeSeries(days, scope);
      res.json(timeseries);
    } catch (error) {
      console.error("Error fetching maintenance time series:", error);
      res.status(500).json({ message: "Failed to fetch maintenance time series" });
    }
  });

  app.get("/api/maintenance/analytics/categories", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const categoryStats = await storage.getMaintenanceCategoryStats(scope);
      res.json(categoryStats);
    } catch (error) {
      console.error("Error fetching category statistics:", error);
      res.status(500).json({ message: "Failed to fetch category statistics" });
    }
  });

  app.get("/api/maintenance/analytics/mechanics", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const mechanicStats = await storage.getMaintenanceMechanicStats(scope);
      res.json(mechanicStats);
    } catch (error) {
      console.error("Error fetching mechanic statistics:", error);
      res.status(500).json({ message: "Failed to fetch mechanic statistics" });
    }
  });

  app.get("/api/maintenance/analytics/insights", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const insights = await storage.getMaintenanceInsights(scope);
      res.json(insights);
    } catch (error) {
      console.error("Error fetching maintenance insights:", error);
      res.status(500).json({ message: "Failed to fetch maintenance insights" });
    }
  });

  app.get("/api/maintenance", isAuthenticated, async (req: any, res) => {
    try {
      const siteId = req.query.siteId as string | undefined;
      const scope = buildSiteScope(req.user, siteId);
      const maintenanceRecords = await storage.getAllMaintenance(scope);
      res.json(maintenanceRecords);
    } catch (error) {
      console.error("Error fetching maintenance records:", error);
      res.status(500).json({ message: "Failed to fetch maintenance records" });
    }
  });

  app.get("/api/maintenance/vehicle/:vehicleId", isAuthenticated, async (req: any, res) => {
    try {
      const { vehicleId } = req.params;
      const scope = buildSiteScope(req.user);
      const records = await storage.getMaintenanceByVehicleId(vehicleId, scope);
      res.json(records);
    } catch (error) {
      console.error("Error fetching vehicle maintenance records:", error);
      res.status(500).json({ message: "Failed to fetch vehicle maintenance records" });
    }
  });

  app.get("/api/maintenance/breakdown/:vehicleId", isAuthenticated, async (req: any, res) => {
    try {
      const { vehicleId } = req.params;
      const scope = buildSiteScope(req.user);
      const breakdown = await storage.getVehicleMaintenanceBreakdown(vehicleId, scope);
      res.json(breakdown);
    } catch (error) {
      console.error("Error fetching vehicle maintenance breakdown:", error);
      res.status(500).json({ message: "Failed to fetch vehicle maintenance breakdown" });
    }
  });

  app.get("/api/maintenance/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const scope = buildSiteScope(req.user);
      const record = await storage.getMaintenance(id, scope);
      
      if (!record) {
        return res.status(404).json({ message: "Maintenance record not found" });
      }
      
      res.json(record);
    } catch (error) {
      console.error("Error fetching maintenance record:", error);
      res.status(500).json({ message: "Failed to fetch maintenance record" });
    }
  });

  app.post("/api/maintenance", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = insertMaintenanceWithPartsSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid maintenance data", errors: parsed.error.errors });
      }
      
      const context = buildSiteAccessContext(req.user);
      const { additionalParts = [], ...mainData } = parsed.data;
      
      // Convert empty price strings to undefined
      const processedMainData = {
        ...mainData,
        price: mainData.price && mainData.price.trim() !== "" ? mainData.price : undefined,
      };
      
      const processedParts = additionalParts.map(part => ({
        ...part,
        price: part.price && part.price.trim() !== "" ? part.price : undefined,
      }));
      
      if (processedParts.length > 0) {
        const result = await storage.createMaintenanceWithParts(processedMainData, processedParts, context);
        notifyChange('maintenance', 'create', context.defaultSiteId, result.maintenance.id);
        res.status(201).json(result);
      } else {
        const record = await storage.createMaintenance(processedMainData, context);
        notifyChange('maintenance', 'create', context.defaultSiteId, record.id);
        res.status(201).json({ maintenance: record, parts: [] });
      }
    } catch (error: any) {
      console.error("Error creating maintenance record:", error);
      res.status(500).json({ message: "Failed to create maintenance record" });
    }
  });

  app.put("/api/maintenance/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const parsed = insertMaintenanceSchema.partial().safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid maintenance data", errors: parsed.error.errors });
      }
      
      const context = buildSiteAccessContext(req.user);
      
      // Convert empty price strings to undefined
      const processedData = {
        ...parsed.data,
        ...(parsed.data.price !== undefined && {
          price: parsed.data.price && parsed.data.price.trim() !== "" ? parsed.data.price : undefined,
        }),
      };
      
      const record = await storage.updateMaintenance(id, processedData, context);
      
      if (!record) {
        return res.status(404).json({ message: "Maintenance record not found" });
      }
      
      notifyChange('maintenance', 'update', context.defaultSiteId, req.params.id);
      
      res.json(record);
    } catch (error: any) {
      console.error("Error updating maintenance record:", error);
      res.status(500).json({ message: "Failed to update maintenance record" });
    }
  });

  app.delete("/api/maintenance/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      const context = buildSiteAccessContext(req.user);
      const deleted = await storage.deleteMaintenance(id, context);
      
      if (!deleted) {
        return res.status(404).json({ message: "Maintenance record not found" });
      }
      
      notifyChange('maintenance', 'delete', context.defaultSiteId, req.params.id);
      
      res.json({ message: "Maintenance record deleted successfully" });
    } catch (error) {
      console.error("Error deleting maintenance record:", error);
      res.status(500).json({ message: "Failed to delete maintenance record" });
    }
  });

  // Maintenance parts routes
  app.get("/api/maintenance/:maintenanceId/parts", isAuthenticated, async (req: any, res) => {
    try {
      const { maintenanceId } = req.params;
      const scope = buildSiteScope(req.user);
      const parts = await storage.getMaintenanceParts(maintenanceId, scope);
      res.json(parts);
    } catch (error) {
      console.error("Error fetching maintenance parts:", error);
      res.status(500).json({ message: "Failed to fetch maintenance parts" });
    }
  });

  app.post("/api/maintenance/:maintenanceId/parts", isAuthenticated, async (req: any, res) => {
    try {
      const { maintenanceId } = req.params;
      const parsed = insertMaintenancePartSchema.safeParse({ ...req.body, maintenanceId });
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid part data", errors: parsed.error.errors });
      }
      
      const context = buildSiteAccessContext(req.user);
      const part = await storage.createMaintenancePart(parsed.data, context);
      
      notifyChange('maintenance', 'update', context.defaultSiteId, maintenanceId);
      
      res.status(201).json(part);
    } catch (error: any) {
      console.error("Error creating maintenance part:", error);
      res.status(500).json({ message: "Failed to create maintenance part" });
    }
  });

  app.delete("/api/maintenance/parts/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      const context = buildSiteAccessContext(req.user);
      const scope = buildSiteScope(req.user);
      
      // Fetch the part first to get its maintenanceId
      const part = await storage.getMaintenancePart(id, scope);
      
      if (!part) {
        return res.status(404).json({ message: "Maintenance part not found" });
      }
      
      const deleted = await storage.deleteMaintenancePart(id, context);
      
      if (!deleted) {
        return res.status(404).json({ message: "Maintenance part not found" });
      }
      
      notifyChange('maintenance', 'update', context.defaultSiteId, part.maintenanceId);
      
      res.json({ message: "Maintenance part deleted successfully" });
    } catch (error) {
      console.error("Error deleting maintenance part:", error);
      res.status(500).json({ message: "Failed to delete maintenance part" });
    }
  });

  // AI Maintenance System Routes (Owner Only)
  app.get("/api/ai/errors", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit) : 50;
      const errors = await storage.getErrorEventsWithAnalyses(limit);
      res.json(errors);
    } catch (error) {
      console.error("Error fetching error events:", error);
      res.status(500).json({ message: "Failed to fetch error events" });
    }
  });

  app.get("/api/ai/errors/:id", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      const errorEvent = await storage.getErrorEventById(id);
      
      if (!errorEvent) {
        return res.status(404).json({ message: "Error event not found" });
      }
      
      const analyses = await storage.getAiAnalysesByErrorId(id);
      res.json({ ...errorEvent, analyses });
    } catch (error) {
      console.error("Error fetching error event:", error);
      res.status(500).json({ message: "Failed to fetch error event" });
    }
  });

  app.post("/api/ai/errors/:id/ignore", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.updateErrorEventStatus(id, "ignored");
      res.json({ message: "Error marked as ignored" });
    } catch (error) {
      console.error("Error updating error status:", error);
      res.status(500).json({ message: "Failed to update error status" });
    }
  });

  app.post("/api/ai/analyses/:id/apply", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // In a real implementation, this would apply the suggested fix
      // For now, just mark it as applied
      await storage.updateAiAnalysisStatus(id, "applied", new Date());
      
      res.json({ message: "Fix applied successfully" });
    } catch (error) {
      console.error("Error applying fix:", error);
      res.status(500).json({ message: "Failed to apply fix" });
    }
  });

  app.post("/api/ai/analyses/:id/reject", isAuthenticated, isOwner, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      
      await storage.updateAiAnalysisStatus(id, "rejected", undefined, reason || "Rejected by owner");
      
      res.json({ message: "Fix rejected" });
    } catch (error) {
      console.error("Error rejecting fix:", error);
      res.status(500).json({ message: "Failed to reject fix" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
