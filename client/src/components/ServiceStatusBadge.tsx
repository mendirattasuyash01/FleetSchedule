import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertTriangle, XCircle } from "lucide-react";

export type ServiceStatus = "ok" | "dueSoon" | "overdue";

interface ServiceStatusBadgeProps {
  status: ServiceStatus;
  compact?: boolean;
}

export default function ServiceStatusBadge({ status, compact = false }: ServiceStatusBadgeProps) {
  const statusConfig = {
    ok: {
      label: "OK",
      icon: CheckCircle,
      className: "bg-service-ok/10 text-service-ok border-service-ok/20",
    },
    dueSoon: {
      label: "Due Soon",
      icon: AlertTriangle,
      className: "bg-service-dueSoon/10 text-service-dueSoon border-service-dueSoon/20",
    },
    overdue: {
      label: "Overdue",
      icon: XCircle,
      className: "bg-service-overdue/10 text-service-overdue border-service-overdue/20",
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Badge 
      variant="outline" 
      className={`${config.className} gap-1`}
      data-testid={`badge-status-${status}`}
    >
      <Icon className="h-3 w-3" />
      {!compact && config.label}
    </Badge>
  );
}
