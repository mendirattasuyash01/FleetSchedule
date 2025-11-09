import { Button } from "@/components/ui/button";

export type VehicleCategory = "all" | "loader" | "tipper" | "drill" | "kobelco" | "jcb" | "hyva";

interface CategoryFilterProps {
  selected: VehicleCategory;
  onSelect: (category: VehicleCategory) => void;
  counts?: Record<VehicleCategory, number>;
}

const categories: { value: VehicleCategory; label: string }[] = [
  { value: "all", label: "All Vehicles" },
  { value: "loader", label: "Loader" },
  { value: "tipper", label: "Tipper" },
  { value: "drill", label: "Drill" },
  { value: "kobelco", label: "Kobelco" },
  { value: "jcb", label: "JCB" },
  { value: "hyva", label: "Hyva" },
];

export default function CategoryFilter({ selected, onSelect, counts }: CategoryFilterProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      {categories.map((category) => (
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
