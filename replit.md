# SKY Fleet Management Service

## Overview
SKY Fleet Management Service is a fleet management system designed to track and manage service schedules for over 500 vehicles across customizable categories. It monitors vehicle hour meters and service intervals, providing real-time status indicators for service requirements. Users can manage vehicles, import/export fleet data, and track service history to ensure timely maintenance. The system aims to streamline fleet maintenance operations and provide clear insights into vehicle service needs.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React with TypeScript using Vite.
- **UI Component Library**: shadcn/ui (Radix UI primitives with Tailwind CSS) for accessible, customizable, and Material Design-aligned components.
- **Styling**: Tailwind CSS with custom design tokens, Inter font for UI, Roboto Mono for numerical data.
- **State Management**: TanStack Query for server state synchronization and caching.
- **Routing**: Wouter.
- **Mobile Responsiveness**: Implemented with responsive breakpoints, typography, icon scaling, layout patterns, and a collapsible sidebar.
- **Design Decisions**: Information-dense, grid-based layouts with color-coded badges (green: OK, yellow: Due Soon, red: Overdue) for service status, calculated based on hour meters and 50-hour warning thresholds.

### Backend
- **Framework**: Express.js with TypeScript for a RESTful API.
- **Development Server**: Vite middleware mode for integrated frontend and backend development.
- **API Endpoints**: CRUD operations for vehicles, service records, tyres, batteries, categories, and maintenance, including bulk import/export.

### Data Storage
- **Database**: PostgreSQL via Neon serverless.
- **ORM**: Drizzle ORM for type-safe queries and schema migrations.
- **Schema Design**: `vehicles`, `service_records`, `categories`, `users`, `sessions`, `category_service_schedules`, `service_history`, `tyres`, `batteries`, and `maintenance` tables with defined relationships and constraints.
- **Data Access**: Repository pattern (`DatabaseStorage` class) for abstracting database operations.

### Authentication & Authorization
- **Authentication**: Replit Auth (OIDC) integration with professional landing page for unauthenticated users. Sessions managed with `express-session` and `connect-pg-simple` stored in PostgreSQL.
- **Session Configuration** (November 2025): Fixed for cross-device compatibility with `sameSite: "none"` and `secure: true` cookies. 7-day session TTL with automatic site assignment for new users.
- **Login/Logout Flow**: Hassle-free authentication with clear landing page, one-click login via Replit Auth (supports Google, GitHub, email), and proper logout redirect. `useAuth` hook properly handles 401 errors to prevent loading state issues.
- **Role-Based Access Control**: Two roles (`owner`, `user`) enforced via backend middleware and influencing frontend UI. Owner determined by `OWNER_EMAIL` environment variable or first user registration.
- **Permission System** (November 2025): Comprehensive delete protection where regular users can view and add data, but only the owner can delete/remove items. All DELETE endpoints protected with `isOwner` middleware on backend. Frontend conditionally hides delete buttons for non-owners. See `PERMISSIONS.md` for details.

### Multi-Site Architecture
- **Overview**: Flat site architecture enabling companies to manage multiple locations with separate vehicle fleets, maintenance records, tyres, and batteries per site. Global site switching for owners, restricted access for users.
- **Database Schema**: `sites` table, `user_sites` join table, and `siteId` foreign key added to all resource tables.
- **Backend Implementation**: Refactored `IStorage` interface and `DatabaseStorage` for site isolation, updated 60+ API endpoints with multi-site support and security enforcement at the storage layer.
- **Frontend Implementation**: Site Context Provider with `useSite()` hook, Site Selector UI, Owner-only Site Management Interface, and data fetching hooks updated across dashboards and management pages for multi-site filtering and cache invalidation.

### Features
- **Category Management**: CRUD operations for custom vehicle categories with dynamic filtering and validation.
- **Vehicle Management**: CRUD operations for vehicles with validation and dynamic category population.
- **Data Integration**: CSV import (bulk vehicle creation) and CSV export (fleet data).
- **Service Tracking**: Detailed service schedules, hour meter updates, visual status indicators, and category-specific service schedules.
- **Service History Tracking**: Automatic logging of service events, viewable in a dedicated tab.
- **Tyre Management**: Tracking of tyre replacements with unique identification numbers, search functionality, and import/export.
- **Battery Management**: Tracking of battery replacements with unique identification numbers, search functionality, and import/export.
- **Maintenance Management**:
    - Tracking of vehicle maintenance records including parts used, prices, mechanics, and service dates.
    - Multi-Part Support: Dynamic addition of multiple parts per maintenance event, created atomically via database transaction.
    - Analytics Dashboard: Comprehensive maintenance cost analytics with interactive visualizations (cost trend, category distribution, mechanic leaderboard, insights) using recharts.
    - Cost Breakdown Table: Per-vehicle analysis with clickable rows for detailed part-wise breakdown.
- **Dashboard Statistics for Consumables**: Fleet Consumables section on dashboard displays time-based statistics for tyre and battery replacements across different time buckets (Recent, Medium, Old) with detailed vehicle-level information.

## Real-Time Updates (November 2025)
- **WebSocket Integration**: Authenticated WebSocket server for real-time cross-device data synchronization.
- **Implementation**: 
  - Server: ws library with session-based authentication and site-scoped broadcasting
  - Client: Auto-reconnecting hook with exponential backoff and cache invalidation
  - Coverage: All data mutations (vehicles, tyres, batteries, maintenance, categories, sites, service records)
- **Setup**: WebSocket server initialized after Vite to avoid HMR conflicts
- **Broadcasts**: All POST/PUT/DELETE endpoints broadcast changes to connected clients
- **Cache Management**: TanStack Query automatically refetches data on WebSocket updates

## External Dependencies
- **Database Service**: Neon PostgreSQL.
- **UI Libraries**: Radix UI primitives, Lucide React (icons), date-fns.
- **Development Tools**: TypeScript, tsx, esbuild, Drizzle Kit, Multer (file uploads).
- **Form Handling**: React Hook Form, Zod, @hookform/resolvers.
- **Authentication**: Replit Auth.
- **Real-Time**: WebSocket (ws), cookie parsing for WebSocket auth.