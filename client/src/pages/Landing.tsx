import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TruckIcon, CalendarCheck, BarChart3, Shield } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TruckIcon className="h-6 w-6" />
            <h1 className="text-xl font-semibold">Fleet Manager</h1>
          </div>
          <Button onClick={handleLogin} data-testid="button-login">
            Log In
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4">
        <div className="max-w-4xl w-full space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-4xl font-bold tracking-tight">
              Vehicle Service Scheduling System
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Track and manage service schedules for your entire fleet. 
              Automated reminders, status tracking, and comprehensive history.
            </p>
            <div className="pt-4">
              <Button size="lg" onClick={handleLogin} data-testid="button-login-hero">
                Get Started
              </Button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <TruckIcon className="h-8 w-8 mb-2 text-primary" />
                <CardTitle>Fleet Management</CardTitle>
                <CardDescription>
                  Manage 500+ vehicles across customizable categories
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <CalendarCheck className="h-8 w-8 mb-2 text-primary" />
                <CardTitle>Service Tracking</CardTitle>
                <CardDescription>
                  Automated service reminders based on hour meters and intervals
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <BarChart3 className="h-8 w-8 mb-2 text-primary" />
                <CardTitle>Status Dashboard</CardTitle>
                <CardDescription>
                  Real-time status indicators: OK, Due Soon, Overdue
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Shield className="h-8 w-8 mb-2 text-primary" />
                <CardTitle>Access Control</CardTitle>
                <CardDescription>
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

      <footer className="border-t py-6">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          Fleet Management System
        </div>
      </footer>
    </div>
  );
}
