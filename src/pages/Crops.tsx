import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Sprout, Droplets, Sun, AlertTriangle, ChevronDown, 
  ChevronUp, CheckCircle2, Activity, ThermometerSun,
  LayoutDashboard, Info, Zap, ArrowUpRight, Leaf, Plus, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { fetchDroughtData } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const CROP_COLOR_MAP: Record<string, string> = {
  groundnut: 'emerald', cotton: 'amber', paddy: 'blue',
  red_gram: 'rose', 'red gram': 'rose', maize: 'yellow',
};
const CROP_ICON_MAP: Record<string, React.ElementType> = {
  groundnut: Sprout, cotton: Leaf, paddy: Droplets,
  red_gram: Leaf, 'red gram': Leaf, maize: Sprout,
};

const Crops: React.FC = () => {
  const { user } = useAuth();
  const [expandedCrop, setExpandedCrop] = useState<string | null>(null);
  const [crops, setCrops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchDroughtData();
        // Find user's mandal first, then fallback to Anantapur, then first result
        const mandal = data.find(m => m.name === user?.mandal) || 
                       data.find(m => m.name === 'Anantapur') || 
                       data[0];
        if (mandal && mandal.crops?.length > 0) {
          const mapped = mandal.crops.map((c: any) => ({
            id: c.crop.toLowerCase().replace(' ', '_'),
            name: c.crop,
            nameTE: c.cropTE,
            status: c.status,
            healthIndex: c.status === 'healthy' ? 82 : c.status === 'stressed' ? 45 : 22,
            moisture: Math.round(mandal.soilMoisture * 100),
            stage: 'Growing Season',
            stageProgress: 60,
            icon: CROP_ICON_MAP[c.crop.toLowerCase()] || Sprout,
            color: CROP_COLOR_MAP[c.crop.toLowerCase()] || 'emerald',
            description: c.advisory,
            details: [
              { icon: Droplets, label: 'Irrigation Advisory', text: c.irrigationAdvice, color: 'blue', telugu: c.irrigationAdviceTE },
              { icon: AlertTriangle, label: 'Crop Status', text: c.advisory, color: c.status === 'critical' ? 'rose' : c.status === 'stressed' ? 'amber' : 'emerald', telugu: c.advisoryTE },
              { icon: ThermometerSun, label: 'Temperature', text: `Current temp: ${mandal.temperature.toFixed(1)}°C — ${mandal.temperature > 37 ? 'High heat stress detected' : 'Within optimal range'}`, color: 'orange' },
            ]
          }));
          setCrops(mapped);
          if (mapped.length > 0) setExpandedCrop(mapped[0].id);
        }
      } catch (e) {
        console.error('Crops data fetch failed:', e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
    // Auto-refresh every 2 minutes
    const interval = setInterval(loadData, 120000);
    return () => clearInterval(interval);
  }, [user]);

  if (loading) {
    return (
      <DashboardLayout title="My Crops" titleTE="నా పంటలు">
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground animate-pulse">Fetching crop intelligence from satellite data...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Crops" titleTE="నా పంటలు">
      <div className="space-y-6">
        
        {/* ── HEADER SECTION ── */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-green p-8 text-white shadow-elevated">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-2xl">
            <h2 className="text-3xl font-black mb-2 tracking-tight">Crop Intelligence</h2>
            <p className="telugu text-lg opacity-80 mb-4">మీ పంట స్థితి మరియు సలహాలు</p>
            <p className="text-white/70 text-sm leading-relaxed mb-6">
              AI-driven monitoring of your active crops using multi-spectral satellite sensors and ground humidity probes to maximize your yield.
            </p>
            <div className="flex gap-4">
              <div className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-xs font-bold border border-white/20">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                Live Satellite Feed Active
              </div>
            </div>
          </div>
          <div className="hidden lg:block absolute right-12 bottom-0 w-48 h-48 opacity-20 pointer-events-none">
            <Sprout className="w-full h-full" />
          </div>
        </div>

        {/* ── CROPS LIST ── */}
        <div className="grid grid-cols-1 gap-6">
          {crops.map((crop) => (
            <Card 
              key={crop.id} 
              className={`shadow-card border-none bg-card overflow-hidden transition-all duration-300 ${
                expandedCrop === crop.id ? 'ring-2 ring-primary/20 bg-accent/5' : ''
              }`}
            >
              <CardContent className="p-0">
                <div 
                  className="p-6 cursor-pointer flex flex-col md:flex-row md:items-center gap-6"
                  onClick={() => setExpandedCrop(expandedCrop === crop.id ? null : crop.id)}
                >
                  <div className={`w-16 h-16 rounded-2xl bg-${crop.color}-500/10 flex items-center justify-center text-${crop.color}-600 flex-shrink-0 shadow-sm transition-transform group-hover:scale-110`}>
                    <crop.icon className="w-8 h-8" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-xl font-black text-foreground">{crop.name}</h3>
                      <p className="telugu text-sm text-muted-foreground">({crop.nameTE})</p>
                      <Badge className={
                        crop.status === 'healthy' ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'
                      }>
                        {crop.status.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground font-medium mb-3">{crop.description}</p>
                    
                    <div className="flex flex-wrap gap-4">
                      <div className="flex items-center gap-2">
                        <Activity className="w-3.5 h-3.5 text-primary" />
                        <span className="text-[10px] font-black uppercase text-muted-foreground">Health: {crop.healthIndex}%</span>
                        <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className={`h-full bg-${crop.color}-500`} style={{ width: `${crop.healthIndex}%` }} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Droplets className="w-3.5 h-3.5 text-blue-500" />
                        <span className="text-[10px] font-black uppercase text-muted-foreground">Moisture: {crop.moisture}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <LayoutDashboard className="w-3.5 h-3.5 text-purple-500" />
                        <span className="text-[10px] font-black uppercase text-muted-foreground">Stage: {crop.stage}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end md:self-center">
                    <Button variant="ghost" size="sm" className="rounded-xl font-bold gap-2 text-primary hover:bg-primary/10" onClick={(e) => { e.stopPropagation(); toast.info(`Opening historical records for ${crop.name}`); }}>
                      View Records <ArrowUpRight className="w-3.5 h-3.5" />
                    </Button>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-accent transition-transform ${expandedCrop === crop.id ? 'rotate-180' : ''}`}>
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                </div>

                <AnimatePresence>
                  {expandedCrop === crop.id && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }} 
                      animate={{ height: 'auto', opacity: 1 }} 
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-border/50 bg-accent/10"
                    >
                      <div className="p-6">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">Detailed Recommendations</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {crop.details.map((detail, idx) => (
                            <div key={idx} className="glass rounded-2xl p-4 border border-border/50 group transition-all hover:shadow-md">
                              <div className="flex items-center gap-3 mb-3">
                                <div className={`w-9 h-9 rounded-xl bg-${detail.color}-500/10 flex items-center justify-center text-${detail.color}-600 group-hover:scale-110 transition-transform`}>
                                  <detail.icon className="w-5 h-5" />
                                </div>
                                <p className="font-black text-xs text-foreground uppercase tracking-tight">{detail.label}</p>
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed">{detail.text}</p>
                              {detail.telugu && (
                                <p className="telugu text-xs font-bold text-primary mt-2">{detail.telugu}</p>
                              )}
                            </div>
                          ))}
                        </div>
                        
                        <div className="mt-6 flex items-center justify-between p-4 bg-primary/5 rounded-2xl border border-primary/10">
                          <div className="flex items-center gap-3">
                            <Info className="w-5 h-5 text-primary" />
                            <p className="text-xs font-bold text-foreground">Next Satellite Pass: Tomorrow 11:45 AM</p>
                          </div>
                          <Button size="sm" variant="outline" className="rounded-xl text-[10px] font-black uppercase h-8 hover:bg-primary/10" onClick={() => toast.success("Alert scheduled for next satellite pass")}>Set Alert</Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* ── ADD NEW ── */}
        <Button 
          variant="outline" 
          className="w-full h-16 border-dashed border-2 rounded-2xl text-muted-foreground hover:text-primary hover:border-primary/50 transition-all font-bold gap-2"
          onClick={() => toast.info("Contact your local RSK officer to add a new crop to the monitoring system.")}
        >
          <Plus className="w-5 h-5" /> Add New Crop Support
        </Button>

      </div>
    </DashboardLayout>
  );
};

export default Crops;
