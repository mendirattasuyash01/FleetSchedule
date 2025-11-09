import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import ServiceStatusBadge, { ServiceStatus } from "./ServiceStatusBadge";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState, Fragment } from "react";

export interface ServiceDetail {
  type: string;
  interval: number;
  lastServiceHours: number;
  nextDueHours: number;
  status: ServiceStatus;
  tasks: string[];
}

interface ServiceDetailTableProps {
  services: ServiceDetail[];
  currentHours: number;
}

export default function ServiceDetailTable({ services, currentHours }: ServiceDetailTableProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const toggleRow = (type: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(type)) {
      newExpanded.delete(type);
    } else {
      newExpanded.add(type);
    }
    setExpandedRows(newExpanded);
  };

  return (
    <div className="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[40px]"></TableHead>
            <TableHead>Service Type</TableHead>
            <TableHead className="text-right">Last Service</TableHead>
            <TableHead className="text-right">Next Due</TableHead>
            <TableHead className="text-right">Hours Until Due</TableHead>
            <TableHead className="text-center">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {services.map((service) => {
            const hoursUntilDue = service.nextDueHours - currentHours;
            const isExpanded = expandedRows.has(service.type);
            
            return (
              <Fragment key={service.type}>
                <TableRow 
                  className="cursor-pointer hover-elevate"
                  onClick={() => toggleRow(service.type)}
                  data-testid={`row-service-${service.type.replace(/\s+/g, '-')}`}
                >
                  <TableCell>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </TableCell>
                  <TableCell className="font-medium">
                    {service.type}
                    <Badge variant="outline" className="ml-2 text-xs">
                      Every {service.interval}h
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {service.lastServiceHours > 0 
                      ? service.lastServiceHours.toLocaleString() 
                      : "Never"}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {service.nextDueHours.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    <span className={
                      hoursUntilDue < 0 ? "text-service-overdue font-semibold" :
                      hoursUntilDue <= 50 ? "text-service-dueSoon font-semibold" :
                      "text-muted-foreground"
                    }>
                      {hoursUntilDue < 0 ? `${Math.abs(hoursUntilDue)}h overdue` : `${hoursUntilDue}h`}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center">
                      <ServiceStatusBadge status={service.status} />
                    </div>
                  </TableCell>
                </TableRow>
                {isExpanded && (
                  <TableRow>
                    <TableCell colSpan={6} className="bg-muted/30">
                      <div className="py-3 px-4">
                        <div className="text-sm font-medium mb-2">Tasks:</div>
                        <ul className="text-sm space-y-1 text-muted-foreground">
                          {service.tasks.map((task, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-primary">•</span>
                              <span>{task}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
