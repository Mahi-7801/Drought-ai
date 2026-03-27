import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  History, Calendar, Info, CheckCircle2, Search, 
  Trash2, Filter, MoreHorizontal, ArrowUpRight, 
  ArrowRight, PhoneCall, Volume2, Bookmark, Download, Loader2,
  ShieldAlert, Sprout, GraduationCap, MessageSquare, Droplets, BookOpen
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

import { fetchCombinedAnalysis, CombinedAnalysisData } from '@/lib/api';
import { toast } from 'sonner';
import { downloadFile } from '@/lib/utils';

const Advisory: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'crop' | 'irrigation' | 'protection' | 'harvest'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [advisories, setAdvisories] = useState<any[]>([]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchCombinedAnalysis();
        // Transform the ML results into advisory cards
        const formatted = data.map((m: any, idx: number) => ({
          id: idx.toString(),
          title: `Drought Management for ${m.mandal}`,
          titleTE: `${m.mandal} కోసం కరువు నిర్వహణ సలహా`,
          type: m.dsi_score > 75 ? 'protection' : m.dsi_score > 55 ? 'irrigation' : 'crop',
          date: new Date().toISOString().split('T')[0],
          mandal: m.mandal,
          icon: m.dsi_score > 60 ? ShieldAlert : Sprout,
          color: m.dsi_score > 75 ? 'rose' : m.dsi_score > 55 ? 'amber' : 'emerald',
          summary: m.advisory || 'Continue monitoring satellite moisture levels.',
          summaryTE: m.name_te ? `${m.mandal} కోసం సాగు పద్ధతులను పర్యవేక్షించండి.` : 'సాధారణ సాగు పద్ధతులను కొనసాగించండి.'
        }));
        setAdvisories(formatted);
      } catch (e) {
        toast.error("Failed to load expert advisories");
      }
      setLoading(false);
    };
    loadData();
  }, [user]);

  if (loading) {
    return (
      <DashboardLayout title="Expert Advisories" titleTE="నిపుణుల సలహాలు">
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground animate-pulse">Consulting regional agriculture experts...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Knowledge Hub" titleTE="జ్ఞాన కేంద్రం">
      <div className="space-y-6">
        
        {/* ── HEADER SECTION ── */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-700 to-blue-900 p-8 text-white shadow-elevated">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-2xl">
            <h2 className="text-3xl font-black mb-2 tracking-tight">Expert Advisory Center</h2>
            <p className="telugu text-lg opacity-80 mb-4">నిపుణుల సలహాలు మరియు సూచనలు</p>
            <p className="text-white/70 text-sm leading-relaxed mb-6">
              Data-backed agricultural recommendations curated by PhD scientists and ground field officers based on real-time DSI scores and satellite imagery.
            </p>
            <div className="flex gap-4">
              <div className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-xs font-bold border border-white/20">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                Live: Expert Review Active
              </div>
            </div>
          </div>
          <div className="hidden lg:block absolute right-12 bottom-0 w-48 h-48 opacity-20 pointer-events-none translate-y-12">
            <GraduationCap className="w-full h-full" />
          </div>
        </div>

        {/* ── SEARCH & FILTER ── */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-accent/30 rounded-2xl p-1 border border-border/50 w-full md:w-auto overflow-x-auto no-scrollbar">
            {(['all', 'crop', 'irrigation', 'protection', 'harvest'] as const).map((f) => (
              <button 
                key={f} onClick={() => setFilter(f as any)} 
                className={`text-[10px] font-black uppercase tracking-widest px-6 h-9 transition-all rounded-xl ${
                  filter === f ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              className="bg-card border border-border/50 rounded-2xl h-11 px-10 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-primary w-full md:w-64"
              placeholder="Search advisories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* ── ADVISORIES LIST ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {advisories.filter(a => {
              const matchesFilter = filter === 'all' || a.type === filter;
              const matchesSearch = a.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                    a.summary.toLowerCase().includes(searchTerm.toLowerCase());
              return matchesFilter && matchesSearch;
            }).map((a, i) => (
              <motion.div 
                key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="group relative"
              >
                <Card className="shadow-card border-none bg-card overflow-hidden h-full flex flex-col group-hover:shadow-elevated transition-all">
                  <div className={`h-2 w-full bg-${a.color}-500 opacity-60 group-hover:opacity-100 transition-opacity`} />
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between mb-3 text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-black uppercase tracking-wider">{a.date}</span>
                      </div>
                      <Badge variant="outline" className={`text-[9px] font-black px-1.5 h-4 border-${a.color}-200/50 text-${a.color}-600 bg-${a.color}-500/5`}>
                        {a.type.toUpperCase()}
                      </Badge>
                    </div>
                    <CardTitle 
                      className="text-base font-black leading-snug group-hover:text-primary transition-colors cursor-pointer" 
                      onClick={() => {
                        toast.info(`Full Report: ${a.title}`);
                        navigate(`/satellite?mandal=${a.mandal}`);
                      }}
                    >
                      {a.title}
                    </CardTitle>
                    <p className="telugu text-sm font-bold text-muted-foreground mt-1 opacity-70">
                      {a.titleTE}
                    </p>
                  </CardHeader>
                  <CardContent className="flex-1 pb-6">
                    <div className={`p-4 rounded-2xl bg-${a.color}-500/5 border border-${a.color}-200/20 mb-4 h-full min-h-[100px]`}>
                      <a.icon className={`w-5 h-5 text-${a.color}-600 mb-2 opacity-60`} />
                      <p className="text-xs text-muted-foreground leading-relaxed italic line-clamp-3">
                        "{a.summary}"
                      </p>
                      <p className="telugu text-xs font-bold text-foreground mt-2 line-clamp-2">
                        {a.summaryTE}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between pt-2">
                      <div className="flex -space-x-2">
                        {[1, 2, 3].map(j => (
                          <div key={j} className="w-6 h-6 rounded-full bg-accent border-2 border-card flex items-center justify-center text-[10px] font-black">
                            {String.fromCharCode(64 + j)}
                          </div>
                        ))}
                        <div className="w-6 h-6 rounded-full bg-primary/10 border-2 border-card flex items-center justify-center text-[8px] font-black text-primary">
                          +5
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="w-8 h-8 rounded-full hover:bg-primary/10 hover:text-primary"
                          onClick={() => {
                            window.speechSynthesis.cancel();
                            const utt = new SpeechSynthesisUtterance(a.summary);
                            utt.lang = 'en-US';
                            window.speechSynthesis.speak(utt);
                            toast.info("Reading advisory summary...");
                          }}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-amber-500/10 hover:text-amber-600" onClick={() => toast.success("Advisory bookmarked!")}><Bookmark className="w-3.5 h-3.5" /></Button>
                        <Button 
                          size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-blue-500/10 hover:text-blue-600" 
                          onClick={(e) => {
                            e.stopPropagation();
                            const advisoryText = `AGRIGUARD AI - EXPERT ADVISORY\nTitle: ${a.title}\nDate: ${a.date}\n\nSummary: ${a.summary}`;
                            downloadFile(advisoryText, `advisory_${a.mandal}.txt`, "text/plain");
                            toast.success("Advisory downloaded for offline view");
                          }}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>

                  <Button 
                    variant="ghost" 
                    className="w-full border-t border-border/50 rounded-none h-12 text-xs font-black uppercase tracking-widest gap-2 text-muted-foreground hover:bg-primary/5 hover:text-primary" 
                    onClick={() => navigate(`/satellite?mandal=${a.mandal}`)}
                  >
                    Deep Analysis <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
          {advisories.length === 0 && !loading && (
            <div className="col-span-full py-20 text-center">
              <Search className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-muted-foreground font-bold">No advisories found.</p>
            </div>
          )}
        </div>

        {/* ── QUICK CONTACT ── */}
        <Card className="shadow-card border-none bg-card overflow-hidden">
          <CardContent className="p-0 flex flex-col md:flex-row items-stretch">
            <div className="p-8 md:w-2/3 bg-accent/20">
              <h3 className="text-xl font-black mb-1">Direct Scientist Access</h3>
              <p className="telugu text-lg opacity-60 mb-4 font-bold">శాస్త్రవేత్తలతో నేరుగా చర్చించండి</p>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-lg">
                Need specific help with your soil results? Book a 5-minute video consultation with a regional dryland agriculture specialist. Available daily from 4 PM to 6 PM.
              </p>
              <div className="flex flex-wrap gap-4 mt-8">
                <button className="rounded-2xl bg-primary text-white font-black px-6 h-12 shadow-glow-green border-0 flex items-center justify-center hover:bg-primary/90 transition-all" onClick={() => toast.info("Consultation booking is coming soon!")}>
                  <PhoneCall className="w-4.5 h-4.5 mr-2" /> Book Consultation
                </button>
                <button className="rounded-2xl border border-border/60 bg-transparent hover:bg-accent h-12 font-bold px-8 flex items-center justify-center transition-all" onClick={() => toast.info("Live chat starting...")}>
                  <MessageSquare className="w-4.5 h-4.5 mr-2" /> Live Chat
                </button>
              </div>
            </div>
            <div className="p-8 md:w-1/3 bg-primary/5 flex flex-col justify-center border-l border-border/50">
              <h4 className="text-[11px] font-black uppercase tracking-widest text-muted-foreground mb-4">Top Guides</h4>
              <div className="space-y-4">
                {[
                  { title: 'Mulching Techniques', time: '5m read', icon: Sprout },
                  { title: 'Drip Calibration', time: '12m video', icon: Droplets },
                  { title: 'Drought Survival 101', time: '8m read', icon: BookOpen },
                ].map((g, i) => (
                  <div key={i} className="flex items-center gap-3 group cursor-pointer" onClick={() => toast.info(`Opening educational guide: ${g.title}`)}>
                    <div className="w-9 h-9 rounded-xl bg-card border border-border/50 flex items-center justify-center text-primary shadow-sm group-hover:scale-110 transition-transform">
                      <g.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-foreground group-hover:text-primary transition-colors">{g.title}</p>
                      <p className="text-[9px] font-bold text-muted-foreground uppercase">{g.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

      </div>
    </DashboardLayout>
  );
};

export default Advisory;
