import ServiceStatusBadge from '../ServiceStatusBadge';

export default function ServiceStatusBadgeExample() {
  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex gap-2 flex-wrap">
        <ServiceStatusBadge status="ok" />
        <ServiceStatusBadge status="dueSoon" />
        <ServiceStatusBadge status="overdue" />
      </div>
      <div className="flex gap-2 flex-wrap">
        <ServiceStatusBadge status="ok" compact />
        <ServiceStatusBadge status="dueSoon" compact />
        <ServiceStatusBadge status="overdue" compact />
      </div>
    </div>
  );
}
