import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Vehicle } from "./VehicleCard";
import ServiceDetailTable, { ServiceDetail } from "./ServiceDetailTable";
import ServiceStatusBadge, { ServiceStatus } from "./ServiceStatusBadge";
import EditServiceRecordDialog from "./EditServiceRecordDialog";
import { Edit, Clock } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";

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
  const { toast } = useToast();
  const { isOwner } = useAuth();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<{
    id: string;
    serviceType: string;
    interval: number;
    lastServiceHours: number;
    lastServiceDate: string | null;
  } | null>(null);

  const updateServiceMutation = useMutation({
    mutationFn: async ({ recordId, hours, date }: { recordId: string; hours: number; date: Date | null }) => {
      return apiRequest("PUT", `/api/service-records/${recordId}`, {
        lastServiceHours: hours,
        lastServiceDate: date ? date.toISOString() : null,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
      await queryClient.refetchQueries({ queryKey: ["/api/vehicles"] });
      if (vehicle?.dbId) {
        await queryClient.invalidateQueries({ queryKey: [`/api/vehicles/${vehicle.dbId}/service-history`] });
        await queryClient.refetchQueries({ queryKey: [`/api/vehicles/${vehicle.dbId}/service-history`] });
      }
      toast({
        title: "Success",
        description: "Service record updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update service record",
        variant: "destructive",
      });
    },
  });

  const handleEditService = (serviceId: string) => {
    if (!vehicle) return;
    const service = vehicle.services.find(s => s.id === serviceId);
    if (service) {
      setSelectedService({
        id: service.id,
        serviceType: service.type,
        interval: service.interval,
        lastServiceHours: service.lastServiceHours,
        lastServiceDate: service.lastServiceDate,
      });
      setEditDialogOpen(true);
    }
  };

  const handleUpdateService = (recordId: string, hours: number, date: Date | null) => {
    updateServiceMutation.mutate({ recordId, hours, date });
  };

  const { data: serviceHistory = [], isLoading: historyLoading } = useQuery<Array<{
    id: string;
    vehicleId: string;
    serviceType: string;
    serviceHours: number;
    serviceDate: string | null;
    interval: number;
    createdAt: string;
  }>>({
    queryKey: vehicle?.dbId ? [`/api/vehicles/${vehicle.dbId}/service-history`] : [],
    enabled: !!vehicle?.dbId,
  });

  if (!vehicle) return null;

  const overallStatus: ServiceStatus = 
    vehicle.services.some(s => s.status === "overdue") ? "overdue" :
    vehicle.services.some(s => s.status === "dueSoon") ? "dueSoon" : "ok";

  const serviceDetails: ServiceDetail[] = vehicle.services.map(service => ({
    id: service.id,
    type: service.type,
    interval: service.interval,
    lastServiceHours: service.lastServiceHours,
    lastServiceDate: service.lastServiceDate,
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
            {isOwner && (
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
            )}
          </div>

          <Tabs defaultValue="schedule" className="w-full">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="schedule" data-testid="tab-service-schedule">
                Service Schedule
              </TabsTrigger>
              <TabsTrigger value="history" data-testid="tab-service-history">
                <Clock className="h-4 w-4 mr-2" />
                Service History ({serviceHistory.length})
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="schedule" className="mt-4">
              <ServiceDetailTable 
                services={serviceDetails} 
                currentHours={vehicle.currentHours}
                onEditService={isOwner ? handleEditService : undefined}
              />
            </TabsContent>
            
            <TabsContent value="history" className="mt-4">
              {historyLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading service history...
                </div>
              ) : serviceHistory.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground" data-testid="text-no-service-history">
                  No service history available yet. Service history will be recorded when you update service records.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full" data-testid="table-service-history">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 font-semibold">Service Type</th>
                        <th className="text-left py-3 px-4 font-semibold">Hours</th>
                        <th className="text-left py-3 px-4 font-semibold">Service Date</th>
                        <th className="text-left py-3 px-4 font-semibold">Interval</th>
                        <th className="text-left py-3 px-4 font-semibold">Recorded</th>
                      </tr>
                    </thead>
                    <tbody>
                      {serviceHistory.map((entry) => (
                        <tr key={entry.id} className="border-b hover-elevate" data-testid={`row-service-history-${entry.id}`}>
                          <td className="py-3 px-4">{entry.serviceType}</td>
                          <td className="py-3 px-4 font-mono">{entry.serviceHours.toLocaleString()}</td>
                          <td className="py-3 px-4">
                            {entry.serviceDate ? format(new Date(entry.serviceDate), "MMM dd, yyyy") : "—"}
                          </td>
                          <td className="py-3 px-4 font-mono">{entry.interval.toLocaleString()}h</td>
                          <td className="py-3 px-4 text-sm text-muted-foreground">
                            {format(new Date(entry.createdAt), "MMM dd, yyyy HH:mm")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <EditServiceRecordDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          serviceRecord={selectedService}
          vehicleId={vehicle.id}
          onUpdate={handleUpdateService}
        />
      </DialogContent>
    </Dialog>
  );
}
