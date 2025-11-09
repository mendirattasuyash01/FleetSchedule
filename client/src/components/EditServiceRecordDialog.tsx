import { useState, useEffect } from "react";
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
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";

interface ServiceRecord {
  id: string;
  serviceType: string;
  interval: number;
  lastServiceHours: number;
  lastServiceDate: string | null;
}

interface EditServiceRecordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceRecord: ServiceRecord | null;
  vehicleId: string;
  onUpdate: (recordId: string, hours: number, date: Date | null) => void;
}

export default function EditServiceRecordDialog({
  open,
  onOpenChange,
  serviceRecord,
  vehicleId,
  onUpdate,
}: EditServiceRecordDialogProps) {
  const [hours, setHours] = useState("");
  const [date, setDate] = useState<Date | undefined>(undefined);

  useEffect(() => {
    if (serviceRecord) {
      setHours(serviceRecord.lastServiceHours.toString());
      setDate(serviceRecord.lastServiceDate ? new Date(serviceRecord.lastServiceDate) : undefined);
    }
  }, [serviceRecord]);

  const handleSubmit = () => {
    if (serviceRecord && hours) {
      const newHours = parseInt(hours, 10);
      if (!isNaN(newHours) && newHours >= 0) {
        onUpdate(serviceRecord.id, newHours, date || null);
        onOpenChange(false);
      }
    }
  };

  const handleClose = () => {
    setHours("");
    setDate(undefined);
    onOpenChange(false);
  };

  if (!serviceRecord) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent data-testid="dialog-edit-service-record">
        <DialogHeader>
          <DialogTitle>Update Service Record</DialogTitle>
          <DialogDescription>
            Update the service record for {serviceRecord.serviceType}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Vehicle ID</Label>
            <div className="text-lg font-semibold" data-testid="text-vehicle-id">
              {vehicleId}
            </div>
          </div>
          
          <div className="space-y-2">
            <Label>Service Type</Label>
            <div className="text-lg font-semibold">
              {serviceRecord.serviceType}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="hours">Last Service Hours</Label>
            <Input
              id="hours"
              type="number"
              placeholder="Enter last service hours"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              data-testid="input-service-hours"
              min={0}
              className="text-lg font-mono"
            />
          </div>

          <div className="space-y-2">
            <Label>Last Service Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                  data-testid="button-select-date"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  initialFocus
                  data-testid="calendar-service-date"
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose} data-testid="button-cancel">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!hours}
            data-testid="button-submit"
          >
            Update Service
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
