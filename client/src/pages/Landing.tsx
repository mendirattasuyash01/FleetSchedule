import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TruckIcon, CalendarCheck, BarChart3, Shield } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-sm shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary text-primary-foreground p-2 rounded-lg shadow-md">
              <TruckIcon className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold">Fleet Manager</h1>
          </div>
          <Button onClick={handleLogin} data-testid="button-login" className="shadow-md">
            Log In
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-6xl w-full space-y-16">
          <div className="text-center space-y-6">
            <div className="inline-block">
              <div className="bg-primary/10 border border-primary/20 text-primary px-4 py-1.5 rounded-full text-sm font-medium mb-4">
                Professional Fleet Management
              </div>
            </div>
            <h2 className="text-5xl md:text-6xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
              Vehicle Service<br />Scheduling System
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Track and manage service schedules for your entire fleet. 
              Automated reminders, real-time status tracking, and comprehensive maintenance history.
            </p>
            <div className="pt-6">
              <Button size="lg" onClick={handleLogin} data-testid="button-login-hero" className="shadow-lg text-lg px-8 py-6">
                Get Started
              </Button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-2 hover:border-primary/50 transition-all shadow-lg hover:shadow-xl">
              <CardHeader>
                <div className="bg-primary/10 w-12 h-12 rounded-lg flex items-center justify-center mb-3">
                  <TruckIcon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-lg">Fleet Management</CardTitle>
                <CardDescription className="text-sm">
                  Manage 500+ vehicles across customizable categories
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 hover:border-primary/50 transition-all shadow-lg hover:shadow-xl">
              <CardHeader>
                <div className="bg-accent/30 w-12 h-12 rounded-lg flex items-center justify-center mb-3">
                  <CalendarCheck className="h-6 w-6 text-accent-foreground" />
                </div>
                <CardTitle className="text-lg">Service Tracking</CardTitle>
                <CardDescription className="text-sm">
                  Automated service reminders based on hour meters and intervals
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 hover:border-primary/50 transition-all shadow-lg hover:shadow-xl">
              <CardHeader>
                <div className="bg-chart-3/20 w-12 h-12 rounded-lg flex items-center justify-center mb-3">
                  <BarChart3 className="h-6 w-6 text-chart-3" />
                </div>
                <CardTitle className="text-lg">Status Dashboard</CardTitle>
                <CardDescription className="text-sm">
                  Real-time status indicators: OK, Due Soon, Overdue
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 hover:border-primary/50 transition-all shadow-lg hover:shadow-xl">
              <CardHeader>
                <div className="bg-chart-4/20 w-12 h-12 rounded-lg flex items-center justify-center mb-3">
                  <Shield className="h-6 w-6 text-chart-4" />
                </div>
                <CardTitle className="text-lg">Access Control</CardTitle>
                <CardDescription className="text-sm">
                  Role-based permissions for secure fleet management
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Log in with Google, GitHub, or email to access your fleet dashboard
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t bg-card/30 backdrop-blur-sm py-6 mt-auto">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          Professional Fleet Management System
        </div>
      </footer>
    </div>
  );
}
