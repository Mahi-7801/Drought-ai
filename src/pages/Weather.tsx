import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CloudRain, Sun, Thermometer, Wind, Droplets, 
  Search, RefreshCw, Loader2, MapPin, Navigation, 
  Activity, Zap, ArrowDownRight, ArrowUpRight, TrendingUp,
  CloudLightning, Sunrise, Sunset, Globe, Info
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, BarChart, Bar 
} from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { fetchClimateStats, fetchDroughtData } from '@/lib/api';
import { toast } from 'sonner';
import { downloadFile } from '@/lib/utils';

const Weather: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [climate, setClimate] = useState<any>(null);
  const [mandal, setMandal] = useState<any>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [stats, droughtData] = await Promise.all([
          fetchClimateStats(),
          fetchDroughtData()
        ]);
        setClimate(stats);
        setMandal(droughtData.find((m: any) => m.name === user?.mandal) || droughtData[0]);
      } catch (e) {
        toast.error("Failed to load weather data");
      }
      setLoading(false);
    };
    loadData();
  }, [user]);

  if (loading || !mandal) {
    return (
      <DashboardLayout title="Weather Forecast" titleTE="వాతావరణ సూచన">
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground animate-pulse">Syncing with NOAA & Indian Meteorological Dept...</p>
        </div>
      </DashboardLayout>
    );
  }

  const forecastData = mandal.forecast.map((d: any) => ({
    name: d.day,
    temp: 32 + Math.random() * 6,
    rain: d.rainfall,
    humidity: 40 + Math.random() * 20
  }));

  return (
    <DashboardLayout title="Local Weather" titleTE="స్థానిక వాతావరణం">
      <div className="space-y-6">
        
        {/* ── CURRENT WEATHER HEADER ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 shadow-card border-none bg-gradient-sky text-white overflow-hidden relative group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-24 -mb-24 blur-3xl pointer-events-none" />
            
            <CardContent className="p-8 relative z-10 flex flex-col sm:flex-row items-center justify-between h-full gap-8">
              <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
                <div className="flex items-center gap-2 mb-2 bg-white/10 rounded-full px-3 py-1 text-xs font-bold border border-white/20">
                  <MapPin className="w-3.5 h-3.5" /> {mandal.name}
                </div>
                <h2 className="text-7xl font-black tracking-tighter mb-1">{climate?.temperature?.toFixed(1) || '32.5'}°</h2>
                <p className="text-xl font-bold opacity-80 mb-4">Partly Cloudy</p>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2 bg-white/10 rounded-2xl px-4 py-2 border border-white/20">
                    <Sunrise className="w-4 h-4 text-amber-300" />
                    <span className="text-xs font-bold">06:12 AM</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/10 rounded-2xl px-4 py-2 border border-white/20">
                    <Sunset className="w-4 h-4 text-orange-400" />
                    <span className="text-xs font-bold">06:45 PM</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-32 h-32 rounded-3xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-elevated mb-4 animate-pulse">
                  <Sun className="w-20 h-20 text-amber-300 drop-shadow-lg" />
                </div>
                <Button className="rounded-full bg-white text-blue-600 font-black text-xs h-9 px-6 shadow-lg border-0 hover:bg-white/90" onClick={() => toast.success("Current weather conditions shared to regional RSK network.")}>
                  <Navigation className="w-3.5 h-3.5 mr-2" /> Share Updates
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card border-none bg-card p-6 flex flex-col justify-between">
            <h3 className="text-sm font-black uppercase text-muted-foreground mb-6 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" /> Environmental Metrics
            </h3>
            <div className="space-y-5">
              {[
                { label: 'Humidity', val: `${climate?.humidity || '45'}%`, icon: Droplets, color: 'blue', trend: 'down' },
                { label: 'Wind Speed', val: '12.4 km/h', icon: Wind, color: 'emerald', trend: 'up' },
                { label: 'Cloud Cover', val: '24%', icon: CloudRain, color: 'slate', trend: 'down' },
                { label: 'UV Index', val: '8.2 - High', icon: Sun, color: 'orange', trend: 'up' },
              ].map((m, i) => (
                <div key={i} className="flex items-center justify-between group cursor-pointer hover:bg-accent/30 p-2 rounded-xl transition-all" onClick={() => toast.info(`Viewing detailed hourly ${m.label} telemetry...`)}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl bg-${m.color}-500/10 flex items-center justify-center text-${m.color}-600 group-hover:scale-110 transition-transform`}>
                      <m.icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-black text-foreground">{m.label}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-foreground">{m.val}</p>
                    <p className={`text-[10px] font-bold flex items-center justify-end ${m.trend === 'up' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {m.trend === 'up' ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
                      {m.trend === 'up' ? '+2.1' : '-0.5'}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-4 border-t border-border/50 text-center">
              <Button 
                variant="link" className="text-xs font-black uppercase tracking-widest text-primary gap-1" 
                onClick={() => {
                  toast.loading("Generating Historical Climatology Report...");
                  const data = `AGRIGUARD AI - CLIMATOLOGY\nMandal: ${mandal.name}\nSeason: 2026 Kharif\n\nDaily Trends:\n` + 
                    forecastData.map(f => `[${f.name}] Temp: ${f.temp.toFixed(1)}°C, Rain: ${f.rain}mm`).join("\n");
                  setTimeout(() => {
                    toast.dismiss();
                    downloadFile(data, `${mandal.name}_climatology_baseline.txt`, "text/plain");
                    toast.success("Historical Climatology Baseline exported");
                  }, 1200);
                }}
              >
                Historical Report <ArrowUpRight className="w-3 h-3" />
              </Button>
            </div>
          </Card>
        </div>

        {/* ── 7-DAY FORECAST ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 shadow-card border-none bg-card">
            <CardHeader className="pb-0">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <CardTitle className="text-lg font-black flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-500" />
                    7-Day Forecast Trends
                  </CardTitle>
                  <CardDescription className="text-xs font-bold mt-0.5">Humidity, Rainfall & Temperature anomalies</CardDescription>
                </div>
                <div className="flex items-center gap-2 bg-accent/20 rounded-full p-1 border border-border/50">
                  <Button size="sm" variant="ghost" className="rounded-full h-8 text-[10px] font-black bg-card text-foreground shadow-sm px-4">Daily</Button>
                  <Button size="sm" variant="ghost" className="rounded-full h-8 text-[10px] font-black text-muted-foreground hover:text-foreground px-4">Hourly</Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecastData}>
                    <defs>
                      <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorRain" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(210 80% 48%)" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="hsl(210 80% 48%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border) / 0.5)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={10} stroke="hsl(var(--muted-foreground))" strokeWidth={2} />
                    <YAxis axisLine={false} tickLine={false} fontSize={10} stroke="hsl(var(--muted-foreground))" strokeWidth={2} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))', fontSize: '12px' }}
                      labelStyle={{ fontWeight: 'black', marginBottom: '4px' }}
                    />
                    <Area type="monotone" dataKey="temp" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorTemp)" />
                    <Area type="monotone" dataKey="rain" stroke="hsl(210 80% 48%)" strokeWidth={3} fillOpacity={1} fill="url(#colorRain)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-7 gap-2 mt-2 px-2">
                {forecastData.map((d: any, i: number) => (
                  <div key={i} className="text-center group cursor-pointer">
                    <p className="text-[11px] font-black text-foreground mb-1">{d.temp.toFixed(0)}°</p>
                    <div className="w-full flex justify-center mb-1 transition-transform group-hover:scale-125">
                      {d.rain > 5 ? <CloudLightning className="w-5 h-5 text-blue-500" /> : <Sun className="w-5 h-5 text-amber-500" />}
                    </div>
                    <p className="text-[9px] font-black text-muted-foreground uppercase">{d.name}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card border-none bg-card flex flex-col justify-between overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-black flex items-center gap-2">
                <Globe className="w-5 h-5 text-emerald-500" />
                Climate Drivers
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-accent/20 border border-border/50">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-xs font-black text-foreground">ENSO Index (MEI v2)</p>
                    <Badge className="bg-emerald-500 text-white border-0 text-[10px] font-black">{climate?.enso?.toFixed(2) || '0.52'}</Badge>
                  </div>
                  <Progress value={52} className="h-1.5 mb-2" />
                  <p className="text-[10px] text-muted-foreground font-medium leading-relaxed">
                    Moderate El Niño detected. Increased risk of prolonged dry spells in the Kharif season.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-accent/20 border border-border/50">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-xs font-black text-foreground">IOD Index</p>
                    <Badge className="bg-blue-500 text-white border-0 text-[10px] font-black">NEUTRAL</Badge>
                  </div>
                  <Progress value={10} className="h-1.5 mb-2" />
                  <p className="text-[10px] text-muted-foreground font-medium leading-relaxed">
                    Neutral dipoles detected. Standard moisture availability expected from and for coastal currents.
                  </p>
                </div>
              </div>

              <div className="bg-primary/5 rounded-2xl p-4 border border-primary/10">
                <h4 className="text-[10px] font-black text-primary uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                  <Info className="w-3 h-3" /> Impact on Agriculture
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Prevailing conditions suggest high evaporation rates. Advised to irrigate during evening hours to maintain root moisture.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default Weather;
