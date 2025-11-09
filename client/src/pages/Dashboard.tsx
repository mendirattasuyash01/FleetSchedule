import { useState, useMemo, useRef } from "react";
import { Truck, CheckCircle, AlertTriangle, XCircle, Search, Plus, Upload, Download, Trash2, FileDown, Tag, Circle, Battery } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import StatusCard from "@/components/StatusCard";
import CategoryFilter, { VehicleCategory } from "@/components/CategoryFilter";
import VehicleCard, { Vehicle, VehicleService } from "@/components/VehicleCard";
import UpdateHoursDialog from "@/components/UpdateHoursDialog";
import VehicleDetailDialog from "@/components/VehicleDetailDialog";
import CreateCategoryDialog from "@/components/CreateCategoryDialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Category } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ServiceStatus } from "@/components/ServiceStatusBadge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useSite } from "@/contexts/SiteContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertVehicleSchema } from "@shared/schema";
import { z } from "zod";

interface ApiVehicle {
  id: string;
  vehicleId: string;
  category: string;
  currentHours: number;
  services: {
    id: string;
    vehicleId: string;
    serviceType: string;
    interval: number;
    lastServiceHours: number;
    lastServiceDate: string | null;
  }[];
}

function calculateServiceStatus(currentHours: number, lastServiceHours: number, interval: number): ServiceStatus {
  const nextDueHours = lastServiceHours + interval;
  const hoursUntilDue = nextDueHours - currentHours;
  
  if (hoursUntilDue < 0) return "overdue";
  if (hoursUntilDue <= 50) return "dueSoon";
  return "ok";
}

function transformApiVehicle(apiVehicle: ApiVehicle): Vehicle {
  return {
    id: apiVehicle.vehicleId,
    dbId: apiVehicle.id,
    category: apiVehicle.category,
    currentHours: apiVehicle.currentHours,
    services: apiVehicle.services.map(service => ({
      id: service.id,
      type: service.serviceType,
      interval: service.interval,
      lastServiceHours: service.lastServiceHours,
      lastServiceDate: service.lastServiceDate,
      status: calculateServiceStatus(
        apiVehicle.currentHours,
        service.lastServiceHours,
        service.interval
      ),
    })),
  };
}

const addVehicleFormSchema = insertVehicleSchema.extend({
  currentHours: z.coerce.number().min(0, "Hours must be non-negative"),
});

type AddVehicleFormValues = z.infer<typeof addVehicleFormSchema>;

type StatusFilter = "all" | "ok" | "dueSoon" | "overdue";

