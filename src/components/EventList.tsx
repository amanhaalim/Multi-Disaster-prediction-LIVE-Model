import { useState } from 'react';
import { List, Search, ChevronDown } from 'lucide-react';
import type { DisasterEvent, DisasterType } from '../types/disaster';
import { DISASTER_COLORS, SEVERITY_COLORS } from '../utils/colorScales';
import { formatEventTime, formatMagnitude } from '../utils/dataTransformers';

interface EventListProps {
  earthquakes: DisasterEvent[];
  wildfires: DisasterEvent[];
  gdacsAlerts: DisasterEvent[];
  onEventSelect: (event: DisasterEvent) => void;
  selectedEventId: string | null;
}

const TYPE_LABELS: Record<string, string> = {
  earthquake: 'EQ',
  wildfire: 'FIRE',
  hurricane: 'STORM',
  flood: 'FLOOD',
  drought: 'DROUGHT',
  heatwave: 'HEAT',
  tsunami: 'TSUNAMI',
  blizzard: 'BLIZZARD',
};

export default function EventList({
  earthquakes,
  wildfires,
  gdacsAlerts,
  onEventSelect,
  selectedEventId,
}: EventListProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<DisasterType | 'all'>('all');

  const all = [...earthquakes, ...wildfires, ...gdacsAlerts]
    .sort((a, b) => new Date(b.event_time).getTime() - new Date(a.event_time).getTime())
    .slice(0, 100);

  const filtered = all.filter((e) => {
    if (filterType !== 'all' && e.type !== filterType) return false;
    if (search && !e.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const types: Array<{ value: DisasterType | 'all'; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'earthquake', label: 'Earthquakes' },
    { value: 'wildfire', label: 'Wildfires' },
    { value: 'hurricane', label: 'Storms' },
    { value: 'flood', label: 'Floods' },
  ];

  return (
    <div className="absolute right-4 bottom-20 z-20 w-80">
      <button
        onClick={() => setIsOpen((p) => !p)}
        className="flex items-center gap-2 w-full bg-gray-950/90 backdrop-blur-md border border-gray-700/60 rounded-xl px-4 py-2.5 text-white hover:bg-gray-900/90 transition-colors"
      >
        <List size={14} className="text-sky-400" />
        <span className="text-sm font-medium flex-1 text-left">Recent Events</span>
        <span className="text-xs text-gray-500 bg-gray-800/60 rounded-full px-2 py-0.5">{filtered.length}</span>
        <ChevronDown size={14} className={`text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="mt-1 bg-gray-950/95 backdrop-blur-md border border-gray-700/60 rounded-xl overflow-hidden shadow-2xl">
          <div className="px-3 py-2 border-b border-gray-800/60 space-y-2">
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search events..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-gray-900/60 border border-gray-700/40 rounded-lg pl-7 pr-3 py-1.5 text-white text-xs placeholder-gray-600 focus:outline-none focus:border-sky-500/50"
              />
            </div>
            <div className="flex gap-1 overflow-x-auto scrollbar-none">
              {types.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setFilterType(t.value)}
                  className={`flex-shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-medium transition-colors ${
                    filterType === t.value
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                      : 'text-gray-500 hover:text-gray-300 border border-transparent'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-4 text-center text-gray-600 text-xs">No events found</div>
            ) : (
              filtered.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  isSelected={event.id === selectedEventId}
                  onClick={() => onEventSelect(event)}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function EventRow({
  event,
  isSelected,
  onClick,
}: {
  event: DisasterEvent;
  isSelected: boolean;
  onClick: () => void;
}) {
  const color = DISASTER_COLORS[event.type] ?? '#60A5FA';
  const sevColor = SEVERITY_COLORS[event.severity] ?? '#F59E0B';

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2 flex items-center gap-2.5 hover:bg-gray-800/40 transition-colors border-b border-gray-800/30 last:border-0 ${
        isSelected ? 'bg-gray-800/60' : ''
      }`}
    >
      <div
        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
        style={{ backgroundColor: color, boxShadow: `0 0 4px ${color}` }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-white text-[11px] font-medium truncate">{event.title}</p>
        <p className="text-gray-500 text-[10px] mt-0.5">{formatEventTime(event.event_time)}</p>
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        <span
          className="text-[9px] font-bold px-1.5 py-0.5 rounded"
          style={{ backgroundColor: color + '20', color }}
        >
          {TYPE_LABELS[event.type] ?? event.type.toUpperCase()}
        </span>
        <span
          className="text-[9px] font-mono"
          style={{ color: sevColor }}
        >
          {formatMagnitude(event.magnitude, event.type)}
        </span>
      </div>
    </button>
  );
}
