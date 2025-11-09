import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Building2, Plus, Edit, Save, X, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Site {
  id: string;
  name: string;
  code: string;
  address: string | null;
  ownerId: string;
}

const DEFAULT_SITE_ID = "df22753d-785b-4883-bc26-b8337e1ebebd";

export function SiteManagement() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({ name: "", code: "", address: "" });

  const { data: sites = [], isLoading } = useQuery<Site[]>({
    queryKey: ["/api/sites"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; code: string; address?: string }) => {
      return apiRequest("POST", "/api/sites", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sites"] });
      toast({ title: "Site Created", description: "Site has been created successfully" });
      setIsAddingNew(false);
      setFormData({ name: "", code: "", address: "" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create site", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Site> }) => {
      return apiRequest("PATCH", `/api/sites/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sites"] });
      toast({ title: "Site Updated", description: "Site has been updated successfully" });
      setEditingSiteId(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update site", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/sites/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sites"] });
      toast({ title: "Site Deleted", description: "Site has been deleted successfully" });
      setDeleteConfirmId(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete site", variant: "destructive" });
    },
  });

  const handleCreate = () => {
    if (!formData.name.trim() || !formData.code.trim()) {
      toast({ title: "Validation Error", description: "Name and code are required", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      name: formData.name,
      code: formData.code.toUpperCase(),
      address: formData.address || undefined,
    });
  };

  const handleUpdate = (site: Site) => {
    if (!formData.name.trim() || !formData.code.trim()) {
      toast({ title: "Validation Error", description: "Name and code are required", variant: "destructive" });
      return;
    }
    updateMutation.mutate({
      id: site.id,
      data: {
        name: formData.name,
        code: formData.code.toUpperCase(),
        address: formData.address || null,
      },
    });
  };

  const startEdit = (site: Site) => {
    setEditingSiteId(site.id);
    setFormData({ name: site.name, code: site.code, address: site.address || "" });
  };

  const cancelEdit = () => {
    setEditingSiteId(null);
    setFormData({ name: "", code: "", address: "" });
  };

  const canEdit = (site: Site) => site.ownerId === user?.id && site.id !== DEFAULT_SITE_ID;
  const canDelete = (site: Site) => site.ownerId === user?.id && site.id !== DEFAULT_SITE_ID;

  if (isLoading) return <div>Loading sites...</div>;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Site Management
            </CardTitle>
            <CardDescription className="mt-2">
              Manage your organization's sites and locations
            </CardDescription>
          </div>
          <Button
            onClick={() => setIsAddingNew(true)}
            data-testid="button-add-site"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Site
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {isAddingNew && (
          <div className="border rounded-md p-4 space-y-3" data-testid="form-add-site">
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <Label htmlFor="new-name">Site Name *</Label>
                <Input
                  id="new-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Main Warehouse"
                  data-testid="input-site-name"
                />
              </div>
              <div>
                <Label htmlFor="new-code">Site Code *</Label>
                <Input
                  id="new-code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="MAIN-WH"
                  data-testid="input-site-code"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="new-address">Address</Label>
              <Input
                id="new-address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="123 Main Street, City"
                data-testid="input-site-address"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleCreate}
                disabled={createMutation.isPending}
                data-testid="button-save-new-site"
              >
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setIsAddingNew(false);
                  setFormData({ name: "", code: "", address: "" });
                }}
                data-testid="button-cancel-new-site"
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            </div>
          </div>
        )}

        {sites.map((site) => (
          <div
            key={site.id}
            className="border rounded-md p-4"
            data-testid={`site-item-${site.id}`}
          >
            {editingSiteId === site.id ? (
              <div className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <Label>Site Name *</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      data-testid="input-edit-name"
                    />
                  </div>
                  <div>
                    <Label>Site Code *</Label>
                    <Input
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      data-testid="input-edit-code"
                    />
                  </div>
                </div>
                <div>
                  <Label>Address</Label>
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    data-testid="input-edit-address"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleUpdate(site)}
                    disabled={updateMutation.isPending}
                    data-testid="button-save-edit"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                  <Button variant="outline" onClick={cancelEdit} data-testid="button-cancel-edit">
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium text-lg">{site.name}</div>
                  <div className="text-sm text-muted-foreground">Code: {site.code}</div>
                  {site.address && <div className="text-sm text-muted-foreground mt-1">{site.address}</div>}
                  {site.id === DEFAULT_SITE_ID && (
                    <div className="text-xs text-muted-foreground mt-2">Default Site (Protected)</div>
                  )}
                </div>
                <div className="flex gap-2">
                  {canEdit(site) && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => startEdit(site)}
                      data-testid={`button-edit-${site.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                  {canDelete(site) && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setDeleteConfirmId(site.id)}
                      data-testid={`button-delete-${site.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </CardContent>

      <Dialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Site</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this site? This action cannot be undone and will affect all associated data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirmId && deleteMutation.mutate(deleteConfirmId)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
