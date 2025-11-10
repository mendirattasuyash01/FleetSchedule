import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Settings from "@/pages/Settings";
import Landing from "@/pages/Landing";
import Tyres from "@/pages/Tyres";
import Batteries from "@/pages/Batteries";
import Maintenance from "@/pages/Maintenance";
import AIMaintenance from "@/pages/AIMaintenance";
import TyreAnalyticsPage from "@/pages/tyres/TyreAnalyticsPage";
import BatteryAnalyticsPage from "@/pages/batteries/BatteryAnalyticsPage";
import { useAuth } from "@/hooks/useAuth";
import { SiteProvider } from "@/contexts/SiteContext";
import { SiteSelector } from "@/components/SiteSelector";
import { useIsMobile } from "@/hooks/use-mobile";
import { UserAccountDisplay } from "@/components/UserAccountDisplay";
import { useWebSocket } from "@/hooks/useWebSocket";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/tyres/analytics" component={TyreAnalyticsPage} />
      <Route path="/tyres" component={Tyres} />
      <Route path="/batteries/analytics" component={BatteryAnalyticsPage} />
      <Route path="/batteries" component={Batteries} />
      <Route path="/maintenance" component={Maintenance} />
      <Route path="/ai-maintenance" component={AIMaintenance} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SiteProvider>
          <AuthenticatedLayout style={style} />
        </SiteProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function AuthenticatedLayout({ style }: { style: any }) {
  const { isAuthenticated, isLoading } = useAuth();
  const isMobile = useIsMobile();
  
  // Initialize WebSocket for real-time updates (only when authenticated)
  useWebSocket();

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show landing page for unauthenticated users
  if (!isAuthenticated) {
    return <Landing />;
  }

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <SidebarProvider 
      style={style as React.CSSProperties}
      defaultOpen={!isMobile}
    >
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b p-3 sm:p-4 gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <UserAccountDisplay />
            </div>
            <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
              <SiteSelector />
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                data-testid="button-logout"
                className="text-xs sm:text-sm"
              >
                <LogOut className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                <span className="hidden xs:inline">Log Out</span>
                <span className="xs:hidden">Out</span>
              </Button>
            </div>
          </header>
          <main className="flex-1 overflow-auto">
            <Router />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

export default App;
