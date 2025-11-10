import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface StatusCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  iconColor: string;
  description?: string;
  onClick?: () => void;
  isActive?: boolean;
}

export default function StatusCard({ title, value, icon: Icon, iconColor, description, onClick, isActive }: StatusCardProps) {
  const isClickable = !!onClick;
  
  return (
    <Card 
      className={`${isClickable ? 'cursor-pointer hover-elevate active-elevate-2' : ''} ${isActive ? 'border-primary border-2' : ''}`}
      onClick={onClick}
      data-testid={`card-${title.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-xs sm:text-sm font-medium">{title}</CardTitle>
        <Icon className={`h-3 w-3 sm:h-4 sm:w-4 ${iconColor}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl sm:text-3xl font-bold font-mono" data-testid={`text-${title.toLowerCase().replace(/\s+/g, '-')}-count`}>{value}</div>
        {description && (
          <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}
