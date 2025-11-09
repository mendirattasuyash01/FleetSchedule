import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, Plus, Pencil, Trash2, Calendar, DollarSign, Wrench, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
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
import type { Maintenance, Vehicle, Category } from "@shared/schema";
import { format } from "date-fns";

export default function MaintenancePage() {
  const { toast } = useToast();
  const { isOwner } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Maintenance | null>(null);
  const [vehicleFilter, setVehicleFilter] = useState<string>("");
  const [breakdownDialogOpen, setBreakdownDialogOpen] = useState(false);
  const [selectedVehicleForBreakdown, setSelectedVehicleForBreakdown] = useState<string | null>(null);

  // Form state
  const [partName, setPartName] = useState("");
  const [price, setPrice] = useState("");
  const [mechanicName, setMechanicName] = useState("");
  const [maintenanceDate, setMaintenanceDate] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [notes, setNotes] = useState("");
  
  // Additional parts state
  const [additionalParts, setAdditionalParts] = useState<Array<{partName: string; price: string}>>([]);

  // Fetch maintenance records
  const { data: maintenanceRecords = [], isLoading: isLoadingRecords } = useQuery<Maintenance[]>({
    queryKey: ["/api/maintenance"],
  });

  // Fetch maintenance cost statistics
  const { data: costStats, isLoading: isLoadingStats } = useQuery<{
    totalCost: number;
    averageCostPerVehicle: number;
    vehicleCount: number;
    recordCount: number;
    costsByVehicle: Array<{
      vehicleId: string;
      category: string;
      totalCost: number;
      recordCount: number;
      lastMaintenanceDate: Date | null;
      currentHours: number;
    }>;
  }>({
    queryKey: vehicleFilter ? ["/api/maintenance/stats", { vehicleId: vehicleFilter }] : ["/api/maintenance/stats"],
    queryFn: vehicleFilter 
      ? async () => {
          const res = await fetch(`/api/maintenance/stats?vehicleId=${vehicleFilter}`);
          if (!res.ok) throw new Error('Failed to fetch stats');
          return res.json();
        }
      : undefined,
  });

  // Fetch vehicles
  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: ["/api/vehicles"],
  });

  // Fetch categories
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Fetch vehicle maintenance breakdown
  const { data: maintenanceBreakdown = [], isLoading: isLoadingBreakdown } = useQuery<Array<{
    id: string;
    partName: string;
    price: number;
    mechanicName: string;
    maintenanceDate: Date;
    notes: string | null;
  }>>({
    queryKey: selectedVehicleForBreakdown ? ["/api/maintenance/breakdown", selectedVehicleForBreakdown] : [],
    queryFn: selectedVehicleForBreakdown 
      ? async () => {
          const res = await fetch(`/api/maintenance/breakdown/${selectedVehicleForBreakdown}`);
          if (!res.ok) throw new Error('Failed to fetch breakdown');
          return res.json();
        }
      : undefined,
    enabled: !!selectedVehicleForBreakdown,
  });

  // Create maintenance mutation
  const createMaintenanceMutation = useMutation({
    mutationFn: async (data: {
      partName: string;
      price: string;
      mechanicName: string;
      maintenanceDate: Date;
      category: string;
      vehicleId: string;
      notes?: string;
      additionalParts?: Array<{ partName: string; price: string }>;
    }) => {
      return apiRequest("POST", "/api/maintenance", data);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/maintenance/stats"] });
      resetForm();
      
      const totalParts = (data.parts?.length || 0) + 1;
      toast({
        title: "Maintenance Record Added",
        description: `Successfully added maintenance record with ${totalParts} part(s)`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to add maintenance record",
        variant: "destructive",
      });
    },
  });

  // Update maintenance mutation
  const updateMaintenanceMutation = useMutation({
    mutationFn: async (data: {
      id: string;
      partName: string;
      price: string;
      mechanicName: string;
      maintenanceDate: Date;
      category: string;
      vehicleId: string;
      notes?: string;
    }) => {
      const { id, ...updateData } = data;
      return apiRequest("PUT", `/api/maintenance/${id}`, updateData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/maintenance/stats"] });
      setEditDialogOpen(false);
      setEditingRecord(null);
      resetForm();
      toast({
        title: "Maintenance Record Updated",
        description: "Maintenance record has been updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to update maintenance record",
        variant: "destructive",
      });
    },
  });

  // Delete maintenance mutation
  const deleteMaintenanceMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/maintenance/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/maintenance/stats"] });
      setDeleteDialogOpen(false);
      setRecordToDelete(null);
      toast({
        title: "Maintenance Record Deleted",
        description: "Maintenance record has been deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete maintenance record",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setPartName("");
    setPrice("");
    setMechanicName("");
    setMaintenanceDate("");
    setSelectedCategory("");
    setSelectedVehicle("");
    setNotes("");
    setAdditionalParts([]);
  };

  const addAdditionalPart = () => {
    setAdditionalParts([...additionalParts, { partName: "", price: "" }]);
  };

  const removeAdditionalPart = (index: number) => {
    setAdditionalParts(additionalParts.filter((_, i) => i !== index));
  };

  const updateAdditionalPart = (index: number, field: "partName" | "price", value: string) => {
    const updated = [...additionalParts];
    updated[index][field] = value;
    setAdditionalParts(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!partName || !price || !mechanicName || !maintenanceDate || !selectedCategory || !selectedVehicle) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid positive number for price",
        variant: "destructive",
      });
      return;
    }

    // Validate additional parts
    for (let i = 0; i < additionalParts.length; i++) {
      const part = additionalParts[i];
      if (!part.partName || !part.price) {
        toast({
          title: "Validation Error",
          description: `Please fill in all fields for additional part ${i + 1}`,
          variant: "destructive",
        });
        return;
      }
      const partPrice = parseFloat(part.price);
      if (isNaN(partPrice) || partPrice < 0) {
        toast({
          title: "Validation Error",
          description: `Please enter a valid positive number for price in additional part ${i + 1}`,
          variant: "destructive",
        });
        return;
      }
    }

    // Convert additional parts to proper format
    const formattedAdditionalParts = additionalParts.map(part => ({
      partName: part.partName,
      price: parseFloat(part.price).toFixed(2),
      mechanicName,
      maintenanceDate: new Date(maintenanceDate),
      category: selectedCategory,
      notes: notes || undefined,
    }));

    createMaintenanceMutation.mutate({
      partName,
      price: parsedPrice.toFixed(2),
      mechanicName,
      maintenanceDate: new Date(maintenanceDate),
      category: selectedCategory,
      vehicleId: selectedVehicle,
      notes: notes || undefined,
      additionalParts: formattedAdditionalParts.length > 0 ? formattedAdditionalParts : undefined,
    });
  };

  const handleEdit = (record: Maintenance) => {
    setEditingRecord(record);
    setPartName(record.partName);
    setPrice(record.price);
    setMechanicName(record.mechanicName);
    setMaintenanceDate(format(new Date(record.maintenanceDate), "yyyy-MM-dd"));
    setSelectedCategory(record.category);
    setSelectedVehicle(record.vehicleId);
    setNotes(record.notes || "");
    setEditDialogOpen(true);
  };

  const handleUpdate = () => {
    if (!editingRecord) return;
    
    if (!partName || !price || !mechanicName || !maintenanceDate || !selectedCategory || !selectedVehicle) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid positive number for price",
        variant: "destructive",
      });
      return;
    }

    updateMaintenanceMutation.mutate({
      id: editingRecord.id,
      partName,
      price: parsedPrice.toFixed(2),
      mechanicName,
      maintenanceDate: new Date(maintenanceDate),
      category: selectedCategory,
      vehicleId: selectedVehicle,
      notes: notes || undefined,
    });
  };

  const handleDelete = (id: string) => {
    setRecordToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (recordToDelete) {
      deleteMaintenanceMutation.mutate(recordToDelete);
    }
  };

  // Filter records based on search query
  const filteredRecords = maintenanceRecords.filter((record) => {
    const vehicle = vehicles.find((v) => v.id === record.vehicleId);
    const searchLower = searchQuery.toLowerCase();
    return (
      record.partName.toLowerCase().includes(searchLower) ||
      record.mechanicName.toLowerCase().includes(searchLower) ||
      record.category.toLowerCase().includes(searchLower) ||
      record.price.includes(searchQuery) ||
      (vehicle?.vehicleId.toLowerCase().includes(searchLower))
    );
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-maintenance">Maintenance Records</h1>
          <p className="text-muted-foreground">Track parts used, prices, and mechanic details for vehicle maintenance</p>
        </div>
      </div>

      {/* Cost Dashboard */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-xl font-semibold">Maintenance Cost Overview</h2>
          <div className="flex items-center gap-2">
            <Label htmlFor="vehicle-filter" className="text-sm">Filter by Vehicle:</Label>
            <Select 
              value={vehicleFilter || "all"} 
              onValueChange={(value) => setVehicleFilter(value === "all" ? "" : value)}
            >
              <SelectTrigger id="vehicle-filter" className="w-[200px]" data-testid="select-vehicle-filter">
                <SelectValue placeholder="All Vehicles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" data-testid="option-all-vehicles">All Vehicles</SelectItem>
                {vehicles.map((vehicle) => (
                  <SelectItem 
                    key={vehicle.id} 
                    value={vehicle.id}
                    data-testid={`option-vehicle-${vehicle.vehicleId}`}
                  >
                    {vehicle.vehicleId} ({vehicle.category})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        
        {isLoadingStats ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-muted rounded w-24" />
                      <div className="h-6 bg-muted rounded w-32" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : costStats ? (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      <DollarSign className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Maintenance Cost</p>
                      <p className="text-2xl font-bold" data-testid="stat-total-cost">
                        ₹{costStats.totalCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      <Wrench className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Average Cost per Vehicle</p>
                      <p className="text-2xl font-bold" data-testid="stat-avg-cost">
                        ₹{costStats.averageCostPerVehicle.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      <Calendar className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Maintenance Records</p>
                      <p className="text-2xl font-bold" data-testid="stat-record-count">
                        {costStats.recordCount}
                      </p>
                      <p className="text-xs text-muted-foreground">{costStats.vehicleCount} vehicles serviced</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Cost Breakdown by Vehicle */}
            <Card>
              <CardHeader>
                <CardTitle>Cost Breakdown by Vehicle</CardTitle>
                <CardDescription>Detailed maintenance costs for each vehicle in the fleet</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3 text-sm font-medium text-muted-foreground">Vehicle ID</th>
                        <th className="text-left p-3 text-sm font-medium text-muted-foreground">Category</th>
                        <th className="text-right p-3 text-sm font-medium text-muted-foreground">Total Cost</th>
                        <th className="text-right p-3 text-sm font-medium text-muted-foreground">Records</th>
                        <th className="text-right p-3 text-sm font-medium text-muted-foreground">Hours</th>
                        <th className="text-left p-3 text-sm font-medium text-muted-foreground">Last Service</th>
                      </tr>
                    </thead>
                    <tbody>
                      {costStats.costsByVehicle
                        .filter(v => v.recordCount > 0)
                        .map((vehicle) => {
                          const vehicleRecord = vehicles.find(v => v.vehicleId === vehicle.vehicleId);
                          return (
                        <tr 
                          key={vehicle.vehicleId} 
                          className="border-b hover-elevate cursor-pointer" 
                          data-testid={`vehicle-cost-${vehicle.vehicleId}`}
                          onClick={() => {
                            if (vehicleRecord) {
                              setSelectedVehicleForBreakdown(vehicleRecord.id);
                              setBreakdownDialogOpen(true);
                            }
                          }}
                        >
                          <td className="p-3 font-medium">{vehicle.vehicleId}</td>
                          <td className="p-3">
                            <span className="px-2 py-1 bg-primary/10 text-primary rounded text-xs">
                              {vehicle.category}
                            </span>
                          </td>
                          <td className="p-3 text-right font-semibold">
                            ₹{vehicle.totalCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 text-right">{vehicle.recordCount}</td>
                          <td className="p-3 text-right text-muted-foreground">{vehicle.currentHours.toLocaleString()}</td>
                          <td className="p-3 text-muted-foreground">
                            {vehicle.lastMaintenanceDate 
                              ? format(new Date(vehicle.lastMaintenanceDate), 'MMM dd, yyyy')
                              : 'Never'}
                          </td>
                        </tr>
                          );
                        })}
                      {costStats.costsByVehicle.filter(v => v.recordCount > 0).length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-muted-foreground">
                            No maintenance records found. Add maintenance records to see cost breakdown.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search by part name, mechanic, category, price, or vehicle..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-maintenance"
            />
          </div>
        </CardContent>
      </Card>

      {/* Add Maintenance Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Add Maintenance Record
          </CardTitle>
          <CardDescription>Record new maintenance work performed on vehicles</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="partName">Part Name *</Label>
                <Input
                  id="partName"
                  value={partName}
                  onChange={(e) => setPartName(e.target.value)}
                  placeholder="Engine Oil, Brake Pads, etc."
                  data-testid="input-part-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="price">Price *</Label>
                <Input
                  id="price"
                  type="text"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="1500.00"
                  data-testid="input-price"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mechanicName">Mechanic Name *</Label>
                <Input
                  id="mechanicName"
                  value={mechanicName}
                  onChange={(e) => setMechanicName(e.target.value)}
                  placeholder="John Doe"
                  data-testid="input-mechanic-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maintenanceDate">Maintenance Date *</Label>
                <Input
                  id="maintenanceDate"
                  type="date"
                  value={maintenanceDate}
                  onChange={(e) => setMaintenanceDate(e.target.value)}
                  data-testid="input-maintenance-date"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger data-testid="select-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.name} value={cat.name}>
                        {cat.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="vehicle">Vehicle *</Label>
                <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
                  <SelectTrigger data-testid="select-vehicle">
                    <SelectValue placeholder="Select vehicle" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles
                      .filter((v) => !selectedCategory || v.category === selectedCategory)
                      .map((vehicle) => (
                        <SelectItem key={vehicle.id} value={vehicle.id}>
                          {vehicle.vehicleId}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional maintenance details..."
                rows={3}
                data-testid="input-notes"
              />
            </div>

            {/* Additional Parts Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Additional Parts (Optional)</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addAdditionalPart}
                  data-testid="button-add-part"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Part
                </Button>
              </div>

              {additionalParts.length > 0 && (
                <div className="space-y-3 border rounded-lg p-4 bg-muted/20">
                  {additionalParts.map((part, index) => (
                    <div key={index} className="flex gap-2 items-end" data-testid={`additional-part-${index}`}>
                      <div className="flex-1 space-y-2">
                        <Label htmlFor={`additionalPartName-${index}`}>Part Name</Label>
                        <Input
                          id={`additionalPartName-${index}`}
                          value={part.partName}
                          onChange={(e) => updateAdditionalPart(index, "partName", e.target.value)}
                          placeholder="Filter, Belt, etc."
                          data-testid={`input-additional-part-name-${index}`}
                        />
                      </div>
                      <div className="flex-1 space-y-2">
                        <Label htmlFor={`additionalPrice-${index}`}>Price</Label>
                        <Input
                          id={`additionalPrice-${index}`}
                          type="text"
                          value={part.price}
                          onChange={(e) => updateAdditionalPart(index, "price", e.target.value)}
                          placeholder="500.00"
                          data-testid={`input-additional-price-${index}`}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeAdditionalPart(index)}
                        data-testid={`button-remove-part-${index}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <p className="text-xs text-muted-foreground">
                    Additional parts will use the same mechanic, date, and notes as the main part.
                  </p>
                </div>
              )}
            </div>

            <Button
              type="submit"
              disabled={createMaintenanceMutation.isPending}
              data-testid="button-add-maintenance"
            >
              {createMaintenanceMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Maintenance Record {additionalParts.length > 0 && `(${additionalParts.length + 1} parts)`}
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Maintenance Records Table */}
      <Card>
        <CardHeader>
          <CardTitle>Maintenance History</CardTitle>
          <CardDescription>
            {filteredRecords.length} record{filteredRecords.length !== 1 ? "s" : ""} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingRecords ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Wrench className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No maintenance records found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-semibold">Date</th>
                    <th className="text-left p-3 font-semibold">Vehicle</th>
                    <th className="text-left p-3 font-semibold">Category</th>
                    <th className="text-left p-3 font-semibold">Part Name</th>
                    <th className="text-left p-3 font-semibold">Price</th>
                    <th className="text-left p-3 font-semibold">Mechanic</th>
                    <th className="text-left p-3 font-semibold">Notes</th>
                    <th className="text-right p-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record) => {
                    const vehicle = vehicles.find((v) => v.id === record.vehicleId);
                    const category = categories.find((c) => c.name === record.category);
                    
                    return (
                      <tr key={record.id} className="border-b hover-elevate" data-testid={`row-maintenance-${record.id}`}>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span data-testid={`text-date-${record.id}`}>
                              {format(new Date(record.maintenanceDate), "MMM dd, yyyy")}
                            </span>
                          </div>
                        </td>
                        <td className="p-3" data-testid={`text-vehicle-${record.id}`}>
                          {vehicle?.vehicleId || "Unknown"}
                        </td>
                        <td className="p-3" data-testid={`text-category-${record.id}`}>
                          {category?.displayName || record.category}
                        </td>
                        <td className="p-3 font-medium" data-testid={`text-part-${record.id}`}>
                          {record.partName}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3 text-muted-foreground" />
                            <span data-testid={`text-price-${record.id}`}>{record.price}</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span data-testid={`text-mechanic-${record.id}`}>{record.mechanicName}</span>
                          </div>
                        </td>
                        <td className="p-3 text-muted-foreground text-sm max-w-[200px] truncate" data-testid={`text-notes-${record.id}`}>
                          {record.notes || "-"}
                        </td>
                        <td className="p-3">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(record)}
                              data-testid={`button-edit-${record.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            {isOwner && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDelete(record.id)}
                                data-testid={`button-delete-${record.id}`}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Maintenance Record</DialogTitle>
            <DialogDescription>Update maintenance record details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-partName">Part Name *</Label>
                <Input
                  id="edit-partName"
                  value={partName}
                  onChange={(e) => setPartName(e.target.value)}
                  data-testid="input-edit-part-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-price">Price *</Label>
                <Input
                  id="edit-price"
                  type="text"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  data-testid="input-edit-price"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-mechanicName">Mechanic Name *</Label>
                <Input
                  id="edit-mechanicName"
                  value={mechanicName}
                  onChange={(e) => setMechanicName(e.target.value)}
                  data-testid="input-edit-mechanic-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-maintenanceDate">Maintenance Date *</Label>
                <Input
                  id="edit-maintenanceDate"
                  type="date"
                  value={maintenanceDate}
                  onChange={(e) => setMaintenanceDate(e.target.value)}
                  data-testid="input-edit-maintenance-date"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-category">Category *</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger data-testid="select-edit-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.name} value={cat.name}>
                        {cat.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-vehicle">Vehicle *</Label>
                <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
                  <SelectTrigger data-testid="select-edit-vehicle">
                    <SelectValue placeholder="Select vehicle" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles
                      .filter((v) => !selectedCategory || v.category === selectedCategory)
                      .map((vehicle) => (
                        <SelectItem key={vehicle.id} value={vehicle.id}>
                          {vehicle.vehicleId}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notes (Optional)</Label>
              <Textarea
                id="edit-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                data-testid="input-edit-notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditDialogOpen(false);
                setEditingRecord(null);
                resetForm();
              }}
              data-testid="button-cancel-edit"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdate}
              disabled={updateMaintenanceMutation.isPending}
              data-testid="button-save-edit"
            >
              {updateMaintenanceMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Maintenance Record</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this maintenance record? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteMaintenanceMutation.isPending}
              data-testid="button-confirm-delete"
              className="bg-destructive hover:bg-destructive/90"
            >
              {deleteMaintenanceMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Part-wise Breakdown Dialog */}
      <Dialog open={breakdownDialogOpen} onOpenChange={setBreakdownDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Part-wise Cost Breakdown</DialogTitle>
            <DialogDescription>
              Detailed breakdown of all parts and costs for {selectedVehicleForBreakdown && vehicles.find(v => v.id === selectedVehicleForBreakdown)?.vehicleId}
            </DialogDescription>
          </DialogHeader>

          {isLoadingBreakdown ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : maintenanceBreakdown.length > 0 ? (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Part Name</th>
                      <th className="text-right p-3 text-sm font-medium text-muted-foreground">Price</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Mechanic</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Date</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {maintenanceBreakdown.map((part) => (
                      <tr key={part.id} className="border-b hover-elevate" data-testid={`breakdown-part-${part.id}`}>
                        <td className="p-3 font-medium">{part.partName}</td>
                        <td className="p-3 text-right font-semibold">
                          ₹{part.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="p-3">{part.mechanicName}</td>
                        <td className="p-3 text-muted-foreground">
                          {format(new Date(part.maintenanceDate), 'MMM dd, yyyy')}
                        </td>
                        <td className="p-3 text-muted-foreground text-sm">{part.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 font-semibold">
                      <td className="p-3">Total</td>
                      <td className="p-3 text-right">
                        ₹{maintenanceBreakdown.reduce((sum, part) => sum + part.price, 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td colSpan={3}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              No maintenance records found for this vehicle.
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setBreakdownDialogOpen(false);
                setSelectedVehicleForBreakdown(null);
              }}
              data-testid="button-close-breakdown"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
