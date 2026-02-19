import { useRef, useEffect, useCallback, memo } from 'react';
import GlobeGL from 'react-globe.gl';
import type { DisasterEvent, LayerConfig, RiskPrediction, StormTrack } from '../types/disaster';
import { magnitudeToColor, magnitudeToSize, categoryToColor, riskScoreToRgba } from '../utils/colorScales';
import { aggregateRiskToHeatmap } from '../utils/riskCalculator';

interface GlobeProps {
  earthquakes: DisasterEvent[];
  wildfires: DisasterEvent[];
  gdacsAlerts: DisasterEvent[];
  storms: StormTrack[];
  riskPredictions: RiskPrediction[];
  layers: LayerConfig[];
  selectedEvent: DisasterEvent | null;
  onEventSelect: (event: DisasterEvent | null) => void;
  width: number;
  height: number;
}

interface GlobePointData {
  lat: number;
  lng: number;
  color: string;
  size: number;
  altitude: number;
  label: string;
  event: DisasterEvent;
}

interface ArcData {
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  color: string;
  strokeWidth: number;
  label: string;
}

interface HeatmapData {
  lat: number;
  lng: number;
  weight: number;
}

function buildEarthquakePoints(
  earthquakes: DisasterEvent[],
  layer: LayerConfig | undefined
): GlobePointData[] {
  if (!layer?.enabled) return [];
  return earthquakes
    .filter((e) => e.magnitude >= (layer.threshold || 0))
    .map((e) => ({
      lat: e.latitude,
      lng: e.longitude,
      color: magnitudeToColor(e.magnitude),
      size: magnitudeToSize(e.magnitude),
      altitude: 0.01 + e.magnitude * 0.002,
      label: `${e.title} | ${new Date(e.event_time).toLocaleDateString()}`,
      event: e,
    }));
}

function buildWildfireHeatmap(
  wildfires: DisasterEvent[],
  layer: LayerConfig | undefined
): HeatmapData[] {
  if (!layer?.enabled) return [];
  return wildfires.map((w) => ({
    lat: w.latitude,
    lng: w.longitude,
    weight: Math.min(1, w.magnitude / 500),
  }));
}

function buildStormArcs(
  storms: StormTrack[],
  layer: LayerConfig | undefined
): ArcData[] {
  if (!layer?.enabled) return [];
  const arcs: ArcData[] = [];
  storms.forEach((storm) => {
    const pts = storm.track_points;
    for (let i = 0; i < pts.length - 1; i++) {
      arcs.push({
        startLat: pts[i].lat,
        startLng: pts[i].lon,
        endLat: pts[i + 1].lat,
        endLng: pts[i + 1].lon,
        color: categoryToColor(storm.category),
        strokeWidth: 2 + storm.category * 0.5,
        label: `${storm.storm_name} Cat.${storm.category}`,
      });
    }
  });
  return arcs;
}

function buildRiskHeatmap(
  riskPredictions: RiskPrediction[],
  layers: LayerConfig[]
): HeatmapData[] {
  const result: HeatmapData[] = [];
  const riskLayers = ['flood', 'drought', 'heatwave', 'tsunami', 'blizzard'] as const;
  riskLayers.forEach((type) => {
    const layer = layers.find((l) => l.id === type);
    if (!layer?.enabled) return;
    const pts = aggregateRiskToHeatmap(riskPredictions, type, layer.threshold);
    result.push(...pts.map((p) => ({ lat: p.lat, lng: p.lng, weight: p.weight })));
  });
  return result;
}

function buildRiskPoints(
  riskPredictions: RiskPrediction[],
  layers: LayerConfig[]
): GlobePointData[] {
  const result: GlobePointData[] = [];
  const riskLayers = ['flood', 'drought', 'heatwave', 'tsunami', 'blizzard'] as const;
  riskLayers.forEach((type) => {
    const layer = layers.find((l) => l.id === type);
    if (!layer?.enabled) return;
    riskPredictions
      .filter((r) => r.disaster_type === type && r.risk_score >= (layer.threshold || 0))
      .forEach((r) => {
        result.push({
          lat: r.latitude,
          lng: r.longitude,
          color: riskScoreToRgba(r.risk_score, 0.85),
          size: 0.4 + r.risk_score * 0.01,
          altitude: 0.005 + r.risk_score * 0.0005,
          label: `${type.charAt(0).toUpperCase() + type.slice(1)} Risk: ${r.risk_score.toFixed(0)}%`,
          event: {
            id: r.id,
            type,
            title: `${type} Risk Zone`,
            latitude: r.latitude,
            longitude: r.longitude,
            magnitude: r.risk_score,
            severity: r.risk_score >= 75 ? 'extreme' : r.risk_score >= 50 ? 'high' : r.risk_score >= 25 ? 'moderate' : 'low',
            source: 'Risk Engine',
            metadata: r.factors,
            event_time: r.computed_at,
            is_active: true,
          },
        });
      });
  });
  return result;
}

