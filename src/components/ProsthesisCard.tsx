import React from 'react';
import { cn } from '@/lib/utils';
import { Battery, Thermometer, Wrench, CheckCircle, AlertCircle } from 'lucide-react';
import { ProsthesisStatus } from '@/types/bmon';

interface ProsthesisCardProps {
  status: ProsthesisStatus;
}

export const ProsthesisCard: React.FC<ProsthesisCardProps> = ({ status }) => {
  const getBatteryColor = (level: number) => {
    if (level > 50) return 'text-success';
    if (level > 20) return 'text-warning';
    return 'text-destructive';
  };

  const getStatusConfig = (s: ProsthesisStatus['status']) => {
    switch (s) {
      case 'optimal':
        return { icon: CheckCircle, color: 'text-success', bg: 'bg-success/10', label: 'Óptimo' };
      case 'warning':
        return { icon: AlertCircle, color: 'text-warning', bg: 'bg-warning/10', label: 'Atención' };
      case 'needs-attention':
        return { icon: AlertCircle, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Requiere atención' };
    }
  };

  const statusConfig = getStatusConfig(status.status);
  const StatusIcon = statusConfig.icon;

  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-lg">Estado de Prótesis</h3>
        <div className={cn(
          "flex items-center gap-2 px-3 py-1 rounded-full",
          statusConfig.bg
        )}>
          <StatusIcon className={cn("w-4 h-4", statusConfig.color)} />
          <span className={cn("text-sm font-medium", statusConfig.color)}>
            {statusConfig.label}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Battery */}
        <div className="flex flex-col items-center p-3 rounded-xl bg-muted/50">
          <Battery className={cn("w-6 h-6 mb-2", getBatteryColor(status.battery))} />
          <span className="text-2xl font-bold font-display">{status.battery}%</span>
          <span className="text-xs text-muted-foreground">Batería</span>
        </div>

        {/* Temperature */}
        <div className="flex flex-col items-center p-3 rounded-xl bg-muted/50">
          <Thermometer className={cn(
            "w-6 h-6 mb-2",
            status.temperature < 38 ? "text-success" : "text-warning"
          )} />
          <span className="text-2xl font-bold font-display">{status.temperature}°</span>
          <span className="text-xs text-muted-foreground">Temp.</span>
        </div>

        {/* Maintenance */}
        <div className="flex flex-col items-center p-3 rounded-xl bg-muted/50">
          <Wrench className="w-6 h-6 mb-2 text-muted-foreground" />
          <span className="text-lg font-bold font-display">
            {Math.ceil((status.nextMaintenance.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))}d
          </span>
          <span className="text-xs text-muted-foreground">Próx. mant.</span>
        </div>
      </div>
    </div>
  );
};
