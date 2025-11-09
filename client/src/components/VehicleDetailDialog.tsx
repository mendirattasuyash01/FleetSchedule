import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Vehicle } from "./VehicleCard";
import ServiceDetailTable, { ServiceDetail } from "./ServiceDetailTable";
import ServiceStatusBadge, { ServiceStatus } from "./ServiceStatusBadge";
import { Edit } from "lucide-react";

interface VehicleDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: Vehicle | null;
  onUpdateHours: (vehicle: Vehicle) => void;
}

const serviceTasksMap: Record<string, string[]> = {
  "500": [
    "Engine Oil 15w40",
    "Lube Filter",
    "Diesel Filter",
    "W/Sep Filter",
    "Air Filter [Outer]",
    "Coalescer Breather Filter"
  ],
  "2500": [
    "Engine Oil 15w40",
    "Lube Filter",
    "Diesel Filter",
    "W/Sep Filter",
    "Air Filter [Outer]",
    "Coalescer Breather Filter",
    "Crown Oil Service"
  ],
  "3500": ["Gear Oil Service Only"],
  "4500": ["Eng. Oil Service", "Crown Oil Service"],
  "6500": ["Eng. Oil Service", "Crown Oil Service"],
  "7000": ["Gear Oil Service Only"],
  "2000": ["TQ Oil Change", "Hydraulic Filter", "Hub Greasing"],
  "5000": ["Hydraulic Oil", "Hub Greasing", "Coolant", "Breather Filter", "Hydraulic Filter"]
};

export default function VehicleDetailDialog({ 
  open, 
  onOpenChange, 
  vehicle,
  onUpdateHours 
}: VehicleDetailDialogProps) {
  if (!vehicle) return null;

  const overallStatus: ServiceStatus = 
    vehicle.services.some(s => s.status === "overdue") ? "overdue" :
    vehicle.services.some(s => s.status === "dueSoon") ? "dueSoon" : "ok";

  const serviceDetails: ServiceDetail[] = vehicle.services.map(service => ({
    type: `${service.interval} Hours Service`,
    interval: service.interval,
    lastServiceHours: service.lastServiceHours,
    nextDueHours: service.lastServiceHours + service.interval,
    status: service.status,
    tasks: serviceTasksMap[service.interval.toString()] || []
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="dialog-vehicle-details">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="text-2xl" data-testid="text-dialog-vehicle-id">{vehicle.id}</DialogTitle>
              <DialogDescription className="mt-2">
                Complete service schedule and maintenance history
              </DialogDescription>
            </div>
            <ServiceStatusBadge status={overallStatus} />
          </div>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <div className="text-sm text-muted-foreground">Category</div>
              <Badge variant="secondary" className="text-sm">
                {vehicle.category.toUpperCase()}
              </Badge>
            </div>
            <div className="space-y-1">
              <div className="text-sm text-muted-foreground">Current Hours</div>
              <div className="text-2xl font-mono font-bold" data-testid="text-dialog-current-hours">
                {vehicle.currentHours.toLocaleString()}
              </div>
            </div>
            <div className="flex items-end">
              <Button 
                onClick={() => {
                  onUpdateHours(vehicle);
                  onOpenChange(false);
                }}
                className="w-full"
                data-testid="button-dialog-update-hours"
              >
                <Edit className="h-4 w-4 mr-2" />
                Update Hours
              </Button>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Service Schedule</h3>
            <ServiceDetailTable services={serviceDetails} currentHours={vehicle.currentHours} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
