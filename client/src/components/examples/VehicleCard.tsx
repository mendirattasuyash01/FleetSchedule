import VehicleCard, { Vehicle } from '../VehicleCard';

export default function VehicleCardExample() {
  const mockVehicles: Vehicle[] = [
    {
      id: "L-001",
      category: "loader",
      currentHours: 2480,
      services: [
        { type: "500 Hours", interval: 500, lastServiceHours: 2450, status: "dueSoon" },
        { type: "2500 Hours", interval: 2500, lastServiceHours: 0, status: "dueSoon" },
        { type: "2000 Hours", interval: 2000, lastServiceHours: 2000, status: "ok" },
      ],
    },
    {
      id: "T-042",
      category: "tipper",
      currentHours: 5650,
      services: [
        { type: "500 Hours", interval: 500, lastServiceHours: 5500, status: "overdue" },
        { type: "2500 Hours", interval: 2500, lastServiceHours: 5000, status: "overdue" },
      ],
    },
    {
      id: "D-015",
      category: "drill",
      currentHours: 1200,
      services: [
        { type: "500 Hours", interval: 500, lastServiceHours: 1000, status: "ok" },
        { type: "2000 Hours", interval: 2000, lastServiceHours: 0, status: "ok" },
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
      {mockVehicles.map((vehicle) => (
        <VehicleCard
          key={vehicle.id}
          vehicle={vehicle}
          onViewDetails={(v) => console.log('View details:', v.id)}
          onUpdateHours={(v) => console.log('Update hours:', v.id)}
        />
      ))}
    </div>
  );
}
