import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import type { Category } from "@shared/schema";

export type VehicleCategory = string;

interface CategoryFilterProps {
  selected: VehicleCategory;
  onSelect: (category: VehicleCategory) => void;
  counts?: Record<VehicleCategory, number>;
}

export default function CategoryFilter({ selected, onSelect, counts }: CategoryFilterProps) {
  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  if (isLoading) {
    return <div className="text-sm text-muted-foreground">Loading categories...</div>;
  }

  const allCategories = [
    { value: "all", label: "All Vehicles" },
    ...categories.map(cat => ({ value: cat.name, label: cat.displayName }))
  ];

  return (
    <div className="flex gap-2 flex-wrap">
      {allCategories.map((category) => (
        <Button
          key={category.value}
          variant={selected === category.value ? "default" : "outline"}
          size="sm"
          onClick={() => onSelect(category.value)}
          data-testid={`button-filter-${category.value}`}
          className="toggle-elevate toggle-elevated"
        >
          {category.label}
          {counts && counts[category.value] > 0 && (
            <span className="ml-1.5 text-xs opacity-70">({counts[category.value]})</span>
          )}
        </Button>
      ))}
    </div>
  );
}
