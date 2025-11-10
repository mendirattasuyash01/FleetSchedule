# SKY Fleet Management Service

## Overview
SKY Fleet Management Service is a fleet management system designed to track and manage service schedules for over 500 vehicles across customizable categories. It monitors vehicle hour meters and service intervals, providing real-time status indicators for service requirements. Users can manage vehicles, import/export fleet data, and track service history to ensure timely maintenance. The system aims to streamline fleet maintenance operations and provide clear insights into vehicle service needs.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React with TypeScript using Vite.
- **UI Component Library**: shadcn/ui (Radix UI primitives with Tailwind CSS) for accessible, customizable, and Material Design-aligned components.
- **Styling**: Tailwind CSS with custom design tokens for theming and Material Design-inspired spacing. Inter font for UI, Roboto Mono for numerical data.
- **State Management**: TanStack Query for server state synchronization, caching, and optimistic updates.
- **Routing**: Wouter, a lightweight routing library.
- **Design Decisions**: Information-dense, grid-based layouts with color-coded badges (green: OK, yellow: Due Soon, red: Overdue) for service status. Service status calculated based on hour meters and 50-hour warning thresholds.

### Backend
- **Framework**: Express.js with TypeScript for a RESTful API.
- **Development Server**: Vite middleware mode for integrated frontend and backend development.
- **API Endpoints**: CRUD operations for vehicles, service records, tyres, batteries, and category management, including bulk import/export. All tyre/battery routes protected with authentication; delete operations restricted to owners.

### Data Storage
- **Database**: PostgreSQL via Neon serverless for scalability and connection pooling.
- **ORM**: Drizzle ORM for type-safe queries and schema migrations.
- **Schema Design**: `vehicles`, `service_records`, `categories`, `users`, `sessions`, `category_service_schedules`, `service_history`, `tyres`, `batteries`, and `maintenance` tables. One-to-many relationships between vehicles and service records/tyres/batteries/maintenance. Unique constraints on tyre and battery identification numbers.
- **Data Access**: Repository pattern (`DatabaseStorage` class) for abstracting database operations.

### Authentication & Authorization
- **Authentication**: Replit Auth integration supporting multiple providers. Sessions managed with `express-session` and `connect-pg-simple`, stored in PostgreSQL.
- **Role-Based Access Control**: Two roles: `owner` (full access) and `user` (limited access). Roles enforced via backend middleware (`isAuthenticated`, `isOwner`) and influence frontend UI. `OWNER_EMAIL` environment variable determines owner.

### Multi-Site Architecture (Backend Complete - November 2025)
- **Overview**: Flat site architecture enabling companies to manage multiple locations with separate vehicle fleets, maintenance records, tyres, and batteries per site. Global site switching allows owners to view/edit all sites, while users are restricted to their assigned site.
- **Database Schema**: Three new tables added:
  - `sites`: Primary site records with name, code, address, and owner association
  - `user_sites`: Join table mapping users to permitted sites (many-to-many)
  - All resource tables (`vehicles`, `service_records`, `tyres`, `batteries`, `maintenance`, etc.) include `siteId` foreign key with appropriate indexes for performance
- **Default Site**: Migration backfilled 1,547+ existing records to default site (ID: `df22753d-785b-4883-bc26-b8337e1ebebd`)
- **Backend Implementation**: ✅ COMPLETE
  - **Storage Layer**: Refactored IStorage interface and DatabaseStorage implementation with data-first/context-last convention:
    - All CREATE methods accept `(payload, SiteAccessContext)` - validate access via `assertSiteAccess()` and populate `siteId` from payload or `context.defaultSiteId`
    - All READ methods accept `(params, SiteScope)` - filter results via `buildSiteFilter()` for proper site isolation
  - **API Routes**: All 60+ endpoints updated with multi-site support:
    - Helper functions: `buildSiteScope(user, siteId?)` for reads, `buildSiteAccessContext(user, siteId?)` for writes
    - Owners can access all sites (`includeAll: true`), users restricted to `allowedSiteIds`
  - **Security**: Access control enforced at storage layer - prevents cross-site data leakage
  - **Analytics**: All maintenance analytics endpoints support site filtering (timeseries, categories, mechanics, insights)
- **Frontend Implementation**: ✅ COMPLETE (November 2025)
  - **Site Context Provider**: Global state management with `useSite()` hook, localStorage persistence, and reactive site selection
  - **Site Selector UI**: Header dropdown with "All Sites" option for owners, restricted to assigned sites for users
  - **Site Management Interface**: Owner-only Settings page for CRUD operations on sites (create, edit, delete with default site protection)
  - **Data Filtering**: All data fetching hooks updated across Dashboard, Tyres, Batteries, and Maintenance pages to include `{ siteId }` in query keys using object syntax pattern
  - **Cache Invalidation**: Fixed 22 mutation invalidation calls across 4 pages to match new query key structure with site filtering
  - **Analytics Dashboard**: All maintenance analytics hooks (timeseries, categories, mechanics, insights, stats) accept and propagate siteId for proper multi-site filtering
  - **QueryClient Enhancement**: Enhanced `getQueryFn` to handle mixed query key types (path segments + query parameters) with proper serialization

