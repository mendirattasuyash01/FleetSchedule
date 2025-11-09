import { db } from "./db";
import { vehicles, serviceRecords } from "@shared/schema";

const vehiclesPerCategory = {
  loader: 85,
  tipper: 120,
  drill: 45,
  kobelco: 95,
  jcb: 80,
  hyva: 75,
};

const serviceIntervals = [500, 2500, 3500, 4500, 6500, 7000, 2000, 5000];

async function seed() {
  console.log("Starting database seed...");

  try {
    // Clear existing data
    console.log("Clearing existing data...");
    await db.delete(serviceRecords);
    await db.delete(vehicles);

    let totalVehicles = 0;
    let totalServices = 0;

    for (const [category, count] of Object.entries(vehiclesPerCategory)) {
      console.log(`Creating ${count} ${category} vehicles...`);

      for (let i = 0; i < count; i++) {
        const vehicleNumber = i + 1;
        const vehicleId = `${category.charAt(0).toUpperCase()}-${String(vehicleNumber).padStart(3, "0")}`;
        
        // Generate random current hours between 100 and 8000
        const currentHours = Math.floor(Math.random() * 7900) + 100;

        // Create vehicle
        const [vehicle] = await db
          .insert(vehicles)
          .values({
            vehicleId,
            category,
            currentHours,
          })
          .returning();

        totalVehicles++;

        // Create service records for this vehicle
        // Each vehicle gets 3-6 random service intervals
        const numServices = Math.floor(Math.random() * 4) + 3;
        const selectedIntervals = serviceIntervals
          .sort(() => Math.random() - 0.5)
          .slice(0, numServices);

        for (const interval of selectedIntervals) {
          const cycles = Math.floor(currentHours / interval);
          const lastServiceHours = cycles > 0 ? cycles * interval : 0;

          await db.insert(serviceRecords).values({
            vehicleId: vehicle.id,
            serviceType: `${interval} Hours Service`,
            interval,
            lastServiceHours,
          });

          totalServices++;
        }
      }
    }

    console.log(`✓ Seed completed successfully!`);
    console.log(`  - Created ${totalVehicles} vehicles`);
    console.log(`  - Created ${totalServices} service records`);
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}

seed()
  .then(() => {
    console.log("Seed script finished");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Seed script failed:", error);
    process.exit(1);
  });
