import type { LayerConfig } from '../types/disaster';
import { SEVERITY_COLORS } from '../utils/colorScales';

interface LegendProps {
  activeLayers: LayerConfig[];
}

export default function Legend({ activeLayers }: LegendProps) {
  const enabled = activeLayers.filter((l) => l.enabled);
  if (enabled.length === 0) return null;

  return (
    <div className="absolute bottom-20 right-4 z-20 bg-gray-950/90 backdrop-blur-md border border-gray-700/50 rounded-xl p-3 min-w-[160px] max-w-[200px]">
      <p className="text-gray-400 text-[10px] uppercase tracking-wider mb-2 font-medium">Legend</p>

      <div className="space-y-1.5 mb-3">
        {enabled.map((layer) => (
          <div key={layer.id} className="flex items-center gap-2">
            <div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: layer.color, boxShadow: `0 0 4px ${layer.color}80` }}
            />
            <span className="text-gray-300 text-[11px]">{layer.label}</span>
          </div>
        ))}
      </div>

      <div className="border-t border-gray-700/50 pt-2">
        <p className="text-gray-500 text-[10px] uppercase tracking-wider mb-1.5 font-medium">Severity</p>
        <div className="space-y-1">
          {(['low', 'moderate', 'high', 'extreme'] as const).map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: SEVERITY_COLORS[s] }}
              />
              <span className="text-gray-400 text-[10px] capitalize">{s}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-700/50 pt-2 mt-2">
        <p className="text-gray-500 text-[10px] uppercase tracking-wider mb-1.5 font-medium">Earthquakes</p>
        <div className="flex items-center gap-1">
          {[
            { size: 'w-1.5 h-1.5', color: '#00FF7F', label: '<3' },
            { size: 'w-2 h-2', color: '#FFD700', label: '4-5' },
            { size: 'w-3 h-3', color: '#FF6B35', label: '6+' },
            { size: 'w-4 h-4', color: '#FF0000', label: '7+' },
          ].map((item) => (
            <div key={item.label} className="flex flex-col items-center gap-0.5">
              <div
                className={`${item.size} rounded-full`}
                style={{ backgroundColor: item.color }}
              />
              <span className="text-gray-500 text-[9px]">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