const GlobeComponent = memo(function GlobeComponent({
  earthquakes,
  wildfires,
  gdacsAlerts,
  storms,
  riskPredictions,
  layers,
  selectedEvent,
  onEventSelect,
  width,
  height,
}: GlobeProps) {
  const globeRef = useRef<{ controls: () => { autoRotate: boolean; autoRotateSpeed: number }; pointOfView: (view: object, ms: number) => void } | null>(null);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    const ctrl = globe.controls();
    ctrl.autoRotate = true;
    ctrl.autoRotateSpeed = 0.3;
  }, []);

  useEffect(() => {
    if (selectedEvent && globeRef.current) {
      globeRef.current.pointOfView(
        { lat: selectedEvent.latitude, lng: selectedEvent.longitude, altitude: 1.5 },
        1000
      );
    }
  }, [selectedEvent]);

  const eqLayer = layers.find((l) => l.id === 'earthquake');
  const wfLayer = layers.find((l) => l.id === 'wildfire');
  const stLayer = layers.find((l) => l.id === 'hurricane');

  const eqPoints = buildEarthquakePoints(earthquakes, eqLayer);
  const riskPoints = buildRiskPoints(riskPredictions, layers);
  const allPoints = [...eqPoints, ...riskPoints];

  const gdacsPoints: GlobePointData[] = gdacsAlerts.map((e) => ({
    lat: e.latitude,
    lng: e.longitude,
    color: e.severity === 'extreme' ? '#FF00FF' : e.severity === 'high' ? '#FF3333' : '#FFAA00',
    size: 0.5,
    altitude: 0.02,
    label: e.title,
    event: e,
  }));

  const wfHeatmap = buildWildfireHeatmap(wildfires, wfLayer);
  const riskHeatmap = buildRiskHeatmap(riskPredictions, layers);
  const allHeatmap = [...wfHeatmap, ...riskHeatmap];

  const stormArcs = buildStormArcs(storms, stLayer);

  const stormPoints: GlobePointData[] = stLayer?.enabled
    ? storms
        .filter((s) => s.current_lat && s.current_lon)
        .map((s) => ({
          lat: s.current_lat!,
          lng: s.current_lon!,
          color: categoryToColor(s.category),
          size: 1.0 + s.category * 0.2,
          altitude: 0.05,
          label: `${s.storm_name} (Cat. ${s.category}) | ${s.max_wind_knots} kts`,
          event: {
            id: s.id,
            type: 'hurricane' as const,
            title: `${s.storm_name} (Cat. ${s.category})`,
            latitude: s.current_lat!,
            longitude: s.current_lon!,
            magnitude: s.category,
            severity: s.category >= 3 ? 'extreme' : s.category >= 2 ? 'high' : 'moderate',
            source: s.source,
            metadata: { max_wind_knots: s.max_wind_knots, min_pressure_mb: s.min_pressure_mb, basin: s.basin },
            event_time: s.last_active || new Date().toISOString(),
            is_active: s.is_active,
          },
        }))
    : [];

  const allDisplayPoints = [...allPoints, ...gdacsPoints, ...stormPoints];

  const handlePointClick = useCallback(
    (point: object) => {
      const p = point as GlobePointData;
      if (p?.event) onEventSelect(p.event);
    },
    [onEventSelect]
  );

  return (
    <GlobeGL
      ref={globeRef as React.MutableRefObject<null>}
      width={width}
      height={height}
      globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
      bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
      backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
      atmosphereColor="#1a4a8a"
      atmosphereAltitude={0.18}
      pointsData={allDisplayPoints}
      pointLat="lat"
      pointLng="lng"
      pointColor="color"
      pointRadius="size"
      pointAltitude="altitude"
      pointLabel="label"
      onPointClick={handlePointClick}
      pointsMerge={false}
      heatmapsData={allHeatmap.length > 0 ? [allHeatmap] : []}
      heatmapPointLat="lat"
      heatmapPointLng="lng"
      heatmapPointWeight="weight"
      heatmapBandwidth={3.5}
      heatmapColorSaturation={2.5}
      heatmapBaseAltitude={0.01}
      heatmapTopAltitude={0.025}
      arcsData={stormArcs}
      arcStartLat="startLat"
      arcStartLng="startLng"
      arcEndLat="endLat"
      arcEndLng="endLng"
      arcColor="color"
      arcStroke="strokeWidth"
      arcLabel="label"
      arcAltitudeAutoScale={0.3}
      arcDashLength={0.5}
      arcDashGap={0.2}
      arcDashAnimateTime={1500}
    />
  );
});

export default GlobeComponent;
