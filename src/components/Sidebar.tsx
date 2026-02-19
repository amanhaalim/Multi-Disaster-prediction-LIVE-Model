import { useState } from 'react';
import {
  Waves,
  Flame,
  Wind,
  Droplets,
  Sun,
  Thermometer,
  Snowflake,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
  Info,
} from 'lucide-react';
import type { LayerConfig } from '../types/disaster';

const ICON_MAP: Record<string, React.ElementType> = {
  Waves,
  Flame,
  Wind,
  Droplets,
  Sun,
  Thermometer,
  Snowflake,
};

interface SidebarProps {
  layers: LayerConfig[];
  onLayerToggle: (id: string) => void;
  onThresholdChange: (id: string, value: number) => void;
  isOpen: boolean;
}

interface LayerRowProps {
  layer: LayerConfig;
  onToggle: () => void;
  onThresholdChange: (value: number) => void;
}

function LayerRow({ layer, onToggle, onThresholdChange }: LayerRowProps) {
  const [expanded, setExpanded] = useState(false);
  const Icon = ICON_MAP[layer.icon] || Waves;

  const thresholdLabel =
    layer.id === 'earthquake'
      ? `Min M${layer.threshold}`
      : `Min Risk ${layer.threshold}%`;

  return (
    <div
      className={`rounded-lg border transition-all duration-200 ${
        layer.enabled
          ? 'border-gray-600/60 bg-gray-800/50'
          : 'border-gray-700/30 bg-gray-900/30'
      }`}
    >
      {/* HEADER ROW */}
      <div className="flex items-center justify-between px-3 py-2.5">
        
        {/* LEFT SIDE */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{
              backgroundColor: layer.enabled
                ? layer.color + '30'
                : '#1f293780',
            }}
          >
            <Icon
              size={14}
              style={{
                color: layer.enabled ? layer.color : '#4B5563',
              }}
            />
          </div>

          <button
            onClick={onToggle}
            className="text-left truncate"
          >
            <span
              className={`text-sm font-medium transition-colors ${
                layer.enabled ? 'text-white' : 'text-gray-500'
              }`}
            >
              {layer.label}
            </span>
          </button>
        </div>

        {/* RIGHT SIDE */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setExpanded((p) => !p)}
            className="p-1 rounded text-gray-500 hover:text-gray-300 transition-colors"
          >
            {expanded ? (
              <ChevronDown size={12} />
            ) : (
              <ChevronRight size={12} />
            )}
          </button>

          <button
            onClick={onToggle}
            className={`relative w-10 h-5 rounded-full transition-colors ${
              layer.enabled ? 'bg-sky-500' : 'bg-gray-700'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
                layer.enabled ? 'translate-x-5' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* EXPANDED SECTION */}
      {expanded && (
        <div className="px-3 pb-3 space-y-2 border-t border-gray-700/30 pt-2">
          <p className="text-gray-500 text-[11px] leading-relaxed">
            {layer.description}
          </p>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-gray-400 text-[11px] flex items-center gap-1">
                <SlidersHorizontal size={10} /> Threshold
              </span>
              <span className="text-sky-300 text-[11px] font-mono">
                {thresholdLabel}
              </span>
            </div>

            <input
              type="range"
              min={layer.id === 'earthquake' ? 1 : 0}
              max={layer.id === 'earthquake' ? 9 : 100}
              step={layer.id === 'earthquake' ? 0.5 : 5}
              value={layer.threshold}
              onChange={(e) =>
                onThresholdChange(Number(e.target.value))
              }
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, ${layer.color} 0%, ${
                  layer.color
                } ${
                  ((layer.threshold -
                    (layer.id === 'earthquake' ? 1 : 0)) /
                    (layer.id === 'earthquake' ? 8 : 100)) *
                  100
                }%, #374151 ${
                  ((layer.threshold -
                    (layer.id === 'earthquake' ? 1 : 0)) /
                    (layer.id === 'earthquake' ? 8 : 100)) *
                  100
                }%, #374151 100%)`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({
  layers,
  onLayerToggle,
  onThresholdChange,
  isOpen,
}: SidebarProps) {
  const enabledCount = layers.filter((l) => l.enabled).length;

  return (
    <aside
      className={`absolute left-0 top-0 bottom-0 z-20 flex flex-col w-64 bg-gray-950/90 backdrop-blur-md border-r border-gray-800/60 transition-transform duration-300 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* HEADER */}
      <div className="flex items-center justify-between px-4 pt-16 pb-3 border-b border-gray-800/60">
        <div>
          <h2 className="text-white text-sm font-semibold">
            Disaster Layers
          </h2>
          <p className="text-gray-500 text-xs mt-0.5">
            {enabledCount} of {layers.length} active
          </p>
        </div>

        <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center">
          <SlidersHorizontal
            size={14}
            className="text-sky-400"
          />
        </div>
      </div>

      {/* LAYERS */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 scrollbar-thin">
        {layers.map((layer) => (
          <LayerRow
            key={layer.id}
            layer={layer}
            onToggle={() => onLayerToggle(layer.id)}
            onThresholdChange={(v) =>
              onThresholdChange(layer.id, v)
            }
          />
        ))}
      </div>

      {/* FOOTER */}
      <div className="px-3 pb-4 pt-3 border-t border-gray-800/60 space-y-2">
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-sky-500/5 border border-sky-500/20">
          <Info
            size={12}
            className="text-sky-400 mt-0.5 flex-shrink-0"
          />
          <div>
            <p className="text-sky-300 text-[10px] font-medium">
              Data Sources
            </p>
            <p className="text-gray-500 text-[10px] leading-relaxed mt-0.5">
              USGS · NASA FIRMS · NOAA NHC · GDACS · Open-Meteo · Supabase ML Engine
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
