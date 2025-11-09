import { useQuery } from "@tanstack/react-query";
import { useSite } from "@/contexts/SiteContext";
import { useAuth } from "@/hooks/useAuth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2 } from "lucide-react";

interface Site {
  id: string;
  name: string;
  code: string;
  address: string | null;
}

export function SiteSelector() {
  const { user, isOwner } = useAuth();
  const { selectedSiteId, setSelectedSiteId } = useSite();

  const { data: sites = [], isLoading } = useQuery<Site[]>({
    queryKey: ["/api/sites"],
    enabled: !!user,
  });

  if (isLoading || sites.length === 0) {
    return null;
  }

  const handleValueChange = (value: string) => {
    if (value === "all") {
      setSelectedSiteId(null);
    } else {
      setSelectedSiteId(value);
    }
  };

  const currentValue = selectedSiteId || "all";

  return (
    <div className="flex items-center gap-2" data-testid="site-selector-container">
      <Building2 className="h-4 w-4 text-muted-foreground" />
      <Select value={currentValue} onValueChange={handleValueChange}>
        <SelectTrigger className="w-[200px]" data-testid="select-site">
          <SelectValue placeholder="Select site" />
        </SelectTrigger>
        <SelectContent>
          {isOwner && (
            <SelectItem value="all" data-testid="select-item-all-sites">
              All Sites
            </SelectItem>
          )}
          {sites.map((site) => (
            <SelectItem
              key={site.id}
              value={site.id}
              data-testid={`select-item-site-${site.id}`}
            >
              {site.name} ({site.code})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
