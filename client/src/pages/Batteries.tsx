import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, Plus, Trash2, Calendar, Hash, Tag, Truck, Battery as BatteryIcon, FileDown, Download, Upload } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useSite } from "@/contexts/SiteContext";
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
import type { Battery, Vehicle, Category } from "@shared/schema";
import { format } from "date-fns";

export default function Batteries() {
  const { toast } = useToast();
  const { isOwner } = useAuth();
  const { selectedSiteId } = useSite();
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [batteryToDelete, setBatteryToDelete] = useState<string | null>(null);

  // Form state
  const [newBatteryNo, setNewBatteryNo] = useState("");
  const [oldBatteryNo, setOldBatteryNo] = useState("");
  const [fittingDate, setFittingDate] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch batteries
  const { data: batteries = [], isLoading: isLoadingBatteries } = useQuery<Battery[]>({
    queryKey: ["/api/batteries", { siteId: selectedSiteId }],
  });

  // Fetch vehicles
  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: ["/api/vehicles", { siteId: selectedSiteId }],
  });

  // Fetch categories
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories", { siteId: selectedSiteId }],
  });

  // Create battery mutation
  const createBatteryMutation = useMutation({
    mutationFn: async (data: {
      newBatteryNo?: string;
      oldBatteryNo?: string;
      fittingDate: Date;
      purchaseDate?: Date;
      category: string;
      vehicleId: string;
    }) => {
      return apiRequest("POST", "/api/batteries", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/batteries", { siteId: selectedSiteId }] });
      queryClient.invalidateQueries({ queryKey: ["/api/batteries/stats", { siteId: selectedSiteId }] });
      setNewBatteryNo("");
      setOldBatteryNo("");
      setFittingDate("");
      setPurchaseDate("");
      setSelectedCategory("");
      setSelectedVehicle("");
      toast({
        title: "Battery Added",
        description: "Battery has been added successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to add battery",
        variant: "destructive",
      });
    },
  });

  // Delete battery mutation
  const deleteBatteryMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/batteries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/batteries", { siteId: selectedSiteId }] });
      queryClient.invalidateQueries({ queryKey: ["/api/batteries/stats", { siteId: selectedSiteId }] });
      setDeleteDialogOpen(false);
      setBatteryToDelete(null);
      toast({
        title: "Battery Deleted",
        description: "Battery has been deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete battery",
        variant: "destructive",
      });
    },
  });

  // Import mutation
  const importBatteriesMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/batteries/import', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Import failed');
      }
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/batteries", { siteId: selectedSiteId }] });
      queryClient.invalidateQueries({ queryKey: ["/api/batteries/stats", { siteId: selectedSiteId }] });
      toast({
        title: "Import Complete",
        description: `Successfully imported ${data.success} battery(s). ${data.failed > 0 ? `${data.failed} failed.` : ''}`,
      });
      if (data.errors && data.errors.length > 0) {
        console.error("Import errors:", data.errors);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Import Failed",
        description: error?.message || "Failed to import batteries",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newBatteryNo && !oldBatteryNo) {
      toast({
        title: "Validation Error",
        description: "At least one battery number (new or old) is required",
        variant: "destructive",
      });
      return;
    }

    if (!fittingDate || !selectedCategory || !selectedVehicle) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    createBatteryMutation.mutate({
      newBatteryNo: newBatteryNo || undefined,
      oldBatteryNo: oldBatteryNo || undefined,
      fittingDate: new Date(fittingDate),
      purchaseDate: purchaseDate ? new Date(purchaseDate) : undefined,
      category: selectedCategory,
      vehicleId: selectedVehicle,
    });
  };

  const handleDelete = (id: string) => {
    setBatteryToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (batteryToDelete) {
      deleteBatteryMutation.mutate(batteryToDelete);
    }
  };

  const handleDownloadTemplate = (format: string) => {
    const url = `/api/batteries/template?format=${format}`;
    window.location.href = url;
  };

  const handleExport = () => {
    window.location.href = '/api/batteries/export';
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importBatteriesMutation.mutate(file);
      e.target.value = '';
    }
  };

  // Filter batteries based on search query
  const filteredBatteries = batteries.filter((battery) => {
    const vehicle = vehicles.find(v => v.id === battery.vehicleId);
    const searchLower = searchQuery.toLowerCase();
    return (
      battery.newBatteryNo?.toLowerCase().includes(searchLower) ||
      battery.oldBatteryNo?.toLowerCase().includes(searchLower) ||
      battery.category.toLowerCase().includes(searchLower) ||
      vehicle?.vehicleId.toLowerCase().includes(searchLower)
    );
  });

  // Get vehicles for selected category
  const categoryVehicles = selectedCategory
    ? vehicles.filter(v => v.category === selectedCategory)
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="bg-gradient-to-br from-primary/5 via-background to-accent/5 border-b shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold flex items-center gap-2 sm:gap-3" data-testid="text-page-title">
                <div className="bg-primary text-primary-foreground p-1.5 sm:p-2 rounded-lg shadow-md">
                  <BatteryIcon className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
                </div>
                Battery Management
              </h1>
              <p className="text-muted-foreground mt-1.5 sm:mt-2 text-xs sm:text-sm">
                Track and manage battery replacements for your fleet
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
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
                disabled={importBatteriesMutation.isPending}
                data-testid="button-import-csv"
              >
                <Upload className="h-4 w-4 mr-2" />
                {importBatteriesMutation.isPending ? "Importing..." : "Import"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xls,.xlsx"
                onChange={handleFileSelect}
                className="hidden"
                data-testid="input-file-upload"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Add Battery Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
              Add New Battery
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm">Enter battery details and fitting information (at least one battery number required)</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="newBatteryNo">New Battery Number</Label>
                  <Input
                    id="newBatteryNo"
                    placeholder="e.g., BAT-2024-001"
                    value={newBatteryNo}
                    onChange={(e) => setNewBatteryNo(e.target.value)}
                    data-testid="input-new-battery-no"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="oldBatteryNo">Old Battery Number</Label>
                  <Input
                    id="oldBatteryNo"
                    placeholder="e.g., BAT-2023-045"
                    value={oldBatteryNo}
                    onChange={(e) => setOldBatteryNo(e.target.value)}
                    data-testid="input-old-battery-no"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fittingDate">Fitting Date *</Label>
                  <Input
                    id="fittingDate"
                    type="date"
                    value={fittingDate}
                    onChange={(e) => setFittingDate(e.target.value)}
                    data-testid="input-fitting-date"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="purchaseDate">Purchase Date</Label>
                  <Input
                    id="purchaseDate"
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    data-testid="input-purchase-date"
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
                        <SelectItem key={cat.id} value={cat.name}>
                          {cat.displayName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="vehicle">Vehicle *</Label>
                  <Select 
                    value={selectedVehicle} 
                    onValueChange={setSelectedVehicle}
                    disabled={!selectedCategory}
                  >
                    <SelectTrigger data-testid="select-vehicle">
                      <SelectValue placeholder={selectedCategory ? "Select vehicle" : "Select category first"} />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryVehicles.map((vehicle) => (
                        <SelectItem key={vehicle.id} value={vehicle.id}>
                          {vehicle.vehicleId}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                type="submit"
                disabled={createBatteryMutation.isPending}
                data-testid="button-add-battery"
                className="w-full md:w-auto"
              >
                {createBatteryMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Battery
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Search and List */}
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row gap-3 sm:gap-4 items-start md:items-center justify-between">
              <div>
                <CardTitle className="text-base sm:text-lg">Battery Records</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  {filteredBatteries.length} of {batteries.length} batteries
                </CardDescription>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                <Input
                  placeholder="Search batteries..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingBatteries ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredBatteries.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchQuery ? "No batteries match your search" : "No batteries added yet"}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBatteries.map((battery) => {
                  const vehicle = vehicles.find(v => v.id === battery.vehicleId);
                  const category = categories.find(c => c.name === battery.category);
                  
                  return (
                    <div
                      key={battery.id}
                      className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-lg hover-elevate"
                      data-testid={`battery-item-${battery.id}`}
                    >
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {battery.newBatteryNo && (
                            <div className="flex items-center gap-1 text-sm">
                              <Hash className="h-4 w-4 text-primary" />
                              <span className="font-mono font-semibold">{battery.newBatteryNo}</span>
                            </div>
                          )}
                          {battery.newBatteryNo && battery.oldBatteryNo && (
                            <span className="text-muted-foreground">→</span>
                          )}
                          {battery.oldBatteryNo && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Hash className="h-4 w-4" />
                              <span className="font-mono">{battery.oldBatteryNo}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-4 flex-wrap text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Tag className="h-4 w-4" />
                            <span>{category?.displayName || battery.category}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Truck className="h-4 w-4" />
                            <span>{vehicle?.vehicleId || "Unknown Vehicle"}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            <span>Fitted: {format(new Date(battery.fittingDate), "dd MMM yyyy")}</span>
                          </div>
                          {battery.purchaseDate && (
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>Purchased: {format(new Date(battery.purchaseDate), "dd MMM yyyy")}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      {isOwner && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(battery.id)}
                          data-testid={`button-delete-${battery.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Battery</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this battery record? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover-elevate"
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
