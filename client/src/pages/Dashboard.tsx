import { useState } from "react";
import { Truck, CheckCircle, AlertTriangle, XCircle, Search } from "lucide-react";
import StatusCard from "@/components/StatusCard";
import CategoryFilter, { VehicleCategory } from "@/components/CategoryFilter";
import VehicleCard, { Vehicle, VehicleService } from "@/components/VehicleCard";
import UpdateHoursDialog from "@/components/UpdateHoursDialog";
import VehicleDetailDialog from "@/components/VehicleDetailDialog";
import { Input } from "@/components/ui/input";
import { ServiceStatus } from "@/components/ServiceStatusBadge";

// todo: remove mock functionality
function generateMockVehicles(): Vehicle[] {
  const categories = ["loader", "tipper", "drill", "kobelco", "jcb", "hyva"];
  const vehicles: Vehicle[] = [];
  
  const vehiclesPerCategory = {
    loader: 85,
    tipper: 120,
    drill: 45,
    kobelco: 95,
    jcb: 80,
    hyva: 75,
  };

  let vehicleCounter = 1;
  
  categories.forEach((category) => {
    const count = vehiclesPerCategory[category as keyof typeof vehiclesPerCategory];
    for (let i = 0; i < count; i++) {
      const currentHours = Math.floor(Math.random() * 8000) + 100;
      
      const serviceIntervals = [500, 2500, 3500, 4500, 6500, 7000, 2000, 5000];
      const services: VehicleService[] = serviceIntervals
        .filter(() => Math.random() > 0.3)
        .map((interval) => {
          const cycles = Math.floor(currentHours / interval);
          const lastServiceHours = cycles > 0 ? cycles * interval : 0;
          const nextDueHours = lastServiceHours + interval;
          const hoursUntilDue = nextDueHours - currentHours;
          
          let status: ServiceStatus = "ok";
          if (hoursUntilDue < 0) {
            status = "overdue";
          } else if (hoursUntilDue <= 50) {
            status = "dueSoon";
          }
          
          return {
            type: `${interval} Hours`,
            interval,
            lastServiceHours,
            status,
          };
        });

      vehicles.push({
        id: `${category.charAt(0).toUpperCase()}-${String(vehicleCounter++).padStart(3, "0")}`,
        category,
        currentHours,
        services,
      });
    }
  });
  
  return vehicles;
}

export default function Dashboard() {
  const [vehicles] = useState<Vehicle[]>(generateMockVehicles());
  const [selectedCategory, setSelectedCategory] = useState<VehicleCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const filteredVehicles = vehicles.filter((vehicle) => {
    const matchesCategory = selectedCategory === "all" || vehicle.category === selectedCategory;
    const matchesSearch = vehicle.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const totalVehicles = vehicles.length;
  const okCount = vehicles.filter(v => 
    v.services.every(s => s.status === "ok")
  ).length;
  const dueSoonCount = vehicles.filter(v => 
    v.services.some(s => s.status === "dueSoon") && 
    !v.services.some(s => s.status === "overdue")
  ).length;
  const overdueCount = vehicles.filter(v => 
    v.services.some(s => s.status === "overdue")
  ).length;

  const categoryCounts: Record<VehicleCategory, number> = {
    all: vehicles.length,
    loader: vehicles.filter(v => v.category === "loader").length,
    tipper: vehicles.filter(v => v.category === "tipper").length,
    drill: vehicles.filter(v => v.category === "drill").length,
    kobelco: vehicles.filter(v => v.category === "kobelco").length,
    jcb: vehicles.filter(v => v.category === "jcb").length,
    hyva: vehicles.filter(v => v.category === "hyva").length,
  };

  const handleViewDetails = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setDetailDialogOpen(true);
  };

  const handleUpdateHours = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setUpdateDialogOpen(true);
  };

  const handleHoursUpdate = (vehicleId: string, newHours: number) => {
    console.log(`Update ${vehicleId} to ${newHours} hours`);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h1 className="text-3xl font-bold" data-testid="text-page-title">Fleet Service Management</h1>
              <p className="text-muted-foreground mt-1">
                Monitor and manage service schedules for your entire fleet
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatusCard 
            title="Total Vehicles" 
            value={totalVehicles} 
            icon={Truck} 
            iconColor="text-primary"
            description="Active fleet"
          />
          <StatusCard 
            title="OK Status" 
            value={okCount} 
            icon={CheckCircle} 
            iconColor="text-service-ok"
            description="All services current"
          />
          <StatusCard 
            title="Due Soon" 
            value={dueSoonCount} 
            icon={AlertTriangle} 
            iconColor="text-service-dueSoon"
            description="Within 50 hours"
          />
          <StatusCard 
            title="Overdue" 
            value={overdueCount} 
            icon={XCircle} 
            iconColor="text-service-overdue"
            description="Requires immediate attention"
          />
        </div>

        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <CategoryFilter 
              selected={selectedCategory} 
              onSelect={setSelectedCategory}
              counts={categoryCounts}
            />
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search vehicles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
          </div>

          <div className="text-sm text-muted-foreground">
            Showing {filteredVehicles.length} of {totalVehicles} vehicles
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredVehicles.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onViewDetails={handleViewDetails}
                onUpdateHours={handleUpdateHours}
              />
            ))}
          </div>

          {filteredVehicles.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No vehicles found matching your criteria</p>
            </div>
          )}
        </div>
      </div>

      <UpdateHoursDialog
        open={updateDialogOpen}
        onOpenChange={setUpdateDialogOpen}
        vehicle={selectedVehicle}
        onUpdate={handleHoursUpdate}
      />

      <VehicleDetailDialog
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        vehicle={selectedVehicle}
        onUpdateHours={handleUpdateHours}
      />
    </div>
  );
}
