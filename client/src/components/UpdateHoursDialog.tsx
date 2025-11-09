import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Vehicle } from "./VehicleCard";

interface UpdateHoursDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: Vehicle | null;
  onUpdate: (vehicleId: string, newHours: number) => void;
}

export default function UpdateHoursDialog({ 
  open, 
  onOpenChange, 
  vehicle,
  onUpdate 
}: UpdateHoursDialogProps) {
  const [hours, setHours] = useState("");

  const handleSubmit = () => {
    if (vehicle && hours) {
      const newHours = parseInt(hours, 10);
      if (!isNaN(newHours) && newHours >= 0) {
        onUpdate(vehicle.id, newHours);
        setHours("");
        onOpenChange(false);
      }
    }
  };

  const handleClose = () => {
    setHours("");
    onOpenChange(false);
  };

  if (!vehicle) return null;

  const hoursSinceUpdate = hours ? parseInt(hours, 10) - vehicle.currentHours : 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent data-testid="dialog-update-hours">
        <DialogHeader>
          <DialogTitle>Update Hour Meter</DialogTitle>
          <DialogDescription>
            Update the current hour meter reading for {vehicle.id}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Vehicle ID</Label>
            <div className="text-lg font-semibold" data-testid="text-vehicle-id">
              {vehicle.id} ({vehicle.category.toUpperCase()})
            </div>
          </div>
          <div className="space-y-2">
            <Label>Previous Reading</Label>
            <div className="text-2xl font-mono font-bold text-muted-foreground">
              {vehicle.currentHours.toLocaleString()} hours
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="hours">New Hour Meter Reading</Label>
            <Input
              id="hours"
              type="number"
              placeholder="Enter current hours"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              data-testid="input-new-hours"
              min={vehicle.currentHours}
              className="text-lg font-mono"
            />
          </div>
          {hours && hoursSinceUpdate > 0 && (
            <div className="bg-muted p-3 rounded-md">
              <div className="text-sm text-muted-foreground">Hours operated since last update</div>
              <div className="text-xl font-mono font-bold text-primary">
                +{hoursSinceUpdate.toLocaleString()} hours
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose} data-testid="button-cancel">
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!hours || parseInt(hours, 10) < vehicle.currentHours}
            data-testid="button-submit"
          >
            Update Hours
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