export default function Dashboard() {
  const { toast } = useToast();
  const { isOwner } = useAuth();
  const { selectedSiteId } = useSite();
  const [selectedCategory, setSelectedCategory] = useState<VehicleCategory>("all");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [createCategoryDialogOpen, setCreateCategoryDialogOpen] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<{ id: string; dbId: string } | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importResults, setImportResults] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addVehicleForm = useForm<AddVehicleFormValues>({
    resolver: zodResolver(addVehicleFormSchema),
    defaultValues: {
      vehicleId: "",
      category: "",
      currentHours: 0,
    },
  });

  const { data: apiVehicles = [], isLoading, isError } = useQuery<ApiVehicle[]>({
    queryKey: ["/api/vehicles", { siteId: selectedSiteId }],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories", { siteId: selectedSiteId }],
  });

  const { data: tyreStats } = useQuery<{
    recent: number;
    medium: number;
    old: number;
    total: number;
    ranges: { recent: string; medium: string; old: string };
  }>({
    queryKey: ["/api/tyres/stats", { siteId: selectedSiteId }],
  });

  const { data: batteryStats } = useQuery<{
    recent: number;
    medium: number;
    old: number;
    total: number;
    ranges: { recent: string; medium: string; old: string };
  }>({
    queryKey: ["/api/batteries/stats", { siteId: selectedSiteId }],
  });

  const vehicles = useMemo(() => 
    apiVehicles.map(transformApiVehicle),
    [apiVehicles]
  );

  const selectedVehicle = useMemo(() => 
    selectedVehicleId ? vehicles.find(v => v.id === selectedVehicleId) || null : null,
    [selectedVehicleId, vehicles]
  );

  const updateHoursMutation = useMutation({
    mutationFn: async ({ id, currentHours }: { id: string; currentHours: number }) => {
      const apiVehicle = apiVehicles.find(v => v.vehicleId === id);
      if (!apiVehicle) throw new Error("Vehicle not found");
      
      return apiRequest("PUT", `/api/vehicles/${apiVehicle.id}/hours`, { currentHours });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles", { siteId: selectedSiteId }] });
      toast({
        title: "Success",
        description: "Vehicle hours updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update vehicle hours",
        variant: "destructive",
      });
    },
  });

  const addVehicleMutation = useMutation({
    mutationFn: async (data: AddVehicleFormValues) => {
      return apiRequest("POST", "/api/vehicles", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles", { siteId: selectedSiteId }] });
      setAddDialogOpen(false);
      addVehicleForm.reset();
      toast({
        title: "Success",
        description: "Vehicle added successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to add vehicle",
        variant: "destructive",
      });
    },
  });

  const deleteVehicleMutation = useMutation({
    mutationFn: async (dbId: string) => {
      return apiRequest("DELETE", `/api/vehicles/${dbId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles", { siteId: selectedSiteId }] });
      setDeleteDialogOpen(false);
      setVehicleToDelete(null);
      toast({
        title: "Success",
        description: "Vehicle deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete vehicle",
        variant: "destructive",
      });
    },
  });

  const importVehiclesMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/vehicles/import', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Import failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles", { siteId: selectedSiteId }] });
      setImportResults(data);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      toast({
        title: "Import Complete",
        description: `Created: ${data.created}, Skipped: ${data.duplicatesSkipped}, Errors: ${data.validationErrors}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Import Failed",
        description: error?.message || "Failed to import vehicles",
        variant: "destructive",
      });
    },
  });

  const getVehicleStatus = (vehicle: Vehicle): "ok" | "dueSoon" | "overdue" => {
    if (vehicle.services.some(s => s.status === "overdue")) return "overdue";
    if (vehicle.services.some(s => s.status === "dueSoon")) return "dueSoon";
    return "ok";
  };

  // First filter by category and search
  const categoryFilteredVehicles = vehicles.filter((vehicle) => {
    const matchesCategory = selectedCategory === "all" || vehicle.category === selectedCategory;
    return matchesCategory;
  });

  // Calculate status counts based on category-filtered vehicles
  const totalVehicles = categoryFilteredVehicles.length;
  const okCount = categoryFilteredVehicles.filter(v => 
    v.services.every(s => s.status === "ok")
  ).length;
  const dueSoonCount = categoryFilteredVehicles.filter(v => 
    v.services.some(s => s.status === "dueSoon") && 
    !v.services.some(s => s.status === "overdue")
  ).length;
  const overdueCount = categoryFilteredVehicles.filter(v => 
    v.services.some(s => s.status === "overdue")
  ).length;

  // Then apply search and status filters for display
  const filteredVehicles = categoryFilteredVehicles.filter((vehicle) => {
    const matchesSearch = vehicle.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = selectedStatus === "all" || getVehicleStatus(vehicle) === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  const categoryCounts: Record<VehicleCategory, number> = useMemo(() => {
    const counts: Record<string, number> = { all: vehicles.length };
    categories.forEach(cat => {
      counts[cat.name] = vehicles.filter(v => v.category === cat.name).length;
    });
    return counts;
  }, [vehicles, categories]);

  const handleViewDetails = (vehicle: Vehicle) => {
    setSelectedVehicleId(vehicle.id);
    setDetailDialogOpen(true);
  };

  const handleUpdateHours = (vehicle: Vehicle) => {
    setSelectedVehicleId(vehicle.id);
    setUpdateDialogOpen(true);
  };

  const handleHoursUpdate = (vehicleId: string, newHours: number) => {
    updateHoursMutation.mutate({ id: vehicleId, currentHours: newHours });
  };

  const handleAddVehicle = (data: AddVehicleFormValues) => {
    addVehicleMutation.mutate(data);
  };

  const handleDeleteVehicle = (vehicleId: string) => {
    const apiVehicle = apiVehicles.find(v => v.vehicleId === vehicleId);
    if (apiVehicle) {
      setVehicleToDelete({ id: vehicleId, dbId: apiVehicle.id });
      setDeleteDialogOpen(true);
    }
  };

  const confirmDelete = () => {
    if (vehicleToDelete) {
      deleteVehicleMutation.mutate(vehicleToDelete.dbId);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      importVehiclesMutation.mutate(file);
    }
  };

  const handleExport = async () => {
    try {
      const response = await fetch('/api/vehicles/export');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vehicles.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Export Complete",
        description: "Vehicle data exported successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export vehicle data",
        variant: "destructive",
      });
    }
  };

  const handleDownloadTemplate = async (format: 'csv' | 'excel') => {
    try {
      const response = await fetch(`/api/vehicles/template?format=${format}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'excel' ? 'vehicle-template.xlsx' : 'vehicle-template.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Template Downloaded",
        description: `${format === 'excel' ? 'Excel' : 'CSV'} template downloaded successfully`,
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download template",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-medium">Loading vehicles...</div>
          <div className="text-sm text-muted-foreground mt-2">Please wait</div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <div className="text-lg font-medium">Failed to load vehicles</div>
          <div className="text-sm text-muted-foreground mt-2">
            Please check your connection and try again
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-gradient-to-br from-primary/5 via-background to-accent/5 border-b shadow-sm">
        <div className="container mx-auto px-6 py-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-3" data-testid="text-page-title">
                <div className="bg-primary text-primary-foreground p-2 rounded-lg shadow-md">
                  <Truck className="h-6 w-6" />
                </div>
                SKY Fleet Management Service
              </h1>
              <p className="text-muted-foreground mt-2 text-sm">
                Monitor and manage service schedules for your entire fleet
              </p>
            </div>
            <div className="flex gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="default"
                    data-testid="button-download-template"
                  >
                    <FileDown className="h-4 w-4 mr-2" />
                    Download Template
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem 
                    onClick={() => handleDownloadTemplate('csv')}
                    data-testid="menu-item-template-csv"
                  >
                    CSV Template
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => handleDownloadTemplate('excel')}
                    data-testid="menu-item-template-excel"
                  >
                    Excel Template
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {isOwner && (
                <Button 
                  variant="outline" 
                  size="default"
                  onClick={handleExport}
                  data-testid="button-export-csv"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              )}
              <Button 
                variant="outline" 
                size="default"
                onClick={() => fileInputRef.current?.click()}
                disabled={importVehiclesMutation.isPending}
                data-testid="button-import-csv"
              >
                <Upload className="h-4 w-4 mr-2" />
                {importVehiclesMutation.isPending ? "Importing..." : "Import"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xls,.xlsx"
                onChange={handleFileSelect}
                className="hidden"
                data-testid="input-file-upload"
              />
              {isOwner && (
                <Button 
                  variant="outline" 
                  size="default"
                  onClick={() => setCreateCategoryDialogOpen(true)}
                  data-testid="button-create-category"
                >
                  <Tag className="h-4 w-4 mr-2" />
                  Create Category
                </Button>
              )}
              <Button 
                variant="default" 
                size="default"
                onClick={() => setAddDialogOpen(true)}
                data-testid="button-add-vehicle"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Vehicle
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatusCard 
            title="Total Vehicles" 
            value={totalVehicles} 
            icon={Truck} 
            iconColor="text-primary"
            description={selectedCategory === "all" ? "Active fleet" : `In ${categories.find(c => c.name === selectedCategory)?.displayName || selectedCategory}`}
            onClick={() => setSelectedStatus("all")}
            isActive={selectedStatus === "all"}
          />
          <StatusCard 
            title="OK Status" 
            value={okCount} 
            icon={CheckCircle} 
            iconColor="text-service-ok"
            description={selectedCategory === "all" ? "All services current" : "Services current"}
            onClick={() => setSelectedStatus("ok")}
            isActive={selectedStatus === "ok"}
          />
          <StatusCard 
            title="Due Soon" 
            value={dueSoonCount} 
            icon={AlertTriangle} 
            iconColor="text-service-dueSoon"
            description={selectedCategory === "all" ? "Within 50 hours" : "Needs attention soon"}
            onClick={() => setSelectedStatus("dueSoon")}
            isActive={selectedStatus === "dueSoon"}
          />
          <StatusCard 
            title="Overdue" 
            value={overdueCount} 
            icon={XCircle} 
            iconColor="text-service-overdue"
            description={selectedCategory === "all" ? "Requires immediate attention" : "Needs service now"}
            onClick={() => setSelectedStatus("overdue")}
            isActive={selectedStatus === "overdue"}
          />
        </div>

        {(tyreStats || batteryStats) && (
          <>
            <div className="pt-8">
              <h2 className="text-xl font-semibold mb-4">Fleet Consumables</h2>
            </div>
            
            {tyreStats && (
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Tyre Replacements ({tyreStats.total} total)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <StatusCard 
                    title="Recent" 
                    value={tyreStats.recent} 
                    icon={Circle} 
                    iconColor="text-service-ok"
                    description={tyreStats.ranges.recent}
                    data-testid="card-tyres-recent"
                  />
                  <StatusCard 
                    title="Medium" 
                    value={tyreStats.medium} 
                    icon={Circle} 
                    iconColor="text-service-dueSoon"
                    description={tyreStats.ranges.medium}
                    data-testid="card-tyres-medium"
                  />
                  <StatusCard 
                    title="Old" 
                    value={tyreStats.old} 
                    icon={Circle} 
                    iconColor="text-service-overdue"
                    description={tyreStats.ranges.old}
                    data-testid="card-tyres-old"
                  />
                </div>
              </div>
            )}
            
            {batteryStats && (
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Battery Replacements ({batteryStats.total} total)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <StatusCard 
                    title="Recent" 
                    value={batteryStats.recent} 
                    icon={Battery} 
                    iconColor="text-service-ok"
                    description={batteryStats.ranges.recent}
                    data-testid="card-batteries-recent"
                  />
                  <StatusCard 
                    title="Medium" 
                    value={batteryStats.medium} 
                    icon={Battery} 
                    iconColor="text-service-dueSoon"
                    description={batteryStats.ranges.medium}
                    data-testid="card-batteries-medium"
                  />
                  <StatusCard 
                    title="Old" 
                    value={batteryStats.old} 
                    icon={Battery} 
                    iconColor="text-service-overdue"
                    description={batteryStats.ranges.old}
                    data-testid="card-batteries-old"
                  />
                </div>
              </div>
            )}
          </>
        )}

        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <CategoryFilter 
              selected={selectedCategory} 
              onSelect={setSelectedCategory}
              counts={categoryCounts}
            />
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search vehicles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
          </div>

          <div className="text-sm text-muted-foreground">
            Showing {filteredVehicles.length} of {totalVehicles} vehicles
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredVehicles.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onViewDetails={handleViewDetails}
                onUpdateHours={handleUpdateHours}
                onDelete={handleDeleteVehicle}
                isOwner={isOwner}
              />
            ))}
          </div>

          {filteredVehicles.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No vehicles found matching your criteria</p>
            </div>
          )}
        </div>
      </div>

      <UpdateHoursDialog
        open={updateDialogOpen}
        onOpenChange={setUpdateDialogOpen}
        vehicle={selectedVehicle}
        onUpdate={handleHoursUpdate}
      />

      <VehicleDetailDialog
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        vehicle={selectedVehicle}
        onUpdateHours={handleUpdateHours}
      />

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent data-testid="dialog-add-vehicle">
          <DialogHeader>
            <DialogTitle>Add New Vehicle</DialogTitle>
            <DialogDescription>
              Enter the vehicle details to add it to your fleet
            </DialogDescription>
          </DialogHeader>
          <Form {...addVehicleForm}>
            <form onSubmit={addVehicleForm.handleSubmit(handleAddVehicle)} className="space-y-4">
              <FormField
                control={addVehicleForm.control}
                name="vehicleId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vehicle ID</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., LOADER-001" 
                        {...field} 
                        data-testid="input-vehicle-id"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addVehicleForm.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-category">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map(cat => (
                          <SelectItem key={cat.id} value={cat.name}>
                            {cat.displayName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addVehicleForm.control}
                name="currentHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Hours</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="0" 
                        {...field} 
                        data-testid="input-current-hours"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setAddDialogOpen(false)}
                  data-testid="button-cancel-add"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={addVehicleMutation.isPending}
                  data-testid="button-submit-add"
                >
                  {addVehicleMutation.isPending ? "Adding..." : "Add Vehicle"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent data-testid="dialog-delete-vehicle">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Vehicle</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete vehicle {vehicleToDelete?.id}? This action cannot be undone and will also remove all service records for this vehicle.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteVehicleMutation.isPending}
              data-testid="button-confirm-delete"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteVehicleMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {importResults && (
        <Dialog open={!!importResults} onOpenChange={() => setImportResults(null)}>
          <DialogContent data-testid="dialog-import-results">
            <DialogHeader>
              <DialogTitle>Import Results</DialogTitle>
              <DialogDescription>
                Summary of the CSV import operation
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Processed:</span>
                <span className="text-sm font-medium">{importResults.totalProcessed}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Created:</span>
                <span className="text-sm font-medium text-service-ok">{importResults.created}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Duplicates Skipped:</span>
                <span className="text-sm font-medium text-service-dueSoon">{importResults.duplicatesSkipped}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Validation Errors:</span>
                <span className="text-sm font-medium text-destructive">{importResults.validationErrors}</span>
              </div>
              {importResults.errors && importResults.errors.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium">Errors:</p>
                  <div className="max-h-48 overflow-y-auto border rounded-md p-2 space-y-1">
                    {importResults.errors.map((err: any, idx: number) => (
                      <div key={idx} className="text-xs text-destructive">
                        Row {err.row} ({err.vehicleId}): {err.error}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button onClick={() => setImportResults(null)} data-testid="button-close-results">
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <CreateCategoryDialog
        open={createCategoryDialogOpen}
        onOpenChange={setCreateCategoryDialogOpen}
      />
    </div>
  );
}
