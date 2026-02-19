import { useState } from 'react';
import { Brain, ChevronDown, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { RiskPrediction } from '../types/disaster';
import { riskScoreToColor } from '../utils/colorScales';

interface MLPanelProps {
  predictions: RiskPrediction[];
  onPredictionClick: (pred: RiskPrediction) => void;
}

const TYPE_ORDER = ['earthquake', 'wildfire', 'hurricane', 'flood', 'drought', 'heatwave', 'tsunami', 'blizzard'];

function groupByType(predictions: RiskPrediction[]): Record<string, RiskPrediction[]> {
  return predictions.reduce((acc, p) => {
    if (!acc[p.disaster_type]) acc[p.disaster_type] = [];
    acc[p.disaster_type].push(p);
    return acc;
  }, {} as Record<string, RiskPrediction[]>);
}

function RiskBar({ score }: { score: number }) {
  const color = riskScoreToColor(score);
  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${score}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-[10px] font-mono font-bold w-8 text-right" style={{ color }}>
        {score.toFixed(0)}
      </span>
    </div>
  );
}

function TrendIcon({ score }: { score: number }) {
  if (score >= 70) return <TrendingUp size={10} className="text-red-400" />;
  if (score >= 40) return <Minus size={10} className="text-yellow-400" />;
  return <TrendingDown size={10} className="text-green-400" />;
}

export default function MLPanel({ predictions, onPredictionClick }: MLPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const grouped = groupByType(predictions);

  const topPredictions = predictions
    .sort((a, b) => b.risk_score - a.risk_score)
    .slice(0, 12);

  const avgByType = TYPE_ORDER.map((type) => {
    const group = grouped[type] ?? [];
    if (group.length === 0) return null;
    const avg = group.reduce((s, p) => s + p.risk_score, 0) / group.length;
    const max = Math.max(...group.map((p) => p.risk_score));
    return { type, avg, max, count: group.length };
  }).filter(Boolean);

  return (
    <div className="absolute left-4 bottom-20 z-20" style={{ left: '272px' }}>
      <button
        onClick={() => setIsOpen((p) => !p)}
        className="flex items-center gap-2 bg-gray-950/90 backdrop-blur-md border border-gray-700/60 rounded-xl px-4 py-2.5 text-white hover:bg-gray-900/90 transition-colors"
      >
        <Brain size={14} className="text-emerald-400" />
        <span className="text-sm font-medium">Risk Predictions</span>
        <span className="text-xs text-gray-500 bg-gray-800/60 rounded-full px-2 py-0.5">{predictions.length}</span>
        <ChevronDown size={14} className={`text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="mt-1 w-80 bg-gray-950/95 backdrop-blur-md border border-gray-700/60 rounded-xl overflow-hidden shadow-2xl">
          <div className="px-4 py-3 border-b border-gray-800/60">
            <div className="flex items-center gap-2 mb-1">
              <Brain size={12} className="text-emerald-400" />
              <span className="text-white text-xs font-semibold">ML Risk Engine v1.0</span>
            </div>
            <p className="text-gray-500 text-[10px]">
              Rule-based predictions using multi-factor risk scoring across 8 disaster categories.
            </p>
          </div>

          <div className="px-3 py-2 border-b border-gray-800/60">
            <p className="text-gray-500 text-[10px] uppercase tracking-wider mb-2 font-medium">Average Risk by Type</p>
            <div className="space-y-1.5">
              {avgByType.map((item) => item && (
                <div key={item.type} className="flex items-center gap-2">
                  <div className="flex items-center gap-1 w-20 flex-shrink-0">
                    <TrendIcon score={item.max} />
                    <span className="text-gray-400 text-[10px] capitalize truncate">{item.type}</span>
                  </div>
                  <RiskBar score={item.avg} />
                </div>
              ))}
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto">
            <div className="px-3 py-2">
              <p className="text-gray-500 text-[10px] uppercase tracking-wider mb-2 font-medium">Highest Risk Zones</p>
              <div className="space-y-1">
                {topPredictions.map((pred) => (
                  <button
                    key={pred.id}
                    onClick={() => onPredictionClick(pred)}
                    className="w-full flex items-center gap-2 hover:bg-gray-800/40 rounded-lg px-2 py-1.5 transition-colors"
                  >
                    <div
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: riskScoreToColor(pred.risk_score) }}
                    />
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-gray-300 text-[11px] font-medium capitalize">{pred.disaster_type}</p>
                      <p className="text-gray-600 text-[10px] font-mono">
                        {pred.latitude.toFixed(1)}°, {pred.longitude.toFixed(1)}°
                        {pred.grid_cell ? ` · ${pred.grid_cell}` : ''}
                      </p>
                    </div>
                    <span
                      className="text-[10px] font-bold font-mono"
                      style={{ color: riskScoreToColor(pred.risk_score) }}
                    >
                      {pred.risk_score.toFixed(0)}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
