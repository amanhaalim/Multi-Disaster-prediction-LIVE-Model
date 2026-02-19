import { X, ExternalLink, MapPin, Clock, Zap, AlertTriangle, Activity } from 'lucide-react';
import type { DisasterEvent } from '../types/disaster';
import { DISASTER_COLORS, SEVERITY_COLORS } from '../utils/colorScales';
import { formatEventTime, formatMagnitude } from '../utils/dataTransformers';

interface InfoPanelProps {
  event: DisasterEvent;
  onClose: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  earthquake: 'Earthquake',
  wildfire: 'Wildfire',
  hurricane: 'Tropical Cyclone',
  flood: 'Flood Risk Zone',
  drought: 'Drought Zone',
  heatwave: 'Heatwave Zone',
  tsunami: 'Tsunami Risk Zone',
  blizzard: 'Blizzard Risk Zone',
};

const SEVERITY_LABELS: Record<string, string> = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  extreme: 'Extreme',
};

export default function InfoPanel({ event, onClose }: InfoPanelProps) {
  const color = DISASTER_COLORS[event.type] ?? '#60A5FA';
  const sevColor = SEVERITY_COLORS[event.severity] ?? '#F59E0B';

  const metadataEntries = Object.entries(event.metadata ?? {}).filter(
    ([, v]) => v !== null && v !== undefined && v !== ''
  );

  return (
    <div className="absolute right-4 top-16 z-30 w-80 bg-gray-950/95 backdrop-blur-md border border-gray-700/60 rounded-xl shadow-2xl overflow-hidden animate-slideIn">
      <div
        className="px-4 py-3 flex items-center justify-between"
        style={{ borderBottom: `1px solid ${color}30`, background: `linear-gradient(135deg, ${color}15, transparent)` }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full animate-pulse"
            style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
          />
          <span className="text-white text-sm font-semibold">{TYPE_LABELS[event.type] ?? event.type}</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-gray-500 hover:text-white hover:bg-gray-700/50 transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      <div className="px-4 py-3 space-y-3">
        <div>
          <h3 className="text-white font-medium text-sm leading-snug">{event.title}</h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <MetricCard
            icon={<Zap size={12} style={{ color }} />}
            label="Magnitude"
            value={formatMagnitude(event.magnitude, event.type)}
            color={color}
          />
          <MetricCard
            icon={<AlertTriangle size={12} style={{ color: sevColor }} />}
            label="Severity"
            value={SEVERITY_LABELS[event.severity]}
            color={sevColor}
          />
        </div>

        <div className="space-y-1.5">
          <InfoRow
            icon={<MapPin size={11} className="text-gray-500" />}
            label="Location"
            value={`${event.latitude.toFixed(3)}°, ${event.longitude.toFixed(3)}°`}
          />
          {event.depth_km !== undefined && event.depth_km !== null && (
            <InfoRow
              icon={<Activity size={11} className="text-gray-500" />}
              label="Depth"
              value={`${event.depth_km.toFixed(1)} km`}
            />
          )}
          <InfoRow
            icon={<Clock size={11} className="text-gray-500" />}
            label="Time"
            value={formatEventTime(event.event_time)}
          />
          <InfoRow
            icon={<Activity size={11} className="text-gray-500" />}
            label="Source"
            value={event.source}
          />
        </div>

        {metadataEntries.length > 0 && (
          <div className="bg-gray-900/60 rounded-lg p-2.5 border border-gray-700/30">
            <p className="text-gray-500 text-[10px] uppercase tracking-wider mb-2 font-medium">Details</p>
            <div className="space-y-1">
              {metadataEntries.slice(0, 6).map(([key, value]) => (
                <div key={key} className="flex justify-between items-center">
                  <span className="text-gray-500 text-[11px] capitalize">{key.replace(/_/g, ' ')}</span>
                  <span className="text-gray-300 text-[11px] font-mono">
                    {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {event.source_url && (
          <a
            href={event.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sky-400 hover:text-sky-300 text-xs transition-colors"
          >
            <ExternalLink size={11} />
            <span>View official source</span>
          </a>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div
      className="rounded-lg p-2.5 border"
      style={{ borderColor: color + '30', background: color + '10' }}
    >
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-gray-500 text-[10px] uppercase tracking-wide">{label}</span>
      </div>
      <span className="text-white font-bold text-sm" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-gray-500 text-[11px]">{label}</span>
      </div>
      <span className="text-gray-300 text-[11px] text-right truncate max-w-[160px]">{value}</span>
    </div>
  );
}
