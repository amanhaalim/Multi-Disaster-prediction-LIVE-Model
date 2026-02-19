import { useState, useCallback, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import GlobeComponent from './components/Globe';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import InfoPanel from './components/InfoPanel';
import StatsPanel from './components/StatsPanel';
import Legend from './components/Legend';
import EventList from './components/EventList';
import MLPanel from './components/MLPanel';
import LoadingScreen from './components/LoadingScreen';
import { useDisasterData } from './hooks/useDisasterData';
import { LAYER_CONFIGS } from './config/layers';
import type { DisasterEvent, LayerConfig, RiskPrediction } from './types/disaster';

export default function App() {
  const [layers, setLayers] = useState<LayerConfig[]>(LAYER_CONFIGS);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<DisasterEvent | null>(null);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });

  const {
    earthquakes,
    wildfires,
    gdacsAlerts,
    storms,
    riskPredictions,
    globalStats,
    loading,
    lastUpdated,
    error,
    refresh,
  } = useDisasterData();

  useEffect(() => {
    const handleResize = () =>
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleLayerToggle = useCallback((id: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l))
    );
  }, []);

  const handleThresholdChange = useCallback((id: string, value: number) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, threshold: value } : l))
    );
  }, []);

  const handleEventSelect = useCallback((event: DisasterEvent | null) => {
    setSelectedEvent(event);
  }, []);

  const handlePredictionClick = useCallback((pred: RiskPrediction) => {
    const syntheticEvent: DisasterEvent = {
      id: pred.id,
      type: pred.disaster_type as DisasterEvent['type'],
      title: `${pred.disaster_type.charAt(0).toUpperCase() + pred.disaster_type.slice(1)} Risk Zone — Score: ${pred.risk_score.toFixed(0)}%`,
      latitude: pred.latitude,
      longitude: pred.longitude,
      magnitude: pred.risk_score,
      severity: pred.risk_score >= 75 ? 'extreme' : pred.risk_score >= 50 ? 'high' : pred.risk_score >= 25 ? 'moderate' : 'low',
      source: 'ML Risk Engine',
      metadata: pred.factors,
      event_time: pred.computed_at,
      is_active: true,
    };
    setSelectedEvent(syntheticEvent);
  }, []);

  const activeAlerts = [...earthquakes, ...wildfires, ...gdacsAlerts].filter(
    (e) => e.severity === 'extreme' || e.severity === 'high'
  ).length;

  const isInitialLoading = loading && earthquakes.length === 0 && wildfires.length === 0;

  if (isInitialLoading) return <LoadingScreen />;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-gray-950">
      <GlobeComponent
        earthquakes={earthquakes}
        wildfires={wildfires}
        gdacsAlerts={gdacsAlerts}
        storms={storms}
        riskPredictions={riskPredictions}
        layers={layers}
        selectedEvent={selectedEvent}
        onEventSelect={handleEventSelect}
        width={dimensions.width}
        height={dimensions.height}
      />

      <Header
        lastUpdated={lastUpdated}
        loading={loading}
        onRefresh={refresh}
        activeAlerts={activeAlerts}
      />

      <button
        onClick={() => setSidebarOpen((p) => !p)}
        className="absolute top-[60px] left-4 z-30 p-2 rounded-lg bg-gray-900/80 backdrop-blur-sm border border-gray-700/50 text-gray-400 hover:text-white hover:bg-gray-800/80 transition-all"
      >
        {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
      </button>

      <Sidebar
        layers={layers}
        onLayerToggle={handleLayerToggle}
        onThresholdChange={handleThresholdChange}
        isOpen={sidebarOpen}
      />

      {selectedEvent && (
        <InfoPanel event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      )}

      <StatsPanel stats={globalStats} loading={loading} />

      <Legend activeLayers={layers} />

      <EventList
        earthquakes={earthquakes}
        wildfires={wildfires}
        gdacsAlerts={gdacsAlerts}
        onEventSelect={handleEventSelect}
        selectedEventId={selectedEvent?.id ?? null}
      />

      <MLPanel
        predictions={riskPredictions}
        onPredictionClick={handlePredictionClick}
      />

      {error && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-2 text-red-300 text-xs max-w-sm text-center">
          {error} — Some data may be unavailable.
        </div>
      )}
    </div>
  );
}
