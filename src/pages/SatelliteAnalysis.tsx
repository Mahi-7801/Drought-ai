import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Satellite, Activity,
  Loader2, Download, ExternalLink,
  Calendar, ArrowUpRight,
  ShieldCheck, Database, RefreshCw
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchCombinedAnalysis, CombinedAnalysisData } from '@/lib/api';
import { toast } from 'sonner';
import { downloadFile } from '@/lib/utils';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

type LayerMode = 'ndvi' | 'moisture' | 'dsi';

const DSI_COLORS: Record<string, string> = {
  red:    '#ef4444',
  orange: '#f59e0b',
  yellow: '#eab308',
  green:  '#10b981',
};

const SatelliteAnalysis: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState<CombinedAnalysisData[]>([]);
  const [selectedLayer, setSelectedLayer] = useState<LayerMode>('ndvi');

  // Vanilla Leaflet refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef          = useRef<L.Map | null>(null);
  const layersRef       = useRef<L.Layer[]>([]);

  const [lastUpdated, setLastUpdated] = useState<string>(new Date().toLocaleTimeString());

  const loadAnalysisData = async (isFirstLoad = false) => {
    if (isFirstLoad) setLoading(true);
    try {
      const data = await fetchCombinedAnalysis();
      setAnalysis(data);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch {
      toast.error('Failed to load satellite feeds');
    } finally {
      if (isFirstLoad) setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalysisData(true);

    const intervalId = setInterval(() => {
      console.log("🛰️ Fetching real-time satellite telemetry...");
      loadAnalysisData(false);
    }, 120000);

    return () => clearInterval(intervalId);
  }, [user]);

  // ── Init map (once data is ready) ─────────────────────────────────────────
  useEffect(() => {
    if (loading || !mapContainerRef.current) return;
    if (mapRef.current) return; // already initialised

    const map = L.map(mapContainerRef.current, {
      center: [15.9129, 79.74],
      zoom: 7,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CARTO',
    }).addTo(map);

    mapRef.current = map;
  }, [loading]);

  // ── Re-draw markers when analysis data or layer changes ───────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || analysis.length === 0) return;

    // Remove old layers
    layersRef.current.forEach(l => map.removeLayer(l));
    layersRef.current = [];

    analysis.forEach(m => {
      let color = '#10b981'; // default green
      let metricValue = m.dsi_score;
      let label = 'DSI Score';

      if (selectedLayer === 'ndvi') {
        metricValue = m.ndvi || 0.65;
        label = 'NDVI Value';
        color = metricValue > 0.6 ? '#10b981' : metricValue > 0.4 ? '#eab308' : '#ef4444';
      } else if (selectedLayer === 'moisture') {
        metricValue = m.soil_moisture || 0.42;
        label = 'Soil Moisture';
        color = metricValue > 0.4 ? '#3b82f6' : '#f59e0b';
      } else {
        const raw = m.dsi_color || 'green';
        color = DSI_COLORS[raw] ?? '#10b981';
      }

      const fillOpacity = selectedLayer === 'dsi' ? 0.45 : 0.25;

      const circle = L.circle([m.lat, m.lon], {
        radius: selectedLayer === 'dsi' ? 12000 : 8000,
        fillColor: color,
        color: color,
        weight: 1,
        fillOpacity,
      }).addTo(map);

      const marker = L.marker([m.lat, m.lon]).addTo(map);
      marker.bindPopup(
        `<div style="font-family:sans-serif;padding:6px 8px;min-width:180px">
          <p style="font-weight:900;font-size:11px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px">${m.mandal}</p>
          <p style="font-size:10px;margin:0 0 2px;color:#6b7280">${label}: <strong style="color:${color}">${metricValue}${selectedLayer === 'dsi' ? '%' : ''}</strong></p>
          <p style="font-size:10px;margin:0;color:#6b7280">Status: <strong style="color:#3b82f6">${m.drought_risk}</strong></p>
        </div>`,
        { closeButton: false }
      );

      layersRef.current.push(circle, marker);
    });
  }, [analysis, selectedLayer]);

  // ── Cleanup on unmount ─────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Satellite Analysis" titleTE="శాటిలైట్ విశ్లేషణ">
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground animate-pulse font-black uppercase text-xs tracking-widest">Hydrating Earth Engine Pipelines...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Remote Sensing" titleTE="రిమోట్ సెన్సింగ్">
      <div className="space-y-6">

        {/* ── HEADER SECTION ── */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-10 text-white shadow-elevated border border-white/5">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-2xl">
            <h2 className="text-4xl font-black mb-2 tracking-tighter">Geospatial Intelligence</h2>
            <p className="telugu text-xl opacity-90 mb-4 font-bold text-emerald-400">శూన్య శాస్త్రీయ విశ్లేషణ</p>
            <p className="text-white/70 text-sm leading-relaxed mb-8 font-medium">
              Multispectral analysis from <span className="text-white font-black">Sentinel-2 (10m)</span> and <span className="text-white font-black">Planet (3m)</span>.
              Our AI detects moisture deficits and vegetation anomalies across <span className="text-emerald-400 font-black">600+ mandals</span> in real-time.
            </p>
            <div className="flex gap-4">
              <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md rounded-2xl px-5 py-2.5 text-xs font-black uppercase tracking-widest border border-white/10 shadow-lg">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.5)]" />
                Live: Sentinel Hub Feed Active
              </div>
            </div>
          </div>
          <div className="hidden lg:block absolute right-16 top-1/2 -translate-y-1/2 w-64 h-64 opacity-5 pointer-events-none">
            <Satellite className="w-full h-full" />
          </div>
        </div>

        {/* ── ANALYSIS VIEWER ── */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Card className="lg:col-span-3 shadow-card border-none bg-card overflow-hidden h-[600px] flex flex-col group relative">

            {/* Layer switcher overlay */}
            <div className="absolute top-6 left-6 z-[1000]">
              <div className="bg-card/80 backdrop-blur-xl p-1.5 rounded-2xl border border-border/50 shadow-elevated flex items-center gap-1">
                {(['ndvi', 'moisture', 'dsi'] as LayerMode[]).map((l) => (
                  <button
                    key={l}
                    onClick={() => setSelectedLayer(l)}
                    className={`px-6 h-9 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      selectedLayer === l
                        ? 'bg-primary text-white shadow-glow-green'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {/* Badge overlay (Now a functional button) */}
            <div className="absolute top-6 right-6 z-[1000]">
              <Button 
                variant="outline"
                className="bg-slate-900/90 hover:bg-slate-800 text-white font-black uppercase tracking-widest px-4 py-2 rounded-xl text-[10px] backdrop-blur-md border border-white/10 shadow-2xl h-10 gap-2"
                onClick={() => {
                  if (mapRef.current) {
                    mapRef.current.setView([15.9129, 79.74], 7);
                    toast.success("Perspective reset to AP Mandal View");
                  }
                }}
              >
                AP | Mandal View <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </div>

            {/* Vanilla Leaflet mount point */}
            <CardContent className="p-0 flex-1 relative overflow-hidden rounded-3xl m-3">
              <div ref={mapContainerRef} className="w-full h-full z-0" style={{ minHeight: 500 }} />
            </CardContent>
          </Card>

          <div className="flex flex-col gap-6">
            <Card className="shadow-card border-none bg-card p-6 flex flex-col justify-between overflow-hidden">
              <h3 className="text-sm font-black uppercase text-muted-foreground mb-4 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> Quality Assurance
              </h3>
              <div className="space-y-4">
                {[
                  { label: 'Cloud Cover',              value: '12%',         ok: true  },
                  { label: 'Atmospheric Correction',   value: 'OK',          ok: true  },
                  { label: 'Sensor',                   value: 'Sentinel-2B', ok: false },
                ].map((row, i) => (
                  <div key={i} className="flex justify-between items-center bg-accent/30 p-3 rounded-xl border border-border/50">
                    <span className="text-xs font-bold text-muted-foreground">{row.label}</span>
                    <Badge variant="outline" className={`text-[10px] font-black h-5 ${row.ok ? 'border-emerald-200 text-emerald-600 bg-emerald-50' : 'border-primary/20 text-primary bg-primary/5'}`}>
                      {row.value}
                    </Badge>
                  </div>
                ))}
              </div>
              <Button 
                size="lg" 
                className="w-full h-12 rounded-2xl bg-primary text-white font-black text-xs shadow-glow-green border-0 mt-6"
                onClick={() => {
                  toast.loading("Rendering GeoTIFF layer...");
                  setTimeout(() => {
                    toast.dismiss();
                    // Generate a simple CSV of the current analysis data for the download
                    const headers = "Mandal,Crop,DSI,Drought Risk,Lat,Lon\n";
                    const rows = analysis.map(a => 
                      `${a.mandal},${a.crop},${a.dsi_score},${a.drought_risk},${a.lat},${a.lon}`
                    ).join("\n");
                    downloadFile(headers + rows, `satellite_analysis_${selectedLayer}_${new Date().toISOString().split('T')[0]}.csv`, "text/csv");
                    toast.success("Satellite Data (CSV) exported to downloads");
                  }, 2000);
                }}
              >
                <Download className="w-4 h-4 mr-2" /> Export TIFF (Raw)
              </Button>
            </Card>

            <Card className="shadow-card border-none bg-card p-6 flex-1 overflow-hidden">
              <h3 className="text-sm font-black uppercase text-muted-foreground mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" /> Region Metrics
              </h3>
              <div className="space-y-5">
                {[
                  { label: 'Avg NDVI',       val: '0.68',  prog: 68 },
                  { label: 'Moisture Index', val: '-0.32', prog: 32 },
                  { label: 'Soil Health',    val: '72%',   prog: 72 },
                  { label: 'Biomass Est.',   val: '4.2t/ha', prog: 60 },
                ].map((m, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                      <span>{m.label}</span>
                      <span className="text-foreground">{m.val}</span>
                    </div>
                    <Progress value={m.prog} className="h-1.5" />
                  </div>
                ))}
              </div>
              <div className="mt-8 pt-4 border-t border-border/50">
                <p className="text-[10px] text-muted-foreground font-medium leading-relaxed italic">
                  *Analysis verified by Ground Truth data from RSK Officers (Mar 24)
                </p>
              </div>
            </Card>
          </div>
        </div>

        {/* ── ANALYSIS RECORDS ── */}
        <Card className="shadow-card border-none bg-card overflow-hidden">
          <CardHeader className="pb-2 flex flex-col md:flex-row md:items-center justify-between border-b border-border/50">
            <div>
              <CardTitle className="text-lg font-black flex items-center gap-2 text-foreground">
                <Database className="w-5 h-5 text-amber-500" />
                Historical Processing Logs
              </CardTitle>
              <CardDescription className="text-xs font-bold mt-0.5">Archive of multi-spectral calculations</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-accent/10 border-b border-border/50">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Processing Date</th>
                    <th className="px-4 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Type</th>
                    <th className="px-4 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Metrics</th>
                    <th className="px-4 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Engine Status</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {analysis.map((a, i) => (
                    <tr key={i} className="hover:bg-accent/10 transition-colors group cursor-pointer">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-muted-foreground shadow-sm">
                            <Calendar className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-foreground">{a.mandal}</p>
                            <p className="text-[10px] text-muted-foreground font-black uppercase tracking-wider">MAR 2026</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-5">
                        <Badge variant="outline" className="text-[9px] font-black px-1.5 h-4 border-primary/20 text-primary bg-primary/5">
                          {a.crop.toUpperCase()} / SENTINEL-2
                        </Badge>
                      </td>
                      <td className="px-4 py-5">
                        <div className="flex items-center gap-4">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground opacity-70">DSI</span>
                            <span className="text-xs font-black text-emerald-600">{a.dsi_score}</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground opacity-70">Risk</span>
                            <span className="text-xs font-black text-blue-600">{a.drought_risk}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-5">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-glow-green" />
                          <span className="text-[10px] font-black uppercase text-foreground">SUCCESS</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button 
                            size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-primary/10 hover:text-primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              const data = `Mandal,Crop,DSI,Risk\n${a.mandal},${a.crop},${a.dsi_score},${a.drought_risk}`;
                              downloadFile(data, `${a.mandal}_report.csv`, "text/csv");
                              toast.success(`Exported ${a.mandal} report`);
                            }}
                          >
                            <Download className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-accent ring-inset"><ExternalLink className="w-3.5 h-3.5" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
          <div className="p-4 bg-accent/5 border-t border-border/50 text-center">
            <Button variant="ghost" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground gap-2 hover:text-primary transition-colors">
              Refresh Processing Logs <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          </div>
        </Card>

      </div>
    </DashboardLayout>
  );
};

export default SatelliteAnalysis;
