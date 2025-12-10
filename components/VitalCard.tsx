import React from 'react';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';

interface VitalCardProps {
  label: string;
  value: string | number;
  unit: string;
  status: 'normal' | 'warning' | 'critical';
  trend?: 'up' | 'down' | 'stable';
  icon: React.ReactNode;
}

const VitalCard: React.FC<VitalCardProps> = ({ label, value, unit, status, trend, icon }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'critical': return 'bg-alert-critical/20 border-alert-critical text-alert-high';
      case 'warning': return 'bg-alert-medium/20 border-alert-medium text-alert-medium';
      default: return 'bg-medical-panel border-gray-700 text-medical-500';
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'up': return <ArrowUp size={16} className="text-red-400" />;
      case 'down': return <ArrowDown size={16} className="text-blue-400" />;
      default: return <Minus size={16} className="text-gray-500" />;
    }
  };

  return (
    <div className={`p-4 rounded-xl border ${getStatusColor()} transition-all duration-300`}>
      <div className="flex justify-between items-start mb-2">
        <span className="text-gray-400 text-xs font-semibold uppercase tracking-wider">{label}</span>
        <div className="opacity-80">{icon}</div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-mono font-bold text-white">{value}</span>
        <span className="text-sm text-gray-400">{unit}</span>
      </div>
      {trend && (
        <div className="mt-2 flex items-center gap-1 text-xs text-gray-400">
          {getTrendIcon()}
          <span>Trend</span>
        </div>
      )}
    </div>
  );
};

export default VitalCard;