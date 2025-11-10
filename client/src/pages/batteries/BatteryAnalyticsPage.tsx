import { BatteryAnalyticsDashboard } from "./components/BatteryAnalyticsDashboard";
import { useSite } from "@/contexts/SiteContext";

export default function BatteryAnalyticsPage() {
  const { selectedSiteId } = useSite();
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="bg-gradient-to-br from-primary/5 via-background to-accent/5 border-b shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <BatteryAnalyticsDashboard selectedSiteId={selectedSiteId} />
        </div>
      </div>
    </div>
  );
}