### Features
- **Category Management**: Create, update, and delete custom vehicle categories via a Settings page. Dynamic category filtering and validation. Default categories are seeded.
- **Vehicle Management**: Add, update, and delete vehicles with validation. Dynamic category population.
- **Data Integration**: CSV import (bulk vehicle creation with validation and error reporting) and CSV export (download current fleet data).
- **Service Tracking**: Detailed service schedules, hour meter updates, visual status indicators (green: OK, yellow: Due Soon, red: Overdue). Category-specific service schedules define custom service types and intervals. Tracks both service hours and dates.
- **Category-Specific Service Schedules**: Owner-only Settings page interface for managing service schedules per category. Each vehicle category (hyva, loader, tipper, drill, etc.) has unique default service intervals. Features: category selector, inline add/edit/delete operations, restore category defaults button. Full CRUD API endpoints with owner-only access control.
- **Service History Tracking**: Automatic logging of service events in a dedicated history table. Viewable via a tabbed interface in the Vehicle Detail Dialog, showing service type, hours, date, interval, and timestamp.
- **Tyre Management**: Dedicated page for tracking tyre replacements with unique identification numbers. Records new tyre number, old tyre number, fitting date, optional purchase date, category, and vehicle association. Includes search functionality across all fields and unique number constraints enforced at database level. Owner-only delete permissions. At least one tyre number (new or old) is required. Import/export functionality supports CSV and Excel formats with template downloads.
- **Battery Management**: Dedicated page for tracking battery replacements with unique identification numbers. Records new battery number, old battery number, fitting date, optional purchase date, category, and vehicle association. Includes search functionality across all fields and unique number constraints enforced at database level. Owner-only delete permissions. At least one battery number (new or old) is required. Import/export functionality supports CSV and Excel formats with template downloads.
- **Maintenance Management**: Dedicated page for tracking vehicle maintenance records including parts used, prices, mechanic names, and service dates. Records part name, price (numeric with 2 decimal precision, optional), mechanic name, maintenance date, category, vehicle association, and optional notes. Features search functionality across all fields, inline add/edit operations, and owner-only delete permissions. Required fields: part name, mechanic name, maintenance date, category, and vehicle. Optional fields: price and notes. Price validation ensures positive numbers with up to 2 decimal places when provided. **Multi-Part Support**: Form allows adding multiple parts dynamically for a single maintenance event with individual prices (optional); all parts are created atomically via database transaction to prevent orphaned records. 
  
  **Analytics Dashboard**: Comprehensive maintenance cost analytics with interactive visualizations built using recharts library:
  - **Enhanced KPI Cards**: Four primary metrics showing total cost (₹), average cost per vehicle, total records, and vehicles serviced with comparative deltas vs prior period
  - **Cost Trend Chart**: Interactive line chart displaying spending patterns over time with configurable periods (7/30/90 days). Shows daily cost aggregation with tooltips for detailed breakdown
  - **Category Distribution**: Donut/pie chart visualizing cost distribution across vehicle categories with clickable segments for filtering
  - **Mechanic Leaderboard**: Ranked table showing top 5 mechanics by total cost with record counts and performance metrics
  - **Insight Highlights**: Contextual alert cards displaying top cost vehicles, highest cost categories, and maintenance trends with actionable intelligence
  - **Vehicle Filter**: Global dropdown to filter all analytics by specific vehicle or view fleet-wide aggregates
  - **Interactive Features**: Chart segments clickable to filter tables, hover tooltips for detailed data, responsive 12-column grid layout
  - **Architecture**: Modular design with dedicated maintenance/ directory containing custom analytics hooks (useMaintenanceTimeSeries, useMaintenanceCategoryStats, etc.) and pure presentational components composed in MaintenanceDashboard container
  - **Backend Analytics API**: Four dedicated endpoints - /analytics/timeseries (cost trends), /analytics/categories (category aggregates), /analytics/mechanics (mechanic stats), /analytics/insights (top costs & trends) with efficient PostgreSQL queries
  
  **Cost Breakdown Table**: Per-vehicle analysis showing vehicle ID, category, total cost, record count, current hours, and last service date. Sorted by cost descending. Uses PostgreSQL LEFT JOIN with SUM aggregation for efficient querying. Real-time updates via TanStack Query cache invalidation on CRUD operations. **Clickable Rows**: Click any vehicle row to open a detailed part-wise breakdown dialog showing all maintenance parts with prices, mechanics, dates, and calculated totals.
- **Dashboard Statistics for Consumables**: Fleet Consumables section on dashboard displays time-based statistics for tyre and battery replacements across 5000+ tyres and 1000+ batteries. Three time buckets: Recent (within 1 month), Medium (1-6 months ago), Old (over 6 months ago). Statistics aggregated server-side using PostgreSQL FILTER clauses with indexes on fitting_date columns for performance. Color-coded status cards (green/yellow/red) with total counts and descriptive range labels. **Dynamic Vehicle Details**: Expandable sections beneath each bucket show detailed vehicle-level information in sortable tables including vehicle ID, tyre/battery numbers, fitting dates, purchase dates, and categories. Backend endpoints `/api/tyres/details` and `/api/batteries/details` fetch consumable data with vehicle joins through storage layer pattern, respecting site scope. Frontend uses collapsible UI with loading/error states, stable keys for table rows, and null-safe date formatting to prevent runtime errors.
- **Cloud Storage Integration (Planned/Partial)**: Infrastructure for Google Sheets and OneDrive integration on a Settings page for data syncing. OAuth credentials handled server-side. (Note: Google Sheets integration dismissed, OneDrive available but not set up).

## External Dependencies
- **Database Service**: Neon PostgreSQL (via `@neondatabase/serverless`).
- **UI Libraries**: Radix UI primitives, Lucide React (icons), date-fns.
- **Development Tools**: TypeScript, tsx, esbuild, Drizzle Kit, Multer (file uploads).
- **Form Handling**: React Hook Form, Zod, @hookform/resolvers.
- **Authentication**: Replit Auth.