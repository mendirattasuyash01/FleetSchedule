import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";

interface CreateCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateCategoryDialog({ open, onOpenChange }: CreateCategoryDialogProps) {
  const { toast } = useToast();
  const [categoryName, setCategoryName] = useState("");
  const [displayName, setDisplayName] = useState("");

  const addCategoryMutation = useMutation({
    mutationFn: async (data: { name: string; displayName: string }) => {
      return apiRequest("POST", "/api/categories", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
      setCategoryName("");
      setDisplayName("");
      onOpenChange(false);
      toast({
        title: "Category Created",
        description: "New vehicle category created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Create Category",
        description: error?.message || "Could not create category",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!categoryName.trim() || !displayName.trim()) {
      toast({
        title: "Missing Information",
        description: "Please fill in both category name and display name",
        variant: "destructive",
      });
      return;
    }

    const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    if (!slugRegex.test(categoryName)) {
      toast({
        title: "Invalid Category Name",
        description: "Category name must be lowercase with hyphens only (e.g., my-category)",
        variant: "destructive",
      });
      return;
    }

    addCategoryMutation.mutate({ name: categoryName, displayName });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="dialog-create-category">
        <DialogHeader>
          <DialogTitle>Create New Category</DialogTitle>
          <DialogDescription>
            Add a custom category for organizing your vehicles
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <Label htmlFor="category-name">
                Category Name
              </Label>
              <Input
                id="category-name"
                placeholder="e.g., excavator"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value.toLowerCase())}
                data-testid="input-category-name"
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Lowercase letters, numbers, and hyphens only
              </p>
            </div>
            <div>
              <Label htmlFor="display-name">
                Display Name
              </Label>
              <Input
                id="display-name"
                placeholder="e.g., Excavator"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                data-testid="input-category-display"
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                This is how the category will appear in the app
              </p>
            </div>
          </div>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              data-testid="button-cancel-category"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={addCategoryMutation.isPending}
              data-testid="button-submit-category"
            >
              <Plus className="h-4 w-4 mr-2" />
              {addCategoryMutation.isPending ? "Creating..." : "Create Category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
