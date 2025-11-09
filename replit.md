# Vehicle Service Scheduling System

## Overview

A fleet management system designed to track and manage service schedules for 500+ vehicles across customizable categories. The application monitors vehicle hour meters and service intervals, providing real-time status indicators for service requirements. Users can create custom vehicle categories, add/remove vehicles, update hour meters, import/export fleet data via CSV, and track service history to ensure timely maintenance.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool

**UI Component Library**: shadcn/ui (Radix UI primitives with Tailwind CSS)
- Chosen for accessibility, customizability, and Material Design alignment
- Provides pre-built components (dialogs, cards, tables, badges) that can be styled consistently
- Enables rapid development while maintaining design system coherence

**Styling System**: Tailwind CSS with custom design tokens
- CSS variables for theming (colors, spacing, shadows)
- Custom utility classes for hover/active elevation effects
- Material Design-inspired spacing primitives (2, 4, 6, 8, 12, 16)
- Typography: Inter for UI text, Roboto Mono for numerical data

**State Management**: TanStack Query (React Query)
- Handles server state synchronization
- Provides caching, background refetching, and optimistic updates
- Eliminates need for global state management library for server data

**Routing**: Wouter (lightweight routing library)
- Minimal footprint alternative to React Router
- Sufficient for single-page dashboard application

**Key Design Decisions**:
- Information-dense layouts suitable for fleet management (grid-based vehicle cards)
- Status-at-a-glance using color-coded badges (OK: green, Due Soon: yellow, Overdue: red)
- Service status calculation based on current hours vs. service intervals with 50-hour warning threshold

### Backend Architecture

**Framework**: Express.js with TypeScript
- RESTful API design pattern
- Lightweight and flexible for CRUD operations
- Middleware-based request handling

**API Structure**:
- `GET /api/vehicles` - Retrieve all vehicles with their service records (batched query to prevent N+1)
- `GET /api/vehicles/:id` - Retrieve single vehicle with details
- `POST /api/vehicles` - Create new vehicle with validation
- `DELETE /api/vehicles/:id` - Delete vehicle (cascades to service records)
- `PUT /api/vehicles/:id/hours` - Update vehicle hour meter with Zod validation
- `POST /api/vehicles/import` - Bulk import vehicles from CSV file (5MB limit, validation)
- `GET /api/vehicles/export` - Export all vehicles to CSV file
- `PUT /api/service-records/:id` - Update service record

**Development Server**: Vite middleware mode
- Integrated dev server with HMR (Hot Module Replacement)
- Single process for frontend and backend during development
- Production build separates static assets from API server

### Data Storage

**Database**: PostgreSQL via Neon serverless
- Relational database chosen for structured fleet/service data with foreign key relationships
- Serverless hosting for auto-scaling and connection pooling

**ORM**: Drizzle ORM
- Type-safe database queries
- Schema-first approach with automatic TypeScript type generation
- Migration system for schema versioning

**Schema Design**:
- `vehicles` table: stores vehicle ID, category, and current hour meter
- `service_records` table: tracks service types, intervals, and last service hours
- One-to-many relationship (one vehicle has many service records)
- Cascade delete: removing a vehicle deletes all associated service records

**Data Access Pattern**: Repository pattern (DatabaseStorage class)
- Abstracts database operations behind interface
- Enables future database migration or testing with mock implementations
- Centralized query logic for maintainability

**Schema Design - Categories**:
- `categories` table: stores category name (unique slug), displayName, createdAt
- Server-side validation for category creation (slug format, duplicates)
- Referential integrity: vehicles reference categories by name (validated on insert)
- Default categories seeded automatically if table is empty

### External Dependencies

**Database Service**: Neon PostgreSQL
- Serverless PostgreSQL hosting
- Connection via `@neondatabase/serverless` driver
- Connection string stored in `DATABASE_URL` environment variable

