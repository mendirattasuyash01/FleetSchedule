import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertVehicleSchema, insertServiceRecordSchema } from "@shared/schema";
import { z } from "zod";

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

  const httpServer = createServer(app);

  return httpServer;
}
