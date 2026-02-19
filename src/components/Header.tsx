import { Activity, RefreshCw, Globe, AlertTriangle } from 'lucide-react';

interface HeaderProps {
  lastUpdated: Date | null;
  loading: boolean;
  onRefresh: () => void;
  activeAlerts: number;
}

export default function Header({ lastUpdated, loading, onRefresh, activeAlerts }: HeaderProps) {
  const timeStr = lastUpdated
    ? lastUpdated.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '--:--:--';

  return (
    <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-5 py-3 bg-gradient-to-b from-gray-950/95 via-gray-950/80 to-transparent pointer-events-none">
      <div className="flex items-center gap-3 pointer-events-auto">
        <div className="flex items-center gap-2">
          <Globe className="text-sky-400" size={22} />
          <div>
            <h1 className="text-white font-bold text-base leading-none tracking-wide">DisasterWatch</h1>
            <p className="text-gray-400 text-[10px] leading-none mt-0.5 tracking-wider uppercase">Global Disaster Intelligence</p>
          </div>
        </div>
        {activeAlerts > 0 && (
          <div className="flex items-center gap-1.5 bg-red-500/20 border border-red-500/40 rounded-full px-3 py-1">
            <AlertTriangle size={12} className="text-red-400 animate-pulse" />
            <span className="text-red-300 text-xs font-semibold">{activeAlerts} Active Alerts</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-4 pointer-events-auto">
        <div className="flex items-center gap-2 text-gray-400 text-xs">
          <Activity size={12} className={loading ? 'text-sky-400 animate-pulse' : 'text-green-400'} />
          <span className={loading ? 'text-sky-300' : 'text-gray-400'}>
            {loading ? 'Syncing data...' : `Updated ${timeStr}`}
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/30 rounded-full px-3 py-1">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          <span className="text-green-300 text-xs">LIVE</span>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="p-1.5 rounded-lg bg-gray-800/60 border border-gray-700/50 text-gray-400 hover:text-white hover:bg-gray-700/60 transition-all disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>
    </header>
  );
}
