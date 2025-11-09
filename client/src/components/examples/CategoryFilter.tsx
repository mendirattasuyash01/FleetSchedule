import { useState } from 'react';
import CategoryFilter, { VehicleCategory } from '../CategoryFilter';

export default function CategoryFilterExample() {
  const [selected, setSelected] = useState<VehicleCategory>('all');

  const counts = {
    all: 500,
    loader: 85,
    tipper: 120,
    drill: 45,
    kobelco: 95,
    jcb: 80,
    hyva: 75,
  };

  return (
    <div className="p-6">
      <CategoryFilter 
        selected={selected} 
        onSelect={(cat) => {
          console.log('Category selected:', cat);
          setSelected(cat);
        }} 
        counts={counts}
      />
    </div>
  );
}
