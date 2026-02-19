import type { DisasterType, SeverityLevel, RiskPrediction } from '../types/disaster';

export function scoreToSeverity(score: number): SeverityLevel {
  if (score >= 75) return 'extreme';
  if (score >= 50) return 'high';
  if (score >= 25) return 'moderate';
  return 'low';
}

export function magnitudeToSeverity(mag: number, type: DisasterType): SeverityLevel {
  if (type === 'earthquake') {
    if (mag >= 7.0) return 'extreme';
    if (mag >= 5.5) return 'high';
    if (mag >= 4.0) return 'moderate';
    return 'low';
  }
  if (type === 'hurricane') {
    if (mag >= 5) return 'extreme';
    if (mag >= 3) return 'high';
    if (mag >= 1) return 'moderate';
    return 'low';
  }
  if (mag >= 75) return 'extreme';
  if (mag >= 50) return 'high';
  if (mag >= 25) return 'moderate';
  return 'low';
}

export function calcWildfireRisk(params: {
  temperature: number;
  humidity: number;
  windSpeed: number;
  droughtIndex: number;
  vegetationDryness: number;
}): number {
  const { temperature, humidity, windSpeed, droughtIndex, vegetationDryness } = params;
  const tempScore = Math.min(100, Math.max(0, (temperature - 20) * 3));
  const humScore = Math.max(0, 100 - humidity * 1.2);
  const windScore = Math.min(100, windSpeed * 2.5);
  const droughtScore = droughtIndex;
  const vegScore = vegetationDryness;
  return Math.min(100, tempScore * 0.25 + humScore * 0.2 + windScore * 0.2 + droughtScore * 0.2 + vegScore * 0.15);
}

export function calcFloodRisk(params: {
  precipitation24h: number;
  precipitationAnomaly: number;
  soilMoisture: number;
  riverLevel: number;
  elevation: number;
}): number {
  const { precipitation24h, precipitationAnomaly, soilMoisture, riverLevel, elevation } = params;
  const precipScore = Math.min(100, precipitation24h / 2);
  const anomalyScore = Math.min(100, Math.max(0, precipitationAnomaly));
  const soilScore = soilMoisture;
  const riverScore = riverLevel;
  const elevScore = Math.max(0, 100 - elevation / 5);
  return Math.min(100, precipScore * 0.3 + anomalyScore * 0.2 + soilScore * 0.2 + riverScore * 0.15 + elevScore * 0.15);
}

export function calcHurricaneRisk(params: {
  sstAnomaly: number;
  windShear: number;
  humidity: number;
  latitude: number;
  monthOfYear: number;
}): number {
  const { sstAnomaly, windShear, humidity, latitude, monthOfYear } = params;
  const sstScore = Math.min(100, Math.max(0, sstAnomaly * 20 + 50));
  const shearScore = Math.max(0, 100 - windShear * 3);
  const humScore = humidity;
  const latScore = Math.abs(latitude) > 30 ? Math.max(0, 100 - (Math.abs(latitude) - 30) * 5) : 80;
  const seasonal = [5, 5, 5, 10, 20, 40, 80, 100, 100, 80, 30, 10];
  const seasonScore = seasonal[monthOfYear - 1] || 50;
  return Math.min(100, sstScore * 0.3 + shearScore * 0.25 + humScore * 0.2 + latScore * 0.15 + seasonScore * 0.1);
}

export function calcEarthquakeRisk(params: {
  faultProximityKm: number;
  historicalFrequency: number;
  tectonicSetting: 'subduction' | 'transform' | 'collision' | 'intraplate';
  lastMajorQuakeYears: number;
}): number {
  const { faultProximityKm, historicalFrequency, tectonicSetting, lastMajorQuakeYears } = params;
  const proxScore = Math.max(0, 100 - faultProximityKm * 0.5);
  const freqScore = Math.min(100, historicalFrequency * 10);
  const tectonicMultiplier = tectonicSetting === 'subduction' ? 1.3 : tectonicSetting === 'transform' ? 1.2 : tectonicSetting === 'collision' ? 1.1 : 0.7;
  const cyclicScore = Math.min(100, lastMajorQuakeYears * 1.5);
  const base = (proxScore * 0.35 + freqScore * 0.35 + cyclicScore * 0.3) * tectonicMultiplier;
  return Math.min(100, base);
}

export function calcTsunamiRisk(eqMagnitude: number, depthKm: number, coastDistKm: number): number {
  if (eqMagnitude < 6.5) return 5;
  const magScore = Math.min(100, (eqMagnitude - 6.5) * 40);
  const depthScore = Math.max(0, 100 - depthKm * 1.5);
  const coastScore = Math.max(0, 100 - coastDistKm * 0.2);
  return Math.min(100, magScore * 0.5 + depthScore * 0.3 + coastScore * 0.2);
}

export function calcDroughtRisk(params: {
  rainfallDeficit: number;
  soilMoisture: number;
  temperatureAnomaly: number;
  pdsiIndex: number;
}): number {
  const { rainfallDeficit, soilMoisture, temperatureAnomaly, pdsiIndex } = params;
  const rainScore = Math.min(100, rainfallDeficit);
  const soilScore = Math.max(0, 100 - soilMoisture);
  const tempScore = Math.min(100, Math.max(0, temperatureAnomaly * 15 + 30));
  const pdsiScore = Math.min(100, Math.max(0, (-pdsiIndex) * 15));
  return Math.min(100, rainScore * 0.35 + soilScore * 0.25 + tempScore * 0.2 + pdsiScore * 0.2);
}

export function calcHeatwaveRisk(params: {
  maxTemp: number;
  heatIndex: number;
  nighttimeTemp: number;
  humidity: number;
  durationDays: number;
}): number {
  const { maxTemp, heatIndex, nighttimeTemp, humidity, durationDays } = params;
  const maxTempScore = Math.min(100, Math.max(0, (maxTemp - 30) * 5));
  const heatIdxScore = Math.min(100, Math.max(0, (heatIndex - 35) * 4));
  const nightScore = Math.min(100, Math.max(0, (nighttimeTemp - 20) * 5));
  const humScore = humidity * 0.5;
  const durScore = Math.min(100, durationDays * 12);
  return Math.min(100, maxTempScore * 0.25 + heatIdxScore * 0.3 + nightScore * 0.2 + humScore * 0.1 + durScore * 0.15);
}

export function calcBlizzardRisk(params: {
  snowfallCm: number;
  windSpeedKmh: number;
  temperatureC: number;
  visibility: number;
}): number {
  const { snowfallCm, windSpeedKmh, temperatureC, visibility } = params;
  const snowScore = Math.min(100, snowfallCm * 3);
  const windScore = Math.min(100, windSpeedKmh * 1.5);
  const tempScore = Math.min(100, Math.max(0, (-temperatureC) * 3));
  const visScore = Math.max(0, 100 - visibility * 25);
  return Math.min(100, snowScore * 0.35 + windScore * 0.3 + tempScore * 0.2 + visScore * 0.15);
}

export function aggregateRiskToHeatmap(
  predictions: RiskPrediction[],
  type: DisasterType,
  threshold = 0
): Array<{ lat: number; lng: number; weight: number }> {
  return predictions
    .filter((p) => p.disaster_type === type && p.risk_score >= threshold)
    .map((p) => ({
      lat: p.latitude,
      lng: p.longitude,
      weight: p.risk_score / 100,
    }));
}
