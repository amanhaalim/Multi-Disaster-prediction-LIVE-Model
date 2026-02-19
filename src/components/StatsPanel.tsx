import { Waves, Flame, Wind, Droplets, ShieldAlert, Calendar } from 'lucide-react';
import type { GlobalStats } from '../types/disaster';

interface StatsPanelProps {
  stats: GlobalStats | null;
  loading: boolean;
}

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color: string;
  loading: boolean;
}

function StatCard({ icon: Icon, label, value, color, loading }: StatCardProps) {
  return (
    <div
      className="flex items-center gap-3 bg-gray-900/70 backdrop-blur-sm rounded-xl px-3 py-2.5 border border-gray-700/40 min-w-[120px]"
      style={{ borderColor: color + '25' }}
    >
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: color + '20' }}
      >
        <Icon size={14} style={{ color }} />
      </div>
      <div>
        {loading ? (
          <div className="w-8 h-4 bg-gray-700/60 rounded animate-pulse mb-0.5" />
        ) : (
          <div className="text-white font-bold text-base leading-none" style={{ color }}>
            {value}
          </div>
        )}
        <div className="text-gray-500 text-[10px] leading-none mt-0.5 whitespace-nowrap">{label}</div>
      </div>
    </div>
  );
}

export default function StatsPanel({ stats, loading }: StatsPanelProps) {
  const cards = [
    {
      icon: Waves,
      label: 'Quakes 24h',
      value: stats?.earthquakes24h ?? 0,
      color: '#FF6B35',
    },
    {
      icon: Flame,
      label: 'Wildfires',
      value: stats?.activeWildfires ?? 0,
      color: '#FF4500',
    },
    {
      icon: Wind,
      label: 'Active Storms',
      value: stats?.activeStorms ?? 0,
      color: '#A78BFA',
    },
    {
      icon: Droplets,
      label: 'Flood Zones',
      value: stats?.floodedRegions ?? 0,
      color: '#3B82F6',
    },
    {
      icon: ShieldAlert,
      label: 'High Risk Zones',
      value: stats?.highRiskZones ?? 0,
      color: '#EF4444',
    },
    {
      icon: Calendar,
      label: 'Events 7d',
      value: stats?.totalEvents7d ?? 0,
      color: '#22C55E',
    },
  ];

  return (
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-2 flex-wrap justify-center max-w-[calc(100vw-2rem)]">
      {cards.map((card) => (
        <StatCard key={card.label} {...card} loading={loading} />
      ))}
    </div>
  );
}
