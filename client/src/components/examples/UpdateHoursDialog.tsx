import { useState } from 'react';
import UpdateHoursDialog from '../UpdateHoursDialog';
import { Button } from '@/components/ui/button';
import { Vehicle } from '../VehicleCard';

export default function UpdateHoursDialogExample() {
  const [open, setOpen] = useState(false);

  const mockVehicle: Vehicle = {
    id: "L-001",
    category: "loader",
    currentHours: 2480,
    services: [],
  };

  return (
    <div className="p-6">
      <Button onClick={() => setOpen(true)}>Open Update Hours Dialog</Button>
      <UpdateHoursDialog
        open={open}
        onOpenChange={setOpen}
        vehicle={mockVehicle}
        onUpdate={(id, hours) => {
          console.log('Update vehicle', id, 'to', hours, 'hours');
          setOpen(false);
        }}
      />
    </div>
  );
}
