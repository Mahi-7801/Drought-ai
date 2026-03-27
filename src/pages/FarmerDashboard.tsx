import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import SeverityBadge from '@/components/SeverityBadge';
import { useAuth } from '@/contexts/AuthContext';
import { MandalData } from '@/data/mockData';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Sprout, Droplets, Thermometer, CloudRain, Wind, 
  AlertTriangle, Calendar, Info, MapPin, Loader2,
  TrendingUp, ArrowUpRight, Activity, Zap, CheckCircle2, Store
} from 'lucide-react';
import { motion } from 'framer-motion';

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { toast } from 'sonner';
import { fetchDroughtData, fetchAlerts, fetchClimateStats } from '@/lib/api';

const FarmerDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mandal, setMandal] = useState<MandalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [climate, setClimate] = useState<any>(null);
  const [marketPrices, setMarketPrices] = useState<any[]>([]);

  const loadData = async (isFirstLoad = false) => {
    if (isFirstLoad) setLoading(true);
    try {
      const [data, alertData, climateData, marketData] = await Promise.all([
        fetchDroughtData(),
        fetchAlerts(),
        fetchClimateStats(),
        import('@/lib/api').then(m => m.fetchMarketPrices())
      ]);
      
      const userMandal = data.find(m => m.name === user?.mandal) || 
                        data.find(m => m.name === 'Anantapur') || 
                        data[0] || null;
      setMandal(userMandal);
      setAlerts(alertData.filter((a: any) => a.mandal === userMandal?.name));
      setClimate(climateData);
      setMarketPrices(marketData.slice(0, 4));
    } catch (e) {
      console.error("Dashboard refresh error:", e);
    } finally {
      if (isFirstLoad) setLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
    
    // Auto-refresh every 2 minutes (120,000ms)
    const interval = setInterval(() => {
      console.log("🔄 Auto-refreshing Farmer Dashboard data...");
      loadData(false);
    }, 120000);
    
    return () => clearInterval(interval);
  }, [user]);

  if (loading || !mandal) {
    return (
      <DashboardLayout title="Farmer Dashboard" titleTE="రైతు డాష్‌బోర్డ్">
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground animate-pulse">Fetching latest drought intelligence...</p>
        </div>
      </DashboardLayout>
    );
  }

  const isHighRisk = mandal.severity === 'severe' || mandal.severity === 'extreme';

  return (
    <DashboardLayout title="Overview" titleTE="అవలోకనం">
      <div className="space-y-6">
        
        {/* ── LIVE REPORTS TICKER ── */}
        <div className="bg-primary/10 border-y border-primary/20 overflow-hidden py-2 -mx-6 mb-6">
          <div className="flex animate-marquee whitespace-nowrap items-center gap-12">
            <div className="flex items-center gap-2">
              <Badge className="bg-primary text-white text-[10px] font-black uppercase">LIVE</Badge>
              <span className="text-xs font-bold text-foreground">Weather in {mandal.name}: {mandal.temperature.toFixed(1)}°C · {mandal.soilMoisture.toFixed(0)}% Moisture · {mandal.severity.toUpperCase()} ALERT</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px] font-black uppercase border-primary text-primary">MARKET</Badge>
              <span className="text-xs font-bold text-foreground">
                {marketPrices.length > 0 
                  ? marketPrices.map(p => `${p.commodity}: ₹${p.modal_price}`).join(' · ')
                  : "Fetching live market prices..."}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-amber-500 text-white text-[10px] font-black uppercase">ADVISORY</Badge>
              <span className="text-xs font-bold text-foreground">Emergency irrigation advised for rain-fed groundnut plots in {mandal.name} region.</span>
            </div>
            {/* Duplicate for seamless loop */}
            <div className="flex items-center gap-2">
              <Badge className="bg-primary text-white text-[10px] font-black uppercase">LIVE</Badge>
              <span className="text-xs font-bold text-foreground">Weather in {mandal.name}: {mandal.temperature.toFixed(1)}°C · {mandal.soilMoisture.toFixed(0)}% Moisture · {mandal.severity.toUpperCase()} ALERT</span>
            </div>
          </div>
        </div>
        
        {/* ── TOP HIGHLIGHTS ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-card border-none bg-gradient-to-br from-card to-accent/30 overflow-hidden relative group transition-all duration-300 hover:shadow-elevated">
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-150 duration-500" />
            <CardContent className="p-5 flex items-center gap-4 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shadow-sm">
                <MapPin className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Location</p>
                <p className="font-black text-lg leading-tight">{mandal.name}</p>
                <p className="telugu text-xs text-muted-foreground">{mandal.nameTE}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card border-none bg-gradient-to-br from-card to-accent/30 overflow-hidden relative group transition-all duration-300 hover:shadow-elevated">
            <CardContent className="p-5 flex items-center gap-4 relative z-10">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${
                isHighRisk ? 'bg-severity-extreme/10' : 'bg-severity-low/10'
              }`}>
                <Activity className={`w-6 h-6 ${isHighRisk ? 'text-severity-extreme' : 'text-severity-low'}`} />
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Agri-Guard Score</p>
                <div className="flex items-center gap-2">
                  <p className="font-black text-2xl leading-tight">{(mandal.dsi * 100).toFixed(0)}<span className="text-xs text-muted-foreground ml-0.5 font-bold">/100</span></p>
                  <SeverityBadge severity={mandal.severity} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="shadow-card border-none bg-gradient-to-br from-card to-accent/30 overflow-hidden relative group transition-all duration-300 hover:shadow-elevated cursor-pointer"
            onClick={() => {
              navigate('/satellite');
              toast.info(`Opening Real-time Satellite Moisture Hub for ${mandal.name}`);
            }}
          >
            <CardContent className="p-5 flex items-center gap-4 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center shadow-sm">
                <CloudRain className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Soil Moisture</p>
                <p className="font-black text-2xl leading-tight">{(mandal.soilMoisture * 100).toFixed(1)}%</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Badge variant="outline" className="text-[9px] py-0 h-4 border-blue-200 text-blue-600 bg-blue-50">Real-time</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card border-none bg-gradient-to-br from-card to-accent/30 overflow-hidden relative group transition-all duration-300 hover:shadow-elevated">
            <CardContent className="p-5 flex items-center gap-4 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center shadow-sm">
                <TrendingUp className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Yield Forecast</p>
                <p className="font-black text-2xl leading-tight">Provisional</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <p className="text-[10px] text-amber-600 font-bold flex items-center"><Info className="w-2.5 h-2.5 mr-0.5" /> Model estimate</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── ALERT BANNER ── */}
        {isHighRisk && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl p-4 border flex items-start gap-4 shadow-sm relative overflow-hidden ring-pulse bg-severity-extreme/5 border-severity-extreme/20`}
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 bg-severity-extreme text-white shadow-lg`}>
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-bold text-foreground flex items-center gap-2">
                  Drought Warning — Action Required
                  <Badge className="bg-severity-extreme text-white border-0 text-[10px]">CRITICAL</Badge>
                </h3>
              </div>
              <p className="text-sm text-foreground/80 mb-2">Satellite data indicates severe moisture stress in {mandal.name}. An alert has been sent to your registered phone.</p>
              <p className="telugu text-sm font-bold text-severity-extreme">{alerts[0]?.messageTE || 'వెంటనే రక్షిత చర్యలు తీసుకోండి.'}</p>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── CROP STATUS CARD ── */}
          <Card className="lg:col-span-2 shadow-card border-none bg-card overflow-hidden">
            <CardHeader className="pb-2 border-b border-border/50 bg-accent/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-black flex items-center gap-2">
                    <Sprout className="w-5 h-5 text-emerald-500" />
                    Crop Intelligence
                  </CardTitle>
                  <CardDescription className="telugu text-xs font-bold mt-0.5">మీ పంట స్థితి మరియు సలహాలు</CardDescription>
                </div>
                <Badge variant="outline" className="border-emerald-200 text-emerald-600 bg-emerald-50">
                  {mandal.crops[0]?.crop || 'Groundnut'} · Paddy · Cotton · Red Gram
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="p-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-8">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-500" /> Health Index
                    </p>
                    <p className="text-xl font-black">{(mandal.ndvi * 100).toFixed(0)}%</p>
                    <Progress value={mandal.ndvi * 100} className="h-1.5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-blue-500" /> Water Need
                    </p>
                    <p className="text-xl font-black">{isHighRisk ? 'Urgent' : 'Optimal'}</p>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= (isHighRisk ? 4 : 2) ? 'bg-blue-500' : 'bg-muted'}`} />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                      <Thermometer className="w-3 h-3 text-orange-500" /> Ground Temp
                    </p>
                    <p className="text-xl font-black">{mandal.temperature.toFixed(1)}°C</p>
                    <p className="text-[9px] text-muted-foreground font-medium flex items-center gap-1">
                      <Info className="w-2.5 h-2.5" /> High heat stress risk
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-purple-500" /> Life Stage
                    </p>
                    <p className="text-xl font-black">Pod Dev</p>
                    <p className="text-[9px] text-muted-foreground font-medium">Stage 4 of 6</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    Expert Advisories / నిపుణుల సలహాలు
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="glass rounded-2xl p-4 border border-blue-200/50 dark:border-blue-900/30 group transition-all hover:bg-blue-50/50 dark:hover:bg-blue-900/10">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                          <Droplets className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-blue-600 tracking-wider leading-none mb-1">Irrigation</p>
                          <p className="font-bold text-sm">Watering Schedule</p>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {isHighRisk 
                          ? 'Satellite analysis shows extreme dryness. Apply emergency irrigation of 35-40mm tonight to prevent permanent wilting.' 
                          : 'Standard moisture levels detected. Maintain weekly deep watering of 20mm focus on early morning hours.'}
                      </p>
                      <p className="telugu text-sm font-bold text-blue-700 dark:text-blue-400 mt-2">
                        {isHighRisk ? 'వెంటనే 40mm నీరు పెట్టండి.' : 'క్రమం తప్పకుండా నీరు పెట్టండి.'}
                      </p>
                    </div>

                    <div className="glass rounded-2xl p-4 border border-emerald-200/50 dark:border-emerald-900/30 group transition-all hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                          <Info className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-emerald-600 tracking-wider leading-none mb-1">Protection</p>
                          <p className="font-bold text-sm">Crop Safeguards</p>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Spray Potassium Silicate (2g/L) to enhance leaf drought tolerance. Consider shade nets for nursery crops if temperatures exceed 38C.
                      </p>
                      <p className="telugu text-sm font-bold text-emerald-700 dark:text-emerald-400 mt-2">
                        Potassium Silicate పిచికారీ చేయండి.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── WEATHER & CLIMATE ── */}
          <Card className="shadow-card border-none bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-black flex items-center gap-2">
                <CloudRain className="w-5 h-5 text-blue-500" />
                Climate Outlook
              </CardTitle>
              <CardDescription className="telugu text-xs font-bold">వాతావరణ సూచన</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Mini cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-muted/50 rounded-2xl p-4 border border-border/50">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Thermometer className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Temp Max</span>
                  </div>
                  <p className="text-2xl font-black">38.5<span className="text-xs text-muted-foreground font-bold">°C</span></p>
                </div>
                <div className="bg-muted/50 rounded-2xl p-4 border border-border/50">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Wind className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Wind</span>
                  </div>
                  <p className="text-2xl font-black">12.4<span className="text-xs text-muted-foreground font-bold">km/h</span></p>
                </div>
              </div>

              {/* Forecast graph */}
              <div className="space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center justify-between">
                  7–10 Day Drought Forecast <span>Probability %</span>
                </p>
                <div className="h-40 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={mandal.forecast}>
                      <defs>
                        <linearGradient id="colorProb" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border) / 0.5)" />
                      <XAxis dataKey="day" hide />
                      <YAxis hide domain={[0, 100]} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))', fontSize: '12px' }}
                        labelStyle={{ fontWeight: 'bold' }}
                      />
                      <Area 
                        type="monotone" dataKey="droughtProb" stroke="hsl(var(--primary))" 
                        strokeWidth={3} fillOpacity={1} fill="url(#colorProb)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-between px-2">
                  {mandal.forecast.map((d, i) => (
                    <div key={i} className="text-center">
                      <p className="text-[9px] font-black uppercase text-muted-foreground mb-1">{d.day}</p>
                      <div className={`w-1.5 h-1.5 rounded-full mx-auto ${d.droughtProb > 60 ? 'bg-severity-extreme' : d.droughtProb > 30 ? 'bg-severity-moderate' : 'bg-severity-low'}`} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Global Indicators */}
              <div className="space-y-3 pt-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Global Climate Drivers</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-accent/30 border border-border/50">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                      <span className="text-xs font-bold">ENSO Index</span>
                    </div>
                    <Badge variant="secondary" className="text-[10px] font-black">{climate?.enso?.toFixed(2) || '0.52'}</Badge>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-accent/30 border border-border/50">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="text-xs font-bold">IOD Status</span>
                    </div>
                    <Badge variant="secondary" className="text-[10px] font-black">Neutral</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── MARKET PRICES ── */}
        <Card className="shadow-card border-none bg-card overflow-hidden">
          <CardHeader className="bg-amber-500 py-3 border-none flex flex-row items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
                <Store className="w-6 h-6 text-white" />
              </div>
              <CardTitle className="text-lg font-black text-white">Market Intelligence / మార్కెట్ ధరలు</CardTitle>
            </div>
            <div className="flex items-center gap-2 bg-white/10 text-white rounded-full px-3 py-1 text-xs font-bold border border-white/20">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              Live - APMC Guntur
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-x divide-border">
              {marketPrices.length > 0 ? marketPrices.map((m, i) => (
                <div 
                  key={i} 
                  className="p-6 hover:bg-accent/30 transition-colors cursor-pointer group"
                  onClick={() => toast.info(`Viewing details for ${m.commodity} / ${m.commodity_te}`)}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-black text-sm">{m.commodity}</h4>
                      <p className="telugu text-xs text-muted-foreground">{m.commodity_te}</p>
                    </div>
                    <div className={`p-1.5 rounded-lg ${m.trend === 'up' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>
                      <TrendingUp className={`w-4 h-4 ${m.trend === 'down' ? 'rotate-180' : ''}`} />
                    </div>
                  </div>
                  <div className="flex items-end gap-2">
                    <p className="text-2xl font-black">₹{m.modal_price.toLocaleString()}</p>
                    <p className={`text-[10px] font-bold mb-1 ${m.trend === 'up' ? 'text-emerald-600' : 'text-rose-600'}`}>{m.change_pct > 0 ? '+' : ''}{m.change_pct}%</p>
                  </div>
                  <p className="text-[10px] text-muted-foreground font-medium mt-1">per {m.unit}</p>
                </div>
              )) : (
                <div className="col-span-4 p-8 text-center text-muted-foreground animate-pulse">
                  Loading real-time market data...
                </div>
              )}
            </div>
          </CardContent>
          <div className="p-4 bg-accent/30 border-t border-border/50 text-center">
            <Button 
              variant="link" 
              className="text-primary font-black text-xs uppercase tracking-widest gap-2"
              onClick={() => {
                navigate('/market');
                toast.info("Navigating to Market Intelligence");
              }}
            >
              View All Market Prices <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </Card>

      </div>
    </DashboardLayout>
  );
};

export default FarmerDashboard;
