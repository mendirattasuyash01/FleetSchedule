import StatusCard from '../StatusCard';
import { Truck, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';

export default function StatusCardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-6">
      <StatusCard 
        title="Total Vehicles" 
        value={500} 
        icon={Truck} 
        iconColor="text-primary"
        description="Active fleet"
      />
      <StatusCard 
        title="OK Status" 
        value={382} 
        icon={CheckCircle} 
        iconColor="text-service-ok"
        description="All services current"
      />
      <StatusCard 
        title="Due Soon" 
        value={94} 
        icon={AlertTriangle} 
        iconColor="text-service-dueSoon"
        description="Within 50 hours"
      />
      <StatusCard 
        title="Overdue" 
        value={24} 
        icon={XCircle} 
        iconColor="text-service-overdue"
        description="Requires immediate attention"
      />
    </div>
  );
}
