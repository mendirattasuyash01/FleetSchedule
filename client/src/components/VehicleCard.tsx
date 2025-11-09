import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ServiceStatusBadge, { ServiceStatus } from "./ServiceStatusBadge";
import { Eye, Edit, Trash2 } from "lucide-react";

export interface VehicleService {
  id: string;
  type: string;
  interval: number;
  lastServiceHours: number;
  lastServiceDate: string | null;
  status: ServiceStatus;
}

export interface Vehicle {
  id: string;
  dbId: string;
  category: string;
  currentHours: number;
  services: VehicleService[];
}

interface VehicleCardProps {
  vehicle: Vehicle;
  onViewDetails: (vehicle: Vehicle) => void;
  onUpdateHours: (vehicle: Vehicle) => void;
  onDelete?: (vehicleId: string) => void;
  isOwner?: boolean;
}

export default function VehicleCard({ vehicle, onViewDetails, onUpdateHours, onDelete, isOwner }: VehicleCardProps) {
  const overallStatus: ServiceStatus = 
    vehicle.services.some(s => s.status === "overdue") ? "overdue" :
    vehicle.services.some(s => s.status === "dueSoon") ? "dueSoon" : "ok";

  const overdueCount = vehicle.services.filter(s => s.status === "overdue").length;
  const dueSoonCount = vehicle.services.filter(s => s.status === "dueSoon").length;

  return (
    <Card className="hover-elevate" data-testid={`card-vehicle-${vehicle.id}`}>
      <CardHeader className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg" data-testid={`text-vehicle-id-${vehicle.id}`}>{vehicle.id}</CardTitle>
            <Badge variant="secondary" className="mt-1 text-xs">
              {vehicle.category.toUpperCase()}
            </Badge>
          </div>
          <ServiceStatusBadge status={overallStatus} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1">Current Hours</div>
          <div className="text-2xl font-bold font-mono" data-testid={`text-hours-${vehicle.id}`}>
            {vehicle.currentHours.toLocaleString()}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Service Status</div>
          <div className="flex gap-2 text-xs">
            {overdueCount > 0 && (
              <span className="text-service-overdue font-medium">
                {overdueCount} Overdue
              </span>
            )}
            {dueSoonCount > 0 && (
              <span className="text-service-dueSoon font-medium">
                {dueSoonCount} Due Soon
              </span>
            )}
            {overdueCount === 0 && dueSoonCount === 0 && (
              <span className="text-service-ok font-medium">All Current</span>
            )}
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1"
            onClick={() => onViewDetails(vehicle)}
            data-testid={`button-view-details-${vehicle.id}`}
          >
            <Eye className="h-4 w-4 mr-1" />
            Details
          </Button>
          {isOwner && (
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1"
              onClick={() => onUpdateHours(vehicle)}
              data-testid={`button-update-hours-${vehicle.id}`}
            >
              <Edit className="h-4 w-4 mr-1" />
              Update
            </Button>
          )}
          {isOwner && onDelete && (
            <Button 
              variant="outline" 
              size="icon"
              onClick={() => onDelete(vehicle.id)}
              data-testid={`button-delete-${vehicle.id}`}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
