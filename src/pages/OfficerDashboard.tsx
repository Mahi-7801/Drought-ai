import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import SeverityBadge from '@/components/SeverityBadge';
import { MandalData } from '@/data/mockData';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  BarChart as BarChartIcon, MapPin, Bell, Send, Download, 
  Activity, RefreshCw, Satellite, Cloud, Droplets, 
  Thermometer, TrendingUp, AlertTriangle, ShieldCheck,
  Search, Filter, ChevronRight, Info, ExternalLink, Globe, LayoutDashboard, Database,
  Loader2, CheckCircle2
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, LineChart, Line, Area, AreaChart, 
  Legend, Cell, PieChart, Pie
} from 'recharts';
import { toast } from 'sonner';
import { downloadFile } from '@/lib/utils';
import { 
  fetchDroughtData, runAnalysis, fetchCombinedAnalysis, 
  CombinedAnalysisData, fetchAlerts, fetchClimateStats 
} from '@/lib/api';
import InteractiveSeverityMap from '@/components/InteractiveSeverityMap';

interface DataSource {
  name: string;
  status: 'active' | 'inactive' | 'error';
  lastUpdate: string;
  icon: React.ElementType;
  description: string;
}

const OfficerDashboard: React.FC = () => {
  const [mandals, setMandals] = useState<MandalData[]>([]);
  const [selectedMandal, setSelectedMandal] = useState<MandalData | null>(null);
  const [combinedData, setCombinedData] = useState<CombinedAnalysisData[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [climate, setClimate] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const loadData = async () => {
    setLoading(true);
    try {
      const [droughtData, satelliteData, alertData, climateData] = await Promise.all([
        fetchDroughtData(),
        fetchCombinedAnalysis(),
        fetchAlerts(),
        fetchClimateStats()
      ]);
      
      setMandals(droughtData);
      setCombinedData(satelliteData);
      setAlerts(alertData);
      setClimate(climateData);
      
      setDataSources([
        { name: 'Sentinel-2 NDVI', status: 'active', lastUpdate: 'Live', icon: Satellite, description: 'Vegetation health' },
        { name: 'ERA5 Soil Moist.', status: 'active', lastUpdate: 'Live', icon: Droplets, description: 'Soil moisture' },
        { name: 'CHIRPS Rainfall', status: 'active', lastUpdate: 'Live', icon: Cloud, description: 'Precipitation' },
        { name: 'ENSO/IOD (NOAA)', status: 'active', lastUpdate: 'Live', icon: Globe, description: 'Climate indices' },
        { name: 'LS Temperature', status: 'active', lastUpdate: 'Live', icon: Thermometer, description: 'Thermal monitoring' }
      ]);
    } catch (error) {
      toast.error('Failed to load real-time dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Auto-refresh every 2 minutes
    const interval = setInterval(() => {
      console.log('🔄 Auto-refreshing Officer Dashboard...');
      loadData();
    }, 120000);
    return () => clearInterval(interval);
  }, []);

  const stats = {
    totalArea: '1.2M Ha',
    mandalsCovered: mandals.length,
    criticalZones: mandals.filter(m => m.severity === 'extreme' || m.severity === 'severe').length,
    anomaliesDetected: mandals.filter(m => m.isAnomaly).length,
    alertsSent: alerts.length,
  };

  const barData = mandals.slice(0, 8).map(m => ({
    name: m.name,
    dsi: +(m.dsi * 100).toFixed(0),
    prob: m.droughtProbability
  }));

  const pieData = [
    { name: 'Extreme', value: mandals.filter(m => m.severity === 'extreme').length, color: 'hsl(var(--severity-extreme))' },
    { name: 'Severe', value: mandals.filter(m => m.severity === 'severe').length, color: 'hsl(var(--severity-severe))' },
    { name: 'Moderate', value: mandals.filter(m => m.severity === 'moderate').length, color: 'hsl(var(--severity-moderate))' },
    { name: 'Normal', value: mandals.filter(m => m.severity === 'low').length, color: 'hsl(var(--severity-low))' },
  ];

  const handleRunAnalysis = async () => {
    try {
      setTriggering(true);
      await runAnalysis();
      toast.success('ML Model Ensemble started! Recalculating DSI + XGBoost Probs.');
      setTimeout(loadData, 5000); // Quick refresh after backend starts
    } catch {
      toast.error('Failed to trigger analysis');
    } finally {
      setTriggering(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Officer Dashboard" titleTE="అధికారి డాష్‌బోర్డ్">
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground animate-pulse font-black uppercase tracking-widest text-xs">Synchronizing Regional Multi-Model Outputs...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="State Monitoring" titleTE="రాష్ట్ర పర్యవేక్షణ">
      <div className="space-y-6">
        
        {/* ── HEADER ACTIONS ── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-primary shadow-elevated">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-foreground tracking-tight">Multi-Model Intelligence</h2>
              <p className="text-xs font-black uppercase tracking-widest opacity-60">Andhra Pradesh — Anantapur · Kurnool · Prakasam</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button 
              variant="outline" size="sm" onClick={loadData}
              className="rounded-2xl font-black text-[10px] uppercase tracking-widest h-10 gap-2 border-border/60 hover:bg-accent px-5"
            >
               Sync Feeds
            </Button>
            <Button 
              size="sm" onClick={handleRunAnalysis} disabled={triggering}
              className="rounded-xl font-black text-xs h-9 gap-2 bg-gradient-to-r from-primary to-emerald-600 border-0 shadow-glow-green"
            >
              {triggering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
              Run DSI Engine
            </Button>
            <Button 
              size="sm" variant="secondary" className="rounded-xl font-black text-xs h-9 gap-2 border border-border/50"
              onClick={() => {
                toast.loading("Preparing Regional Drought Report...");
                const report = `AGRIGUARD AI - REGIONAL DROUGHT REPORT\nDate: ${new Date().toLocaleDateString()}\nMandals: ${mandals.length}\nCritical Zones: ${stats.criticalZones}\nAlerts Sent: ${stats.alertsSent}\n\n` + 
                  mandals.map(m => `[${m.name}] DSI: ${(m.dsi*100).toFixed(0)}%, Risk: ${m.severity.toUpperCase()}`).join("\n");
                setTimeout(() => {
                  toast.dismiss();
                  downloadFile(report, `regional_report_${new Date().toISOString().split('T')[0]}.txt`, "text/plain");
                  toast.success("Drought Report Summary downloaded");
                }, 1500);
              }}
            >
              <Download className="w-3.5 h-3.5" /> Export PDF
            </Button>
          </div>
        </div>

        {/* ── METRIC CARDS ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Mandals Active', val: stats.mandalsCovered, sub: 'Coverage 100%', icon: Globe, color: 'blue' },
            { label: 'Critical Zones', val: stats.criticalZones, sub: 'Risk ≥ Moderate', icon: AlertTriangle, color: 'red' },
            { label: 'Alerts Delivered', val: stats.alertsSent, sub: 'DSI Threshold ≥60%', icon: Bell, color: 'emerald' },
            { label: 'Last Analysis', val: 'Today', sub: 'Calculated 2h ago', icon: Activity, color: 'amber' },
          ].map((s, i) => (
            <Card key={i} className="shadow-card border-none bg-card relative overflow-hidden group">
              <div className={`absolute top-0 right-0 w-24 h-24 bg-${s.color}-500/5 rounded-full -mr-8 -mt-8`} />
            <CardContent key={i} className="p-5 flex items-center gap-4 relative z-10 cursor-pointer hover:bg-accent/10 transition-colors" onClick={() => toast.info(`Deeper analysis: ${s.label} trend is currently ${s.sub}`)}>
              <div className={`w-11 h-11 rounded-2xl bg-${s.color}-500/10 flex items-center justify-center text-${s.color}-600`}>
                <s.icon className="w-5.5 h-5.5" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-0.5">{s.label}</p>
                <p className="text-2xl font-black leading-none mb-1">{s.val}</p>
                <p className="text-[9px] font-bold text-muted-foreground flex items-center gap-1 opacity-70">
                  <CheckCircle2 className="w-2.5 h-2.5" /> {s.sub}
                </p>
              </div>
            </CardContent>
            </Card>
          ))}
        </div>

        {/* ── MAP & DISTRIBUTION ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-card border-none bg-card overflow-hidden h-full flex flex-col">
            <CardHeader className="bg-accent/20 border-b border-border/50">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-black flex items-center gap-2">
                    <Globe className="w-5 h-5 text-blue-500" />
                    Interactive DSI Map
                  </CardTitle>
                  <CardDescription className="text-xs font-bold mt-0.5">Real-time mandal severity visualization</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Badge className="bg-emerald-500 text-white border-0 text-[10px]">LIVE</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 relative min-h-[400px]">
              <InteractiveSeverityMap />
            </CardContent>
          </Card>

          <Card className="shadow-card border-none bg-card overflow-hidden">
            <CardHeader className="bg-accent/20 border-b border-border/50">
              <CardTitle className="text-lg font-black flex items-center gap-2">
                <BarChartIcon className="w-5 h-5 text-amber-500" />
                Risk Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-center">
                <div className="h-60 w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} 
                        paddingAngle={4} dataKey="value" stroke="none"
                      >
                        {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <p className="text-xs font-bold text-muted-foreground uppercase">Zones</p>
                    <p className="text-3xl font-black">{mandals.length}</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {pieData.map((d, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-xl bg-accent/30 group hover:bg-accent/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: d.color }} />
                        <span className="text-xs font-bold text-muted-foreground">{d.name} Drought</span>
                      </div>
                      <span className="text-sm font-black text-foreground">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-8 pt-8 border-t border-border/50">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">DSI Threshold Benchmarks (Alerts at ≥60)</h4>
                <div className="h-40 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border) / 0.5)" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis hide domain={[0, 100]} />
                      <Tooltip 
                        cursor={{ fill: 'hsl(var(--accent) / 0.3)' }}
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))' }}
                      />
                      <Bar dataKey="dsi" radius={[6, 6, 0, 0]} barSize={24}>
                        {barData.map((entry, i) => (
                          <Cell key={`cell-${i}`} fill={entry.dsi > 70 ? 'hsl(var(--severity-extreme))' : entry.dsi > 50 ? 'hsl(var(--severity-severe))' : 'hsl(var(--primary))'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── DATA SOURCES & CLIMATE ── */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Card className="lg:col-span-1 shadow-card border-none bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-black flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-500" />
                Data Ingestion (DSI Composite)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {dataSources.map((ds, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-2xl bg-accent/20 border border-border/50 group transition-all hover:border-primary/30">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    ds.status === 'active' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'
                  }`}>
                    <ds.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="text-[11px] font-black text-foreground truncate">{ds.name}</p>
                      <div className={`w-1.5 h-1.5 rounded-full ${ds.status === 'active' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                    </div>
                    <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider">{ds.description} • {ds.lastUpdate}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3 shadow-card border-none bg-card overflow-hidden">
            <CardHeader className="bg-accent/20 border-b border-border/50 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-black flex items-center gap-2">
                  <LayoutDashboard className="w-5 h-5 text-primary" />
                  Detailed Regional Analysis
                </CardTitle>
                <CardDescription className="text-xs font-bold mt-0.5">Live metrics for agricultural decision support</CardDescription>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input 
                  className="bg-accent border border-border/50 rounded-full h-8 px-8 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-primary w-48"
                  placeholder="Filter by mandal..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-accent/10">
                    <TableRow className="hover:bg-transparent border-border/50">
                      <TableHead className="font-black text-[10px] uppercase tracking-widest px-6 h-12">Mandal</TableHead>
                      <TableHead className="font-black text-[10px] uppercase tracking-widest px-4 h-12">DSI Score</TableHead>
                      <TableHead className="font-black text-[10px] uppercase tracking-widest px-4 h-12">Risk Prob.</TableHead>
                      <TableHead className="font-black text-[10px] uppercase tracking-widest px-4 h-12">Moisture</TableHead>
                      <TableHead className="font-black text-[10px] uppercase tracking-widest px-4 h-12 text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mandals.filter(m => m.name.toLowerCase().includes(searchQuery.toLowerCase())).map((m, i) => (
                      <TableRow key={i} className="hover:bg-accent/20 border-border/50 group transition-colors">
                        <TableCell className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-muted-foreground shadow-sm">
                              <MapPin className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-black text-sm text-foreground">{m.name}</p>
                              <p className="telugu text-[10px] text-muted-foreground">{m.nameTE}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <SeverityBadge severity={m.severity} />
                            <span className="font-bold text-sm">{(m.dsi * 100).toFixed(0)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 w-20 bg-muted rounded-full h-1.5 overflow-hidden">
                              <div className="bg-primary h-full" style={{ width: `${m.droughtProbability}%` }} />
                            </div>
                            <span className="text-xs font-bold">{m.droughtProbability}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-4">
                          <span className="text-xs font-black text-blue-600 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded-lg">
                            {(m.soilMoisture * 100).toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-4 text-right">
                          <Button 
                            size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-primary/10 hover:text-primary"
                            onClick={() => {
                              navigate('/satellite');
                              toast.info(`Opening Multi-Spectral Analysis for ${m.name}`);
                            }}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default OfficerDashboard;
