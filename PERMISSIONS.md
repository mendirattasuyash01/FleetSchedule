# SKY Fleet Management - Permission System

## Overview
The SKY Fleet Management system has a built-in role-based permission system that allows anyone to log in and view/add data, but **only the owner can delete or remove items**.

## User Roles

### Owner
- **Who**: Determined by the `OWNER_EMAIL` environment variable, or the first user to register
- **Permissions**: Full access to all features
  - ✅ View all data
  - ✅ Add new records (vehicles, tyres, batteries, maintenance)
  - ✅ Update existing records (hour meters, service records, etc.)
  - ✅ **Delete/remove any data**
  - ✅ Manage sites (create, edit, delete)
  - ✅ Manage categories (create, edit, delete)

### Regular User
- **Who**: Anyone who logs in with a valid authentication email (via Replit Auth)
- **Permissions**: Read and contribute, but cannot delete
  - ✅ View all data (vehicles, tyres, batteries, maintenance, analytics)
  - ✅ Add new vehicles
  - ✅ Add new tyres and batteries
  - ✅ Create maintenance records
  - ✅ Update vehicle hour meters
  - ✅ Update service records
  - ✅ Import data (vehicles, tyres, batteries)
  - ✅ Export data
  - ❌ **Cannot delete vehicles**
  - ❌ **Cannot delete tyres**
  - ❌ **Cannot delete batteries**
  - ❌ **Cannot delete maintenance records**
  - ❌ **Cannot delete categories**
  - ❌ **Cannot manage sites**

## How It Works

### Backend Security (Server-Side)
All DELETE operations are protected with the `isOwner` middleware:

```
DELETE /api/vehicles/:id        → Owner only ✓
DELETE /api/tyres/:id           → Owner only ✓
DELETE /api/batteries/:id       → Owner only ✓
DELETE /api/maintenance/:id     → Owner only ✓
DELETE /api/categories/:id      → Owner only ✓
DELETE /api/sites/:id           → Owner only ✓
```

If a regular user tries to delete something (even by calling the API directly), they will receive a **403 Forbidden** error.

### Frontend Experience (User Interface)
Regular users won't even see delete buttons:

- **Dashboard**: No vehicle delete buttons visible
- **Tyres Page**: No tyre delete buttons visible
- **Batteries Page**: No battery delete buttons visible
- **Maintenance Page**: No maintenance delete buttons visible
- **Settings**: Category management section hidden entirely
- **Site Management**: Only visible to owners

### Multi-Site Access
- **Owners**: Can access and manage all sites
- **Regular Users**: Can only access sites they've been assigned to
- Site assignment happens automatically when a user first logs in

## Example Use Cases

### ✅ ALLOWED: Regular user adds a maintenance record
1. User logs in → authenticated ✓
2. User navigates to Maintenance page → can view all records ✓
3. User clicks "Add Maintenance" → form appears ✓
4. User fills in details and submits → record created ✓

### ❌ BLOCKED: Regular user tries to delete a vehicle
1. User logs in → authenticated ✓
2. User navigates to Dashboard → can view all vehicles ✓
3. User looks for delete button → **button is hidden** ❌
4. Even if user calls API directly → **403 Forbidden** ❌

### ✅ ALLOWED: Owner deletes outdated data
1. Owner logs in → authenticated as owner ✓
2. Owner sees delete buttons on all items ✓
3. Owner clicks delete → confirmation dialog ✓
4. Owner confirms → item deleted successfully ✓

## Benefits

1. **Data Safety**: Prevents accidental deletion by team members
2. **Collaboration**: Multiple users can log vehicle hours, maintenance, and consumables
3. **Accountability**: Owner maintains control over data integrity
4. **Flexibility**: Easy to add new users - just share the link!

## How to Share Access

1. Click the **"Publish"** button in Replit to deploy your app
2. Share the published URL with your team members
3. They click the URL and log in with their email (via Replit Auth)
4. They immediately get access to view and add data
5. Only you (the owner) can delete anything

## Security Notes

- ✅ All authentication handled securely via Replit Auth (supports Google, GitHub, email)
- ✅ Sessions persist across devices with secure cookies
- ✅ Backend enforces permissions - frontend hiding is just for UX
- ✅ No way to bypass delete restrictions, even with direct API calls
- ✅ Site isolation ensures users only see data for their assigned sites

## Owner Email Configuration

The owner is determined by the `OWNER_EMAIL` environment secret. Currently set to:
```
mendiratta.suyash01@gmail.com
```

To change the owner, update the `OWNER_EMAIL` secret in your Replit project settings.
