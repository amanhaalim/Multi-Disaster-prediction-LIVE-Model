import { Globe } from 'lucide-react';

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-gray-950 flex flex-col items-center justify-center z-50">
      <div className="flex flex-col items-center gap-6">
        <div className="relative">
          <div className="w-20 h-20 rounded-full border-2 border-sky-500/30 animate-ping absolute inset-0" />
          <div className="w-20 h-20 rounded-full border border-sky-500/20 animate-spin" style={{ animationDuration: '3s' }} />
          <div className="w-20 h-20 rounded-full flex items-center justify-center">
            <Globe size={36} className="text-sky-400" />
          </div>
        </div>

        <div className="text-center space-y-1">
          <h2 className="text-white font-bold text-xl tracking-wide">DisasterWatch</h2>
          <p className="text-gray-400 text-sm">Initializing global monitoring systems...</p>
        </div>

        <div className="flex flex-col gap-1.5 text-xs text-gray-600 text-center">
          {[
            'Connecting to USGS Seismic Network...',
            'Loading NASA FIRMS Wildfire Data...',
            'Syncing NOAA Storm Tracks...',
            'Computing ML Risk Predictions...',
          ].map((msg, i) => (
            <div
              key={i}
              className="flex items-center gap-2 animate-pulse"
              style={{ animationDelay: `${i * 300}ms` }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500/50 flex-shrink-0" />
              <span>{msg}</span>
            </div>
          ))}
        </div>

        <div className="w-48 h-0.5 bg-gray-800 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 rounded-full animate-loadbar" />
        </div>
      </div>
    </div>
  );
}