**UI Component Libraries**: 
- Radix UI primitives (@radix-ui/*) for accessible unstyled components
- Lucide React for icon system
- date-fns for date/time formatting
- embla-carousel-react for carousels (if needed for future features)

**Development Tools**:
- TypeScript for type safety across frontend and backend
- tsx for running TypeScript directly in development
- esbuild for production server bundling
- Drizzle Kit for database migrations
- Multer for handling multipart/form-data file uploads (CSV import)

**Form Handling**: 
- React Hook Form for form state management
- Zod for schema validation
- @hookform/resolvers for integrating Zod with React Hook Form

**Build Process**:
- Development: `tsx server/index.ts` runs Express with Vite middleware
- Production: `vite build` creates static assets, `esbuild` bundles server code
- Database: `drizzle-kit push` syncs schema to database

### Features

**Category Management** (NEW):
- Create custom vehicle categories through Settings page
- Dynamic category system with slug (name) and display name
- Category validation: lowercase with hyphens only (e.g., my-category)
- Prevents deletion of categories that are in use by vehicles
- Default categories auto-seeded on first load: Loader, Tipper, Drill, Kobelco, JCB, Hyva
- Real-time updates across Dashboard and vehicle forms when categories change

**Vehicle Management**:
- Add new vehicles through dialog form with validation (vehicleId, category, currentHours)
- Category dropdown dynamically populated from custom categories
- Server-side validation ensures selected category exists
- Delete vehicles with confirmation dialog (cascades to service records)
- Real-time updates with cache invalidation and toast notifications

**Data Integration**:
- **CSV Import**: Upload CSV files to bulk-create vehicles
  - File format: `vehicleId,category,currentHours`
  - 5MB file size limit with MIME type validation
  - Per-row validation with detailed error reporting
  - Duplicate detection and skipping
  - Results dialog showing created/skipped/errors count
- **CSV Export**: Download current vehicle fleet as CSV template
  - Same format as import for easy data management
  - Useful for backups and data migration

**Service Tracking**:
- View detailed service schedules for each vehicle
- Update vehicle hour meters
- Visual status indicators (OK, Due Soon, Overdue)
- Category-specific service schedules stored in `category_service_schedules` table
- Each category has custom service types (e.g., "Oil Service" @500h, "Filter Service" @2000h, "100 Service" @2500h)
- Track both service hours AND service dates for each service record
- Edit service records to update last service hours and dates
- System automatically calculates next due hours based on last service + interval
- Real-time UI updates when service records are edited (selectedVehicle derived from query cache)

**Cloud Storage Integration**:
- **Settings Page**: Centralized location to manage cloud storage connections
- **Google Sheets Integration**: Connect to sync vehicle data to Google Sheets
  - Manual sync with one-click trigger
  - Optional auto-sync toggle
  - Last sync timestamp tracking
- **OneDrive Integration**: Connect to sync vehicle data to OneDrive Excel files
  - Manual sync with one-click trigger
  - Optional auto-sync toggle
  - Last sync timestamp tracking
- **Security**: OAuth credentials stored server-side only, never exposed to client
- **Status Tracking**: Real-time connection status (Connected/Disconnected/Error)

**Service History Tracking**:
- Complete history of all service events stored in `service_history` table
- History entries created automatically when updating service records (if previous hours > 0 or date exists)
- View service history through tabbed interface in Vehicle Detail Dialog
- History displays: Service Type, Hours, Service Date, Interval, and Recorded timestamp
- Real-time updates via TanStack Query with automatic cache invalidation
- History ordered by creation time (most recent first)
- Note: History only tracks meaningful updates - first-time servicing (0→N hours) doesn't create history to avoid clutter

**Recent Updates (November 2025)**:
- **Service History System** (November 9, 2025): Implemented complete service history tracking
  - Created service_history table with nullable serviceDate field
  - Updated backend storage to automatically create history entries when updating service records
  - Added GET /api/vehicles/:id/service-history endpoint
  - Built tabbed UI (Service Schedule / Service History) in VehicleDetailDialog
  - Fixed service type display to show actual types (Oil Service, Filter Service) instead of generic labels
  - Improved cache invalidation for real-time UI updates after mutations
  - Added aria-labels to edit buttons for accessibility and testing
- **Service Date Tracking**: Added lastServiceDate field to service records
  - Service records now track both hours and dates
  - Service detail table displays last service date and calculates due dates
  - Edit dialog allows updating both hours and dates
  - Nullable date field with proper Zod validation (`.nullable()` required)
- **Category-Specific Service Schedules**: Implemented custom service types per category
  - Created `category_service_schedules` table linking categories to service definitions
  - Each category has 9 service types (Oil Service, Filter Service, 100/200/300/400/500/600 Service, Valve Adjustment)
  - New vehicles automatically get service records based on category schedules
  - Service schedules must be seeded when creating new categories (POST /api/categories includes auto-seeding)
- **State Management Fix**: Changed selectedVehicle to selectedVehicleId with derived object
  - Vehicle detail dialog now derives vehicle from react-query cache using ID
  - Ensures UI updates immediately after service record mutations
  - No need to manually update local state or close/reopen dialog
- **Display Fixes**: Fixed VehicleDetailDialog to use actual service.type from database
  - Previously generated generic types like "500 Hours Service"
  - Now displays descriptive names like "Oil Service", "Filter Service", etc.
- **Custom Category Management**: Implemented full CRUD for vehicle categories
  - Settings page UI for adding/deleting categories
  - Dynamic category filters and dropdowns throughout app
  - Server-side validation (slug format, duplicate prevention, referential integrity)
  - Prevents deletion of categories in use by vehicles
  - Default categories auto-seeded on first load: Loader, Tipper, Drill, Kobelco, JCB, Hyva
- Implemented sidebar navigation using Shadcn UI components
- Created Settings page for cloud storage management
- Added cloud integrations database schema and API endpoints
- Implemented vehicle add/delete functionality
- Added CSV and Excel import/export for fleet data management
- Added downloadable templates (CSV and Excel formats)
- Fixed N+1 query issue in vehicle fetching (now uses batched queries)
- Added Zod validation for all mutation endpoints
- Enhanced error handling with proper user feedback
- Added status filtering: Click status cards (OK, Due Soon, Overdue) to filter vehicle list
- Prepared infrastructure for Google Sheets and OneDrive OAuth integration

**Cloud Integration Notes**:
- Google Sheets connector integration was dismissed by user
- OneDrive connector is available but not yet set up
- If cloud sync is needed in future, options are:
  1. Complete OAuth integration setup through Replit connectors
  2. Use API credentials stored as secrets for custom integration