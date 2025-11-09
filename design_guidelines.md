# Vehicle Service Scheduling System - Design Guidelines

## Design Approach
**System Selected:** Material Design for enterprise data applications
**Justification:** Utility-focused fleet management system requiring information density, clear data visualization, and efficient workflows for managing 500+ vehicles across multiple service categories.

**Key References:** Samsara Dashboard, Fleetio, Google Admin Console for data-heavy enterprise patterns

## Core Design Principles
1. **Information Clarity:** Dense data presentation without overwhelming users
2. **Status at a Glance:** Immediate visual understanding of service health
3. **Efficient Data Entry:** Streamlined workflows for updating hour meters and service records
4. **Scalability:** Interface must handle 500+ vehicles smoothly

## Typography
- **Primary Font:** Inter (via Google Fonts CDN)
- **Secondary Font:** Roboto Mono for numerical data (hours, dates)
- **Hierarchy:**
  - Page Headers: text-3xl font-bold
  - Section Headers: text-xl font-semibold
  - Card Titles: text-lg font-medium
  - Body Text: text-base
  - Data Labels: text-sm font-medium
  - Numerical Data: text-base font-mono

## Layout System
**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16
- Card padding: p-6
- Section spacing: gap-6 or gap-8
- Grid gaps: gap-4 for dense layouts
- Container padding: px-6 py-4

**Grid Structure:**
- Dashboard metrics: 3-4 column grid (grid-cols-1 md:grid-cols-2 lg:grid-cols-4)
- Vehicle cards: 2-3 columns (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
- Service detail tables: Full-width with responsive horizontal scroll

## Component Library

### Dashboard Components
1. **Status Summary Cards**
   - Large numerical display with icon
   - Status label and trend indicator
   - Metrics: Total Vehicles, OK Status Count, Due Soon Count, Overdue Count

2. **Vehicle Category Filter Chips**
   - Pill-shaped buttons for: All, Loader, Tipper, Drill, Kobelco, JCB, Hyva
   - Active state indication with elevated appearance

3. **Status Indicator Badges**
   - Small circular or pill badges
   - Three states clearly differentiated (OK/Due Soon/Overdue)

### Vehicle Management Components
1. **Vehicle Card**
   - Vehicle ID and category header
   - Current hour meter display (large, prominent)
   - Service status grid showing all 9 service intervals
   - Quick action buttons (View Details, Update Hours)
   - Compact status indicators for each service type

2. **Service Detail Table**
   - Sortable columns: Service Type, Last Service (hours), Next Due (hours), Status, Days Until Due
   - Row styling based on status
   - Inline edit capability for hour updates
   - Expandable rows for task details (Engine Oil, Lube Filter, etc.)

3. **Hour Meter Update Modal**
   - Large input field for current hours
   - Previous reading display
   - Automatic calculation of hours since last update
   - Submit/Cancel actions

### Navigation
- **Top App Bar:** System title, global search, notification bell (for due services), user profile
- **Side Navigation (Desktop):** Dashboard, All Vehicles, By Category, Service History, Settings
- **Mobile:** Bottom navigation bar with key sections

### Data Visualization
1. **Service Timeline Chart**
   - Horizontal timeline showing service intervals
   - Visual markers for completed, upcoming, and overdue services

2. **Status Distribution Donut Chart**
   - Overall fleet health visualization
   - Segments for OK/Due Soon/Overdue percentages

### Forms & Inputs
- **Search Bar:** Full-width with icon, placeholder: "Search by vehicle ID or category..."
- **Date Pickers:** Material Design date selector for service records
- **Number Inputs:** Large touch targets for hour meter entry with +/- steppers
- **Dropdowns:** Category selectors with clear labels

### Alerts & Notifications
- **Toast Notifications:** Bottom-right for actions (Update successful, Service reminder set)
- **Alert Banners:** Top of dashboard for critical overdue services
- **Badge Counters:** On navigation items showing pending actions

## Icons
**Library:** Material Icons (via CDN)
**Usage:**
- Category icons: build (machinery), local_shipping (vehicles)
- Status icons: check_circle, warning, error
- Actions: edit, visibility, notifications, search, filter_list
- Navigation: dashboard, list, history, settings

## Responsive Behavior
- **Mobile (< 768px):** Single column cards, bottom navigation, collapsible filters
- **Tablet (768px-1024px):** 2-column grids, side drawer navigation
- **Desktop (> 1024px):** 3-4 column grids, persistent side navigation, expanded tables

## Animations
**Minimal Use:**
- Card hover: subtle elevation increase (shadow transition)
- Status updates: gentle fade-in for new status badges
- No scroll animations or complex transitions

## Accessibility
- High contrast status indicators (not relying solely on color)
- Clear focus states on all interactive elements
- Keyboard navigation support for all actions
- ARIA labels for status badges and icon buttons
- Screen reader-friendly table structures