import { useState, useMemo, useRef } from "react";
import { Truck, CheckCircle, AlertTriangle, XCircle, Search, Plus, Upload, Download, Trash2, FileDown, Tag, Circle, Battery, ChevronDown, ChevronRight, MoreVertical } from "lucide-react";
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { ServiceStatus } from "@/components/ServiceStatusBadge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useSite } from "@/contexts/SiteContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertVehicleSchema } from "@shared/schema";
import { z } from "zod";
import { TyreAnalyticsDashboard } from "@/pages/tyres/components/TyreAnalyticsDashboard";
import { BatteryAnalyticsDashboard } from "@/pages/batteries/components/BatteryAnalyticsDashboard";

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

type ConsumableDetail = {
  tyreId?: string;
  batteryId?: string;
  newTyreNo?: string | null;
  oldTyreNo?: string | null;
  newBatteryNo?: string | null;
  oldBatteryNo?: string | null;
  fittingDate: string;
  purchaseDate?: string | null;
  category: string;
  vehicleId: string;
  vehicleDbId: string;
};

function ConsumableSection({ 
  title, 
  count, 
  description, 
  items, 
  type, 
  statusColor 
}: { 
  title: string; 
  count: number; 
  description: string; 
  items: ConsumableDetail[]; 
  type: 'tyre' | 'battery'; 
  statusColor: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const Icon = type === 'tyre' ? Circle : Battery;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="border rounded-md">
        <CollapsibleTrigger className="w-full" data-testid={`button-toggle-${type}-${title.toLowerCase()}`}>
          <div className="flex items-center justify-between p-4 hover-elevate active-elevate-2">
            <div className="flex items-center gap-3">
              <Icon className={`h-5 w-5 ${statusColor}`} />
              <div className="text-left">
                <div className="font-semibold">{title}</div>
                <div className="text-sm text-muted-foreground">{description}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-2xl font-bold">{count}</div>
              {isOpen ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
            </div>
          </div>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          {items.length > 0 ? (
            <div className="border-t overflow-x-auto">
              <Table className="min-w-[600px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Vehicle ID</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>{type === 'tyre' ? 'New Tyre' : 'New Battery'}</TableHead>
                    <TableHead>{type === 'tyre' ? 'Old Tyre' : 'Old Battery'}</TableHead>
                    <TableHead>Fitting Date</TableHead>
                    <TableHead>Purchase Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, idx) => {
                    const key = type === 'tyre' 
                      ? (item.tyreId || `${type}-${item.vehicleDbId}-${idx}`)
                      : (item.batteryId || `${type}-${item.vehicleDbId}-${idx}`);
                    return (
                      <TableRow key={key} data-testid={`row-${type}-${item.vehicleId}`}>
                        <TableCell className="font-medium">{item.vehicleId}</TableCell>
                        <TableCell>{item.category}</TableCell>
                        <TableCell>{type === 'tyre' ? (item.newTyreNo || '-') : (item.newBatteryNo || '-')}</TableCell>
                        <TableCell>{type === 'tyre' ? (item.oldTyreNo || '-') : (item.oldBatteryNo || '-')}</TableCell>
                        <TableCell>{item.fittingDate ? new Date(item.fittingDate).toLocaleDateString() : '-'}</TableCell>
                        <TableCell>{item.purchaseDate ? new Date(item.purchaseDate).toLocaleDateString() : '-'}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="p-4 text-center text-muted-foreground border-t">
              No {type}s in this category
            </div>
          )}
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export default function Dashboard() {
  const { toast } = useToast();
  const { isOwner } = useAuth();
  const { selectedSiteId } = useSite();
  const [selectedTab, setSelectedTab] = useState<'fleet' | 'tyres' | 'batteries'>('fleet');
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

  const { data: tyreDetails, isLoading: tyresLoading, isError: tyresError } = useQuery<{
    recent: ConsumableDetail[];
    medium: ConsumableDetail[];
    old: ConsumableDetail[];
  }>({
    queryKey: ["/api/tyres/details", { siteId: selectedSiteId }],
  });

  const { data: batteryDetails, isLoading: batteriesLoading, isError: batteriesError } = useQuery<{
    recent: ConsumableDetail[];
    medium: ConsumableDetail[];
    old: ConsumableDetail[];
  }>({
    queryKey: ["/api/batteries/details", { siteId: selectedSiteId }],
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
        <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold flex items-center gap-2 sm:gap-3" data-testid="text-page-title">
                <div className="bg-primary text-primary-foreground p-1.5 sm:p-2 rounded-lg shadow-md flex-shrink-0">
                  <Truck className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
                </div>
                <span className="truncate">SKY Fleet Management Service</span>
              </h1>
              <p className="text-muted-foreground mt-1 sm:mt-2 text-xs sm:text-sm">
                Monitor and manage service schedules for your entire fleet
              </p>
            </div>
            <div className="flex gap-2 flex-shrink-0 flex-wrap sm:flex-nowrap">
              <div className="hidden md:flex gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm"
                      data-testid="button-download-template"
                    >
                      <FileDown className="h-4 w-4 mr-2" />
                      <span className="hidden lg:inline">Download Template</span>
                      <span className="lg:hidden">Template</span>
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
                    size="sm"
                    onClick={handleExport}
                    data-testid="button-export-csv"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  size="sm"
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
                    size="sm"
                    onClick={() => setCreateCategoryDialogOpen(true)}
                    data-testid="button-create-category"
                  >
                    <Tag className="h-4 w-4 mr-2" />
                    <span className="hidden lg:inline">Create Category</span>
                    <span className="lg:hidden">Category</span>
                  </Button>
                )}
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild className="md:hidden">
                  <Button 
                    variant="outline" 
                    size="sm"
                    data-testid="button-actions-menu"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem 
                    onClick={() => handleDownloadTemplate('csv')}
                    data-testid="menu-item-template-csv-mobile"
                  >
                    <FileDown className="h-4 w-4 mr-2" />
                    CSV Template
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => handleDownloadTemplate('excel')}
                    data-testid="menu-item-template-excel-mobile"
                  >
                    <FileDown className="h-4 w-4 mr-2" />
                    Excel Template
                  </DropdownMenuItem>
                  {isOwner && (
                    <DropdownMenuItem 
                      onClick={handleExport}
                      data-testid="menu-item-export-mobile"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export Data
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={importVehiclesMutation.isPending}
                    data-testid="menu-item-import-mobile"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {importVehiclesMutation.isPending ? "Importing..." : "Import Data"}
                  </DropdownMenuItem>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.xls,.xlsx"
                    onChange={handleFileSelect}
                    className="hidden"
                    data-testid="input-file-upload"
                  />
                  {isOwner && (
                    <DropdownMenuItem 
                      onClick={() => setCreateCategoryDialogOpen(true)}
                      data-testid="menu-item-create-category-mobile"
                    >
                      <Tag className="h-4 w-4 mr-2" />
                      Create Category
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              
              <Button 
                variant="default" 
                size="sm"
                onClick={() => setAddDialogOpen(true)}
                data-testid="button-add-vehicle"
                className="flex-1 sm:flex-initial"
              >
                <Plus className="h-4 w-4 mr-2" />
                <span className="hidden xs:inline">Add Vehicle</span>
                <span className="xs:hidden">Add</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Tabs value={selectedTab} onValueChange={(v) => setSelectedTab(v as 'fleet' | 'tyres' | 'batteries')}>
        <div className="container mx-auto px-3 sm:px-6 pt-3 sm:pt-4">
          <TabsList className="grid w-full max-w-md grid-cols-3 text-xs sm:text-sm">
            <TabsTrigger value="fleet" data-testid="tab-fleet" className="text-xs sm:text-sm">
              <span className="hidden xs:inline">Fleet Overview</span>
              <span className="xs:hidden">Fleet</span>
            </TabsTrigger>
            <TabsTrigger value="tyres" data-testid="tab-tyres" className="text-xs sm:text-sm">Tyres</TabsTrigger>
            <TabsTrigger value="batteries" data-testid="tab-batteries" className="text-xs sm:text-sm">Batteries</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="fleet">
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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

        <div className="pt-8">
          <h2 className="text-xl font-semibold mb-4">Fleet Consumables</h2>
        </div>

        {tyresLoading || batteriesLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading consumables data...
          </div>
        ) : tyresError || batteriesError ? (
          <div className="text-center py-8 text-destructive">
            Failed to load consumables data. Please try again.
          </div>
        ) : (
          <>
            {tyreDetails && (
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Tyre Replacements ({(tyreDetails.recent?.length || 0) + (tyreDetails.medium?.length || 0) + (tyreDetails.old?.length || 0)} total)
                </h3>
                
                <ConsumableSection
                  title="Recent"
                  count={tyreDetails.recent?.length || 0}
                  description="Within 1 month"
                  items={tyreDetails.recent || []}
                  type="tyre"
                  statusColor="text-service-ok"
                />
                
                <ConsumableSection
                  title="Medium"
                  count={tyreDetails.medium?.length || 0}
                  description="1-6 months ago"
                  items={tyreDetails.medium || []}
                  type="tyre"
                  statusColor="text-service-dueSoon"
                />
                
                <ConsumableSection
                  title="Old"
                  count={tyreDetails.old?.length || 0}
                  description="Over 6 months ago"
                  items={tyreDetails.old || []}
                  type="tyre"
                  statusColor="text-service-overdue"
                />
              </div>
            )}
            
            {batteryDetails && (
              <div className="space-y-4 mt-8">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Battery Replacements ({(batteryDetails.recent?.length || 0) + (batteryDetails.medium?.length || 0) + (batteryDetails.old?.length || 0)} total)
                </h3>
                
                <ConsumableSection
                  title="Recent"
                  count={batteryDetails.recent?.length || 0}
                  description="Within 1 month"
                  items={batteryDetails.recent || []}
                  type="battery"
                  statusColor="text-service-ok"
                />
                
                <ConsumableSection
                  title="Medium"
                  count={batteryDetails.medium?.length || 0}
                  description="1-6 months ago"
                  items={batteryDetails.medium || []}
                  type="battery"
                  statusColor="text-service-dueSoon"
                />
                
                <ConsumableSection
                  title="Old"
                  count={batteryDetails.old?.length || 0}
                  description="Over 6 months ago"
                  items={batteryDetails.old || []}
                  type="battery"
                  statusColor="text-service-overdue"
                />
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
      </TabsContent>

      <TabsContent value="tyres" className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <TyreAnalyticsDashboard selectedSiteId={selectedSiteId} />
      </TabsContent>

      <TabsContent value="batteries" className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <BatteryAnalyticsDashboard selectedSiteId={selectedSiteId} />
      </TabsContent>
      </Tabs>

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
