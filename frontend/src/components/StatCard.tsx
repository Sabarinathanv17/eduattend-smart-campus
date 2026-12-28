import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color: string;
  trend?: string;
}

export default function StatCard({ title, value, subtitle, icon: Icon, color, trend }: StatCardProps) {
  const colorMap: Record<string, string> = {
    blue: 'from-blue-500 to-blue-600 shadow-blue-500/20',
    green: 'from-emerald-500 to-emerald-600 shadow-emerald-500/20',
    purple: 'from-purple-500 to-purple-600 shadow-purple-500/20',
    orange: 'from-orange-500 to-orange-600 shadow-orange-500/20',
    red: 'from-red-500 to-red-600 shadow-red-500/20',
    cyan: 'from-cyan-500 to-cyan-600 shadow-cyan-500/20',
    pink: 'from-pink-500 to-pink-600 shadow-pink-500/20',
    yellow: 'from-yellow-500 to-yellow-600 shadow-yellow-500/20',
  };

  return (
    <div className="glass-card rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300 border border-white/10">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-medium text-slate-200 uppercase tracking-wider">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {subtitle && <p className="text-xs text-slate-200/80 mt-1">{subtitle}</p>}
          {trend && <p className="text-xs text-emerald-300 font-medium mt-1">{trend}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorMap[color] || colorMap.blue} flex items-center justify-center shadow-lg`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}
