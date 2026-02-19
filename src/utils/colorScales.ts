import type { SeverityLevel, DisasterType } from '../types/disaster';

export const DISASTER_COLORS: Record<DisasterType, string> = {
  earthquake: '#FF6B35',
  wildfire: '#FF4500',
  hurricane: '#8B5CF6',
  flood: '#3B82F6',
  drought: '#D97706',
  heatwave: '#EF4444',
  tsunami: '#06B6D4',
  blizzard: '#BAE6FD',
};

export const SEVERITY_COLORS: Record<SeverityLevel, string> = {
  low: '#22C55E',
  moderate: '#F59E0B',
  high: '#EF4444',
  extreme: '#7C3AED',
};

export const SEVERITY_GLOW: Record<SeverityLevel, string> = {
  low: 'rgba(34,197,94,0.3)',
  moderate: 'rgba(245,158,11,0.4)',
  high: 'rgba(239,68,68,0.5)',
  extreme: 'rgba(124,58,237,0.6)',
};

export function riskScoreToColor(score: number): string {
  if (score >= 80) return '#FF0000';
  if (score >= 60) return '#FF6600';
  if (score >= 40) return '#FFAA00';
  if (score >= 20) return '#FFE500';
  return '#00FF88';
}

export function riskScoreToRgba(score: number, alpha = 0.7): string {
  if (score >= 80) return `rgba(255,0,0,${alpha})`;
  if (score >= 60) return `rgba(255,102,0,${alpha})`;
  if (score >= 40) return `rgba(255,170,0,${alpha})`;
  if (score >= 20) return `rgba(255,229,0,${alpha})`;
  return `rgba(0,255,136,${alpha})`;
}

export function magnitudeToColor(mag: number): string {
  if (mag >= 7.0) return '#FF0000';
  if (mag >= 6.0) return '#FF4500';
  if (mag >= 5.0) return '#FF8C00';
  if (mag >= 4.0) return '#FFD700';
  if (mag >= 3.0) return '#ADFF2F';
  return '#00FF7F';
}

export function magnitudeToSize(mag: number): number {
  if (mag >= 7.0) return 2.0;
  if (mag >= 6.0) return 1.4;
  if (mag >= 5.0) return 0.9;
  if (mag >= 4.0) return 0.6;
  return 0.35;
}

export function categoryToColor(category: number): string {
  if (category >= 5) return '#FF0000';
  if (category >= 4) return '#FF4500';
  if (category >= 3) return '#FF8C00';
  if (category >= 2) return '#FFD700';
  if (category >= 1) return '#9AFF9A';
  return '#87CEEB';
}

export const HEATMAP_GRADIENT = {
  '0.0': 'rgba(0,0,255,0)',
  '0.2': 'rgba(0,128,255,0.6)',
  '0.4': 'rgba(0,255,128,0.7)',
  '0.6': 'rgba(255,255,0,0.8)',
  '0.8': 'rgba(255,128,0,0.9)',
  '1.0': 'rgba(255,0,0,1.0)',
};
