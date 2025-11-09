import ServiceDetailTable, { ServiceDetail } from '../ServiceDetailTable';

export default function ServiceDetailTableExample() {
  const mockServices: ServiceDetail[] = [
    {
      type: "500 Hours Service",
      interval: 500,
      lastServiceHours: 2000,
      nextDueHours: 2500,
      status: "ok",
      tasks: [
        "Engine Oil 15w40",
        "Lube Filter",
        "Diesel Filter",
        "W/Sep Filter",
        "Air Filter [Outer]",
        "Coalescer Breather Filter"
      ]
    },
    {
      type: "2500 Hours Service",
      interval: 2500,
      lastServiceHours: 0,
      nextDueHours: 2500,
      status: "dueSoon",
      tasks: [
        "Engine Oil 15w40",
        "Lube Filter",
        "Diesel Filter",
        "W/Sep Filter",
        "Air Filter [Outer]",
        "Coalescer Breather Filter",
        "Crown Oil Service"
      ]
    },
    {
      type: "2000 Hours Service",
      interval: 2000,
      lastServiceHours: 2000,
      nextDueHours: 4000,
      status: "ok",
      tasks: [
        "TQ Oil Change",
        "Hydraulic Filter",
        "Hub Greasing"
      ]
    }
  ];

  return (
    <div className="p-6">
      <ServiceDetailTable services={mockServices} currentHours={2480} />
    </div>
  );
}
