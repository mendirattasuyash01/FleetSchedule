import { db } from "../db";
import { sites, users, vehicles, serviceRecords, serviceHistory, tyres, batteries, maintenance } from "@shared/schema";
import { eq, isNull } from "drizzle-orm";

const OWNER_EMAIL = process.env.OWNER_EMAIL || "mendiratta.suyash01@gmail.com";
const DEFAULT_SITE_CODE = "DEFAULT";
const DEFAULT_SITE_NAME = "Default Site";

async function migrateToDefaultSite() {
  console.log("Starting default site migration...");
  
  let ownerUser = await db.query.users.findFirst({
    where: eq(users.email, OWNER_EMAIL),
  });
  
  if (!ownerUser) {
    console.log(`Owner user not found. Creating user for ${OWNER_EMAIL}...`);
    const [newUser] = await db.insert(users).values({
      email: OWNER_EMAIL,
      role: "owner",
      firstName: "System",
      lastName: "Owner",
    }).returning();
    ownerUser = newUser;
    console.log(`Created owner user with ID: ${ownerUser.id}`);
  } else {
    console.log(`Found existing owner user with ID: ${ownerUser.id}`);
  }
  
  let defaultSite = await db.query.sites.findFirst({
    where: eq(sites.code, DEFAULT_SITE_CODE),
  });
  
  if (!defaultSite) {
    console.log(`Creating default site...`);
    const [newSite] = await db.insert(sites).values({
      name: DEFAULT_SITE_NAME,
      code: DEFAULT_SITE_CODE,
      address: "Initial site created during migration",
      ownerId: ownerUser.id,
    }).returning();
    defaultSite = newSite;
    console.log(`Created default site with ID: ${defaultSite.id}`);
  } else {
    console.log(`Default site already exists with ID: ${defaultSite.id}`);
  }
  
  console.log("Backfilling existing records with default site (in transaction)...");
  
  await db.transaction(async (tx) => {
    const vehiclesUpdated = await tx
      .update(vehicles)
      .set({ siteId: defaultSite.id })
      .where(isNull(vehicles.siteId));
    console.log(`Updated vehicles: ${vehiclesUpdated.rowCount || 0}`);
    
    const serviceRecordsUpdated = await tx
      .update(serviceRecords)
      .set({ siteId: defaultSite.id })
      .where(isNull(serviceRecords.siteId));
    console.log(`Updated service records: ${serviceRecordsUpdated.rowCount || 0}`);
    
    const serviceHistoryUpdated = await tx
      .update(serviceHistory)
      .set({ siteId: defaultSite.id })
      .where(isNull(serviceHistory.siteId));
    console.log(`Updated service history: ${serviceHistoryUpdated.rowCount || 0}`);
    
    const tyresUpdated = await tx
      .update(tyres)
      .set({ siteId: defaultSite.id })
      .where(isNull(tyres.siteId));
    console.log(`Updated tyres: ${tyresUpdated.rowCount || 0}`);
    
    const batteriesUpdated = await tx
      .update(batteries)
      .set({ siteId: defaultSite.id })
      .where(isNull(batteries.siteId));
    console.log(`Updated batteries: ${batteriesUpdated.rowCount || 0}`);
    
    const maintenanceUpdated = await tx
      .update(maintenance)
      .set({ siteId: defaultSite.id })
      .where(isNull(maintenance.siteId));
    console.log(`Updated maintenance records: ${maintenanceUpdated.rowCount || 0}`);
  });
  
  console.log("Default site migration completed successfully!");
  console.log(`Default site ID: ${defaultSite.id}`);
  
  return defaultSite.id;
}

migrateToDefaultSite()
  .then(() => {
    console.log("Migration script finished");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Migration failed:", error);
    process.exit(1);
  });

export { migrateToDefaultSite };
