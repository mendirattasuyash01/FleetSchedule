import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Cloud, RefreshCw, Link as LinkIcon, Unlink, Download, Upload, Plus, Trash2, Tag, RotateCcw, Edit, Save, X } from "lucide-react";
import type { CloudIntegration, Category, CategoryServiceSchedule } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { SiteManagement } from "@/components/SiteManagement";

export default function Settings() {
  const { toast } = useToast();
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDisplayName, setNewCategoryDisplayName] = useState("");
  const [selectedScheduleCategory, setSelectedScheduleCategory] = useState("");
  const [newServiceType, setNewServiceType] = useState("");
  const [newInterval, setNewInterval] = useState("");
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [editServiceType, setEditServiceType] = useState("");
  const [editInterval, setEditInterval] = useState("");

  const { data: integrations = [], isLoading } = useQuery<CloudIntegration[]>({
    queryKey: ["/api/settings/integrations"],
  });

  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const toggleAutoSyncMutation = useMutation({
    mutationFn: async ({ provider, enabled }: { provider: string; enabled: boolean }) => {
      return apiRequest("PATCH", `/api/settings/integrations/${provider}`, { autoSyncEnabled: enabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings/integrations"] });
      toast({
        title: "Auto-sync Updated",
        description: "Your auto-sync preference has been saved",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update auto-sync setting",
        variant: "destructive",
      });
    },
  });

  const syncMutation = useMutation({
    mutationFn: async (provider: string) => {
      return apiRequest("POST", `/api/settings/integrations/${provider}/sync`);
    },
    onSuccess: (_, provider) => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings/integrations"] });
      toast({
        title: "Sync Complete",
        description: `Successfully synced data with ${provider}`,
      });
    },
    onError: (_, provider) => {
      toast({
        title: "Sync Failed",
        description: `Failed to sync with ${provider}`,
        variant: "destructive",
      });
    },
  });

  const connectMutation = useMutation({
    mutationFn: async (provider: string) => {
      return apiRequest("POST", `/api/settings/integrations/${provider}/connect`);
    },
    onSuccess: (_, provider) => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings/integrations"] });
      toast({
        title: "Connection Initiated",
        description: `Please complete the OAuth flow to connect ${provider}`,
      });
    },
    onError: (_, provider) => {
      toast({
        title: "Connection Failed",
        description: `Failed to initiate connection with ${provider}`,
        variant: "destructive",
      });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async (provider: string) => {
      return apiRequest("POST", `/api/settings/integrations/${provider}/disconnect`);
    },
    onSuccess: (_, provider) => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings/integrations"] });
      toast({
        title: "Disconnected",
        description: `Successfully disconnected from ${provider}`,
      });
    },
    onError: (_, provider) => {
      toast({
        title: "Disconnect Failed",
        description: `Failed to disconnect from ${provider}`,
        variant: "destructive",
      });
    },
  });

  const addCategoryMutation = useMutation({
    mutationFn: async (data: { name: string; displayName: string }) => {
      return apiRequest("POST", "/api/categories", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
      setNewCategoryName("");
      setNewCategoryDisplayName("");
      toast({
        title: "Category Added",
        description: "New vehicle category created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Add Category",
        description: error?.message || "Could not create category",
        variant: "destructive",
      });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/categories/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
      toast({
        title: "Category Deleted",
        description: "Vehicle category removed successfully",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Delete",
        description: "Could not delete category",
        variant: "destructive",
      });
    },
  });

  const handleAddCategory = () => {
    if (!newCategoryName.trim() || !newCategoryDisplayName.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both category name and display name",
        variant: "destructive",
      });
      return;
    }
    addCategoryMutation.mutate({
      name: newCategoryName.toLowerCase().replace(/\s+/g, "-"),
      displayName: newCategoryDisplayName,
    });
  };

  // Fetch schedules for selected category
  const { data: schedules = [], isLoading: schedulesLoading } = useQuery<CategoryServiceSchedule[]>({
    queryKey: ["/api/categories", selectedScheduleCategory, "schedules"],
    enabled: !!selectedScheduleCategory,
  });

  // Add schedule mutation
  const addScheduleMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/categories/${selectedScheduleCategory}/schedules`, {
        serviceType: newServiceType,
        interval: parseInt(newInterval),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", selectedScheduleCategory, "schedules"] });
      setNewServiceType("");
      setNewInterval("");
      toast({
        title: "Schedule Added",
        description: "Service schedule has been added successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to add schedule",
        variant: "destructive",
      });
    },
  });

  // Update schedule mutation
  const updateScheduleMutation = useMutation({
    mutationFn: async ({ id, serviceType, interval }: { id: string; serviceType: string; interval: number }) => {
      return apiRequest("PUT", `/api/categories/${selectedScheduleCategory}/schedules/${id}`, {
        serviceType,
        interval,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", selectedScheduleCategory, "schedules"] });
      setEditingScheduleId(null);
      setEditServiceType("");
      setEditInterval("");
      toast({
        title: "Schedule Updated",
        description: "Service schedule has been updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to update schedule",
        variant: "destructive",
      });
    },
  });

  // Delete schedule mutation
  const deleteScheduleMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/categories/${selectedScheduleCategory}/schedules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", selectedScheduleCategory, "schedules"] });
      toast({
        title: "Schedule Deleted",
        description: "Service schedule has been deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete schedule",
        variant: "destructive",
      });
    },
  });

  // Restore defaults mutation
  const restoreDefaultsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/categories/${selectedScheduleCategory}/schedules/restore-defaults`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", selectedScheduleCategory, "schedules"] });
      toast({
        title: "Defaults Restored",
        description: "Default service schedules have been restored",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to restore defaults",
        variant: "destructive",
      });
    },
  });

  const handleAddSchedule = () => {
    if (!newServiceType.trim() || !newInterval.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both service type and interval",
        variant: "destructive",
      });
      return;
    }
    addScheduleMutation.mutate();
  };

  const startEditing = (schedule: CategoryServiceSchedule) => {
    setEditingScheduleId(schedule.id);
    setEditServiceType(schedule.serviceType);
    setEditInterval(schedule.interval.toString());
  };

  const cancelEditing = () => {
    setEditingScheduleId(null);
    setEditServiceType("");
    setEditInterval("");
  };

  const saveEdit = (id: string) => {
    if (!editServiceType.trim() || !editInterval.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both service type and interval",
        variant: "destructive",
      });
      return;
    }
    updateScheduleMutation.mutate({
      id,
      serviceType: editServiceType,
      interval: parseInt(editInterval),
    });
  };

  const getIntegration = (provider: string) => {
    return integrations.find(i => i.provider === provider);
  };

  const renderIntegrationCard = (
    provider: string,
    displayName: string,
    description: string,
    icon: React.ReactNode
  ) => {
    const integration = getIntegration(provider);
    const isConnected = integration?.status === "connected";
    const isSyncing = syncMutation.isPending && syncMutation.variables === provider;
    const isConnecting = connectMutation.isPending && connectMutation.variables === provider;
    const isDisconnecting = disconnectMutation.isPending && disconnectMutation.variables === provider;

    return (
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              {icon}
              <div>
                <CardTitle className="text-lg">{displayName}</CardTitle>
                <CardDescription className="mt-1">{description}</CardDescription>
              </div>
            </div>
            <Badge variant={isConnected ? "default" : "secondary"} data-testid={`badge-${provider}-status`}>
              {isConnected ? "Connected" : "Disconnected"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {integration?.lastSyncedAt && (
            <div className="text-sm text-muted-foreground">
              Last synced: {new Date(integration.lastSyncedAt).toLocaleString()}
            </div>
          )}
          
          {integration?.lastSyncStatus && integration.status === "error" && (
            <div className="text-sm text-destructive">
              Error: {integration.lastSyncStatus}
            </div>
          )}

          {isConnected && (
            <div className="flex items-center justify-between p-3 bg-muted rounded-md">
              <Label htmlFor={`auto-sync-${provider}`} className="cursor-pointer">
                Enable Auto-sync
              </Label>
              <Switch
                id={`auto-sync-${provider}`}
                checked={integration?.autoSyncEnabled || false}
                onCheckedChange={(enabled) => toggleAutoSyncMutation.mutate({ provider, enabled })}
                disabled={toggleAutoSyncMutation.isPending}
                data-testid={`switch-${provider}-autosync`}
              />
            </div>
          )}

          <div className="flex gap-2">
            {isConnected ? (
              <>
                <Button
                  variant="default"
                  size="default"
                  onClick={() => syncMutation.mutate(provider)}
                  disabled={isSyncing || isDisconnecting}
                  data-testid={`button-${provider}-sync`}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                  {isSyncing ? "Syncing..." : "Sync Now"}
                </Button>
                <Button
                  variant="outline"
                  size="default"
                  onClick={() => disconnectMutation.mutate(provider)}
                  disabled={isDisconnecting || isSyncing}
                  data-testid={`button-${provider}-disconnect`}
                >
                  <Unlink className="h-4 w-4 mr-2" />
                  {isDisconnecting ? "Disconnecting..." : "Disconnect"}
                </Button>
              </>
            ) : (
              <Button
                variant="default"
                size="default"
                onClick={() => connectMutation.mutate(provider)}
                disabled={isConnecting}
                data-testid={`button-${provider}-connect`}
              >
                <LinkIcon className="h-4 w-4 mr-2" />
                {isConnecting ? "Connecting..." : `Connect to ${displayName}`}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-6 py-8">
        <div className="max-w-4xl">
          <div className="text-lg">Loading settings...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold" data-testid="text-settings-title">Settings</h1>
          <p className="text-muted-foreground mt-1.5 sm:mt-2 text-xs sm:text-sm">
            Manage your account and cloud storage integrations
          </p>
        </div>

        <Separator />

        <section>
          <h2 className="text-lg sm:text-xl lg:text-2xl font-semibold mb-3 sm:mb-4">Cloud Integrations</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Connect your cloud storage accounts to automatically sync vehicle data. Your data stays secure and is only accessed when you initiate a sync.
          </p>
          
          <div className="space-y-4">
            {renderIntegrationCard(
              "google-sheets",
              "Google Sheets",
              "Sync your vehicle fleet data to Google Sheets for easy collaboration and reporting",
              <Cloud className="h-8 w-8 text-green-600" />
            )}
            
            {renderIntegrationCard(
              "onedrive",
              "Microsoft OneDrive",
              "Store and sync your fleet data as Excel files in OneDrive",
              <Cloud className="h-8 w-8 text-blue-600" />
            )}
          </div>
        </section>

        <Separator />

        {isOwner && (
          <>
            <section>
              <h2 className="text-lg sm:text-xl lg:text-2xl font-semibold mb-3 sm:mb-4">Site Management</h2>
              <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-6">
                Manage your organization's sites and locations
              </p>
              <SiteManagement />
            </section>

            <Separator />
          </>
        )}

        <section>
          <h2 className="text-lg sm:text-xl lg:text-2xl font-semibold mb-3 sm:mb-4">Data Management</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Quick access to import and export your vehicle data
          </p>
          
          <div className="flex gap-3">
            <Button variant="outline" size="default" asChild>
              <a href="/" data-testid="button-goto-dashboard">
                <Download className="h-4 w-4 mr-2" />
                Export Data
              </a>
            </Button>
            <Button variant="outline" size="default" asChild>
              <a href="/" data-testid="button-goto-import">
                <Upload className="h-4 w-4 mr-2" />
                Import Data
              </a>
            </Button>
          </div>
        </section>

        <Separator />

        <section>
          <h2 className="text-lg sm:text-xl lg:text-2xl font-semibold mb-3 sm:mb-4">Vehicle Categories</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-6">
            Manage the categories available for your fleet vehicles
          </p>

          <Card className="mb-4">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Add New Category</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Create a custom category for your vehicles</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-1">
                  <Label htmlFor="category-name" className="text-sm mb-2 block">
                    Category Name (lowercase, no spaces)
                  </Label>
                  <Input
                    id="category-name"
                    placeholder="e.g., excavator"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    data-testid="input-category-name"
                  />
                </div>
                <div className="flex-1">
                  <Label htmlFor="category-display" className="text-sm mb-2 block">
                    Display Name
                  </Label>
                  <Input
                    id="category-display"
                    placeholder="e.g., Excavator"
                    value={newCategoryDisplayName}
                    onChange={(e) => setNewCategoryDisplayName(e.target.value)}
                    data-testid="input-category-display"
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    onClick={handleAddCategory}
                    disabled={addCategoryMutation.isPending}
                    data-testid="button-add-category"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {addCategoryMutation.isPending ? "Adding..." : "Add"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-2">
            <h3 className="text-sm font-medium mb-3">Current Categories</h3>
            {categoriesLoading ? (
              <div className="text-sm text-muted-foreground">Loading categories...</div>
            ) : categories.length === 0 ? (
              <div className="text-sm text-muted-foreground">No categories yet</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {categories.map((category) => (
                  <Card key={category.id} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium" data-testid={`text-category-${category.name}`}>
                          {category.displayName}
                        </div>
                        <div className="text-xs text-muted-foreground">{category.name}</div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteCategoryMutation.mutate(category.id)}
                      disabled={deleteCategoryMutation.isPending}
                      data-testid={`button-delete-category-${category.name}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        <Separator />

        {/* Service Schedules Section */}
        {isOwner && (
          <section>
            <h2 className="text-2xl font-semibold mb-4">Service Schedules</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Configure service intervals for each vehicle category
            </p>

            <Card className="mb-4">
              <CardHeader>
                <CardTitle className="text-lg">Select Category</CardTitle>
                <CardDescription>Choose a category to manage its service schedules</CardDescription>
              </CardHeader>
              <CardContent>
                <Select value={selectedScheduleCategory} onValueChange={setSelectedScheduleCategory}>
                  <SelectTrigger data-testid="select-schedule-category">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.name}>
                        {cat.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {selectedScheduleCategory && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        Service Schedules - {categories.find(c => c.name === selectedScheduleCategory)?.displayName}
                      </CardTitle>
                      <CardDescription>Add or modify service types and intervals</CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => restoreDefaultsMutation.mutate()}
                      disabled={restoreDefaultsMutation.isPending}
                      data-testid="button-restore-defaults"
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Restore Defaults
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Add New Schedule Form */}
                  <div className="flex gap-3 mb-4 pb-4 border-b">
                    <div className="flex-1">
                      <Label htmlFor="service-type" className="text-sm mb-2 block">
                        Service Type
                      </Label>
                      <Input
                        id="service-type"
                        placeholder="e.g., Oil Service"
                        value={newServiceType}
                        onChange={(e) => setNewServiceType(e.target.value)}
                        data-testid="input-service-type"
                      />
                    </div>
                    <div className="flex-1">
                      <Label htmlFor="interval" className="text-sm mb-2 block">
                        Interval (hours)
                      </Label>
                      <Input
                        id="interval"
                        type="number"
                        placeholder="e.g., 500"
                        value={newInterval}
                        onChange={(e) => setNewInterval(e.target.value)}
                        data-testid="input-interval"
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        onClick={handleAddSchedule}
                        disabled={addScheduleMutation.isPending}
                        data-testid="button-add-schedule"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add
                      </Button>
                    </div>
                  </div>

                  {/* Schedules List */}
                  {schedulesLoading ? (
                    <div className="text-sm text-muted-foreground">Loading schedules...</div>
                  ) : schedules.length === 0 ? (
                    <div className="text-sm text-muted-foreground">No schedules defined for this category</div>
                  ) : (
                    <div className="space-y-2">
                      {schedules.map((schedule) => (
                        <div
                          key={schedule.id}
                          className="flex items-center gap-3 p-3 border rounded-md"
                          data-testid={`schedule-item-${schedule.id}`}
                        >
                          {editingScheduleId === schedule.id ? (
                            <>
                              <Input
                                value={editServiceType}
                                onChange={(e) => setEditServiceType(e.target.value)}
                                placeholder="Service Type"
                                className="flex-1"
                                data-testid="input-edit-service-type"
                              />
                              <Input
                                value={editInterval}
                                onChange={(e) => setEditInterval(e.target.value)}
                                type="number"
                                placeholder="Interval"
                                className="flex-1"
                                data-testid="input-edit-interval"
                              />
                              <Button
                                size="icon"
                                onClick={() => saveEdit(schedule.id)}
                                disabled={updateScheduleMutation.isPending}
                                data-testid="button-save-edit"
                              >
                                <Save className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="outline"
                                onClick={cancelEditing}
                                data-testid="button-cancel-edit"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <div className="flex-1">
                                <div className="font-medium">{schedule.serviceType}</div>
                                <div className="text-xs text-muted-foreground">
                                  Every {schedule.interval} hours
                                </div>
                              </div>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => startEditing(schedule)}
                                data-testid={`button-edit-${schedule.id}`}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => deleteScheduleMutation.mutate(schedule.id)}
                                disabled={deleteScheduleMutation.isPending}
                                data-testid={`button-delete-${schedule.id}`}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
