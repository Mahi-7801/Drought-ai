import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MandalData } from '@/data/mockData';
import SeverityBadge from '@/components/SeverityBadge';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Droplets, Sprout, TrendingUp, X, Loader2,
  Map as MapIcon, Layers, Maximize2, ExternalLink
} from 'lucide-react';
import { fetchDroughtData } from '@/lib/api';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});
L.Marker.prototype.options.icon = DefaultIcon;

const SEVERITY_COLORS: Record<string, string> = {
  low: 'hsl(142, 60%, 45%)',
  moderate: 'hsl(45, 90%, 50%)',
  severe: 'hsl(25, 90%, 48%)',
  extreme: 'hsl(0, 72%, 51%)',
};

const InteractiveSeverityMap: React.FC = () => {
  const [selectedMandal, setSelectedMandal] = useState<MandalData | null>(null);
  const [mandals, setMandals] = useState<MandalData[]>([]);
  const [loading, setLoading] = useState(true);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Layer[]>([]);

  // ── Load data ──────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoading(true);
      const data = await fetchDroughtData();
      setMandals(data);
      setLoading(false);
    })();
  }, []);

  // ── Init map (once, after loading is done) ─────────────────────────────────
  useEffect(() => {
    if (loading || !mapContainerRef.current) return;
    if (mapRef.current) return; // already initialised

    const map = L.map(mapContainerRef.current, {
      center: [15.5, 79.5],
      zoom: 7,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CARTO',
    }).addTo(map);

    mapRef.current = map;
  }, [loading]);

  // ── Add/update markers whenever mandals change ─────────────────────────────
  const setMandalCallback = useCallback((m: MandalData) => setSelectedMandal(m), []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove old layers
    markersRef.current.forEach(l => map.removeLayer(l));
    markersRef.current = [];

    mandals.forEach(m => {
      const lat = m.lat || 15.1;
      const lon = m.lon || 79.1;
      const color = SEVERITY_COLORS[m.severity] || '#10b981';

      const circle = L.circle([lat, lon], {
        radius: 12000,
        fillColor: color,
        color: 'transparent',
        fillOpacity: 0.28,
      }).addTo(map);
      circle.on('click', () => setMandalCallback(m));

      const marker = L.marker([lat, lon]).addTo(map);
      marker.bindPopup(
        `<div style="font-weight:800;text-transform:uppercase;font-size:10px;letter-spacing:.1em;color:#10b981;padding:4px 6px">
          ${m.name} &nbsp;|&nbsp; DSI: ${(m.dsi * 100).toFixed(0)}
        </div>`,
        { closeButton: false, offset: [0, -30] }
      );
      marker.on('click', () => setMandalCallback(m));

      markersRef.current.push(circle, marker);
    });
  }, [mandals, setMandalCallback]);

  // ── Cleanup on unmount ─────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <Card className="shadow-elevated border-none bg-card/60 backdrop-blur-xl overflow-hidden h-[600px] flex flex-col">
      <CardHeader className="pb-4 border-b border-border/50 bg-accent/20 flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-black flex items-center gap-2">
          <MapIcon className="w-5 h-5 text-primary" />
          AP Drought Surveillance Map
          <span className="telugu text-sm font-bold text-muted-foreground ml-2">
            | ఆంధ్రప్రదేశ్ కరువు నిఘా మ్యాప్
          </span>
        </CardTitle>
        <div className="flex gap-2">
          <button className="p-2 rounded-xl hover:bg-accent transition-colors">
            <Layers className="w-4 h-4 text-muted-foreground" />
          </button>
          <button className="p-2 rounded-xl hover:bg-accent transition-colors">
            <Maximize2 className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </CardHeader>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center bg-slate-50/50">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            <p className="mt-4 text-xs font-black uppercase tracking-widest text-muted-foreground">
              Initializing GIS Hub...
            </p>
          </div>
        ) : (
          <>
            {/* Map panel */}
            <div className="flex-1 relative bg-slate-900 overflow-hidden m-4 rounded-3xl border border-border/50 shadow-inner">
              {/* Raw Leaflet mount point — no react-leaflet involved */}
              <div ref={mapContainerRef} className="w-full h-full z-0" />

              {/* Legend — plain React, safe outside any Leaflet context */}
              <div className="absolute bottom-6 left-6 z-[1000] bg-slate-900/80 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-2xl pointer-events-none">
                <div className="space-y-2">
                  {Object.entries(SEVERITY_COLORS).map(([s, c]) => (
                    <div key={s} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c }} />
                      <span className="text-[10px] font-black text-white/80 uppercase tracking-widest">{s}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sidebar inspector */}
            <AnimatePresence mode="wait">
              {selectedMandal ? (
                <motion.div
                  key="inspector"
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 50 }}
                  className="w-full lg:w-80 border-l border-border/50 bg-card p-6 flex flex-col gap-6 overflow-y-auto"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-black text-foreground tracking-tight">{selectedMandal.name}</h3>
                      <p className="telugu text-sm font-bold text-primary">{selectedMandal.nameTE}</p>
                    </div>
                    <button
                      onClick={() => setSelectedMandal(null)}
                      className="p-2 bg-accent hover:bg-accent/80 rounded-xl transition-all"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <SeverityBadge severity={selectedMandal.severity} showTelugu />

                  {selectedMandal.isAnomaly && (
                    <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-rose-500 flex items-center justify-center text-white shrink-0">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div className="text-[10px] font-bold text-rose-600 uppercase tracking-widest">
                        Anomaly Detected: Rapid DSI Spike
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-accent/30 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                      <Droplets className="w-5 h-5 text-blue-500 mb-2" />
                      <span className="text-lg font-black">{selectedMandal.soilMoisture.toFixed(0)}%</span>
                      <span className="text-[9px] font-black text-muted-foreground uppercase opacity-60">Moisture</span>
                    </div>
                    <div className="bg-accent/30 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                      <Sprout className="w-5 h-5 text-emerald-500 mb-2" />
                      <span className="text-lg font-black">{selectedMandal.ndvi.toFixed(2)}</span>
                      <span className="text-[9px] font-black text-muted-foreground uppercase opacity-60">NDVI</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">ML Insights</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center bg-card p-3 rounded-xl border border-border/50 shadow-sm">
                        <span className="text-xs font-bold text-muted-foreground">Drought Prob.</span>
                        <span className="text-xs font-black text-primary">{selectedMandal.droughtProbability}%</span>
                      </div>
                      <div className="flex justify-between items-center bg-card p-3 rounded-xl border border-border/50 shadow-sm">
                        <span className="text-xs font-bold text-muted-foreground">Trend</span>
                        <span className="text-xs font-black uppercase">{selectedMandal.trend}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto">
                    <button className="w-full py-4 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-glow-green hover:shadow-glow-green/40 transition-all">
                      Detailed Report <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="w-full lg:w-80 border-l border-border/50 bg-accent/10 flex flex-col items-center justify-center text-center p-10 opacity-60">
                  <MapIcon className="w-12 h-12 text-muted-foreground mb-4" />
                  <h4 className="font-black text-sm uppercase tracking-widest text-muted-foreground">Select Focal Mandal</h4>
                  <p className="telugu text-xs font-bold mt-1 text-muted-foreground">వివరాలను చూడటానికి మండలాన్ని ఎంచుకోండి</p>
                </div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
    </Card>
  );
};

export default InteractiveSeverityMap;
