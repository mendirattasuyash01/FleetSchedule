import { useState } from 'react';
import VehicleDetailDialog from '../VehicleDetailDialog';
import { Button } from '@/components/ui/button';
import { Vehicle } from '../VehicleCard';

export default function VehicleDetailDialogExample() {
  const [open, setOpen] = useState(false);

  const mockVehicle: Vehicle = {
    id: "L-001",
    category: "loader",
    currentHours: 2480,
    services: [
      { type: "500 Hours", interval: 500, lastServiceHours: 2450, status: "dueSoon" },
      { type: "2500 Hours", interval: 2500, lastServiceHours: 0, status: "dueSoon" },
      { type: "3500 Hours", interval: 3500, lastServiceHours: 0, status: "ok" },
      { type: "2000 Hours", interval: 2000, lastServiceHours: 2000, status: "ok" },
      { type: "5000 Hours", interval: 5000, lastServiceHours: 0, status: "ok" },
    ],
  };

  return (
    <div className="p-6">
      <Button onClick={() => setOpen(true)}>Open Vehicle Details</Button>
      <VehicleDetailDialog
        open={open}
        onOpenChange={setOpen}
        vehicle={mockVehicle}
        onUpdateHours={(v) => console.log('Update hours for:', v.id)}
      />
    </div>
  );
}
