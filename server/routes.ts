import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertVehicleSchema, insertServiceRecordSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import { Readable } from "stream";

// Configure multer for CSV uploads with security limits
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
    files: 1 // Only allow 1 file
  },
  fileFilter: (req, file, cb) => {
    // Only accept CSV files
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all vehicles with their service records
  app.get("/api/vehicles", async (req, res) => {
    try {
      const vehicles = await storage.getAllVehicles();
      
      if (vehicles.length === 0) {
        return res.json([]);
      }
      
      // Get all service records in one query
      const allServices = await storage.getAllServiceRecords();
      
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

  // Get single vehicle with service records
  app.get("/api/vehicles/:id", async (req, res) => {
    try {
      const vehicle = await storage.getVehicle(req.params.id);
      
      if (!vehicle) {
        return res.status(404).json({ message: "Vehicle not found" });
      }
      
      const services = await storage.getServiceRecordsByVehicle(vehicle.id);
      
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
  app.post("/api/vehicles", async (req, res) => {
    try {
      const validatedData = insertVehicleSchema.parse(req.body);
      const vehicle = await storage.createVehicle(validatedData);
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
  app.put("/api/vehicles/:id/hours", async (req, res) => {
    try {
      const updateHoursSchema = z.object({
        currentHours: z.number().min(0, "Hours must be non-negative"),
      });
      
      const { currentHours } = updateHoursSchema.parse(req.body);
      
      const vehicle = await storage.updateVehicleHours(req.params.id, currentHours);
      
      if (!vehicle) {
        return res.status(404).json({ message: "Vehicle not found" });
      }
      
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
  app.get("/api/vehicles/:id/services", async (req, res) => {
    try {
      const services = await storage.getServiceRecordsByVehicle(req.params.id);
      res.json(services);
    } catch (error) {
      console.error("Error fetching service records:", error);
      res.status(500).json({ message: "Failed to fetch service records" });
    }
  });

  // Create service record
  app.post("/api/service-records", async (req, res) => {
    try {
      const validatedData = insertServiceRecordSchema.parse(req.body);
      const record = await storage.createServiceRecord(validatedData);
      res.status(201).json(record);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid service record data", errors: error.errors });
      }
      console.error("Error creating service record:", error);
      res.status(500).json({ message: "Failed to create service record" });
    }
  });

  // Delete vehicle
  app.delete("/api/vehicles/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteVehicle(req.params.id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Vehicle not found" });
      }
      
      res.json({ message: "Vehicle deleted successfully" });
    } catch (error) {
      console.error("Error deleting vehicle:", error);
      res.status(500).json({ message: "Failed to delete vehicle" });
    }
  });

  // CSV Import
  app.post("/api/vehicles/import", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvContent = req.file.buffer.toString('utf-8');
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        return res.status(400).json({ message: "CSV file must contain header and at least one data row" });
      }

      const header = lines[0].split(',').map(h => h.trim());
      const expectedHeaders = ['vehicleId', 'category', 'currentHours'];
      
      if (!expectedHeaders.every(h => header.includes(h))) {
        return res.status(400).json({ 
          message: "CSV must contain columns: vehicleId, category, currentHours",
          expectedHeaders,
          receivedHeaders: header
        });
      }

      const vehiclesToCreate = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        if (values.length < 3) continue;

        const vehicleIdIndex = header.indexOf('vehicleId');
        const categoryIndex = header.indexOf('category');
        const currentHoursIndex = header.indexOf('currentHours');

        vehiclesToCreate.push({
          vehicleId: values[vehicleIdIndex],
          category: values[categoryIndex],
          currentHours: parseInt(values[currentHoursIndex], 10)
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

      const result = await storage.createManyVehicles(validatedVehicles);
      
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

  // CSV Export
  app.get("/api/vehicles/export", async (req, res) => {
    try {
      const vehicles = await storage.getAllVehicles();
      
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

  const httpServer = createServer(app);

  return httpServer;
}
