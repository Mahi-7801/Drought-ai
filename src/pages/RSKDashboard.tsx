import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import SeverityBadge from '@/components/SeverityBadge';
import { useAuth } from '@/contexts/AuthContext';
import { MandalData } from '@/data/mockData';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, Send, Plus, CloudRain, Users, MapPin, 
  Loader2, Info, CheckCircle2, AlertTriangle, 
  Search, Filter, ChevronRight, LayoutDashboard,
  MessageSquare, History, PhoneCall, Trash2, Edit3
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';
import { downloadFile } from '@/lib/utils';
import { fetchDroughtData, fetchAlerts, fetchClimateStats } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';

const RSKDashboard: React.FC = () => {
  const { user } = useAuth();
  const [mandal, setMandal] = useState<MandalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showReportForm, setShowReportForm] = useState(false);
  const [village, setVillage] = useState('');
  const [cropCondition, setCropCondition] = useState('');
  const [soilCondition, setSoilCondition] = useState('');
  const [alerts, setAlerts] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [notes, setNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [data, alertData] = await Promise.all([
          fetchDroughtData(),
          fetchAlerts()
        ]);
        
        const userMandal = data.find(m => m.name === user?.mandal) || 
                          data.find(m => m.name === 'Anantapur') || 
                          data[0] || null;
        setMandal(userMandal);
        setAlerts(alertData.filter((a: any) => a.mandal === userMandal?.name));
        
        // Sample reports
        setReports([
          { id: '1', village: 'Gorantla', villageTE: 'గోరంట్ల', cropCondition: 'healthy', soilCondition: 'moist', date: '2026-03-24' },
          { id: '2', village: 'Bukkapatnam', villageTE: 'బుక్కపట్నం', cropCondition: 'stressed', soilCondition: 'dry', date: '2026-03-25' },
        ]);
      } catch (e) {
        toast.error("Failed to load real-time data");
      }
      setLoading(false);
    };
    loadData();
  }, [user]);

  const submitReport = (e: React.FormEvent) => {
    e.preventDefault();
    const newReport = {
      id: Date.now().toString(),
      village,
      villageTE: village,
      cropCondition,
      soilCondition,
      date: new Date().toISOString().split('T')[0]
    };
    setReports([newReport, ...reports]);
    toast.success('Ground truth report submitted! / గ్రౌండ్ ట్రూత్ నివేదిక సమర్పించబడింది!');
    setShowReportForm(false);
    setVillage(''); setCropCondition(''); setSoilCondition(''); setNotes('');
  };

  if (loading || !mandal) {
    return (
      <DashboardLayout title="RSK Dashboard" titleTE="RSK డాష్‌బోర్డ్">
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground animate-pulse">Initializing Rythu Seva Kendram services...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Village Operations" titleTE="గ్రామ కార్యకలాపాలు">
      <div className="space-y-6">
        
        {/* ── MANDAL OVERVIEW ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-card border-none bg-gradient-to-br from-card to-accent/30 overflow-hidden relative group transition-all duration-300 hover:shadow-elevated">
            <CardContent className="p-5 flex items-center gap-4 relative z-10">
              <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm">
                <MapPin className="w-5.5 h-5.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-0.5">Assigned Mandal</p>
                <h3 className="text-xl font-black leading-none mb-1 text-foreground">{mandal.name}</h3>
                <p className="telugu text-[10px] text-muted-foreground">{mandal.nameTE}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card border-none bg-gradient-to-br from-card to-accent/30 overflow-hidden relative group transition-all duration-300 hover:shadow-elevated">
            <CardContent className="p-5 flex items-center gap-4 relative z-10">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 shadow-sm">
                <LayoutDashboard className="w-5.5 h-5.5" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">Mandal DSI</p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-black leading-none">{(mandal.dsi * 100).toFixed(0)}</p>
                  <SeverityBadge severity={mandal.severity} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card border-none bg-gradient-to-br from-card to-accent/30 overflow-hidden relative group transition-all duration-300 hover:shadow-elevated">
            <CardContent className="p-5 flex items-center gap-4 relative z-10">
              <div className="w-11 h-11 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-600 shadow-sm">
                <Users className="w-5.5 h-5.5" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-0.5">Farmers Enrolled</p>
                <h3 className="text-2xl font-black leading-none mb-1">1,482</h3>
                <p className="text-[9px] font-bold text-muted-foreground flex items-center gap-1 opacity-70">
                  <CheckCircle2 className="w-2.5 h-2.5" /> Active in database
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card border-none bg-gradient-to-br from-card to-accent/30 overflow-hidden relative group transition-all duration-300 hover:shadow-elevated">
            <CardContent className="p-5 flex items-center gap-4 relative z-10">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 shadow-sm">
                <Send className="w-5.5 h-5.5" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-0.5">SMS Status</p>
                <div className="flex items-center gap-2">
                  <h3 className="text-2xl font-black leading-none">94%</h3>
                  <Badge variant="outline" className="text-[9px] py-0 h-4 border-emerald-200 text-emerald-600 bg-emerald-50">Sent</Badge>
                </div>
                <p className="text-[9px] font-bold text-muted-foreground mt-1 tracking-tight">Latest: {alerts.filter(a => a.sent).length} advisories relayed</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── MAIN OPS AREA ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          
          <Card className="lg:col-span-3 shadow-card border-none bg-card overflow-hidden">
            <CardHeader className="bg-accent/20 border-b border-border/50 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-black flex items-center gap-2">
                  <Users className="w-4.5 h-4.5 text-primary" />
                  Village Farmers & Alert Delivery
                </CardTitle>
                <CardDescription className="text-xs font-bold mt-0.5 telugu opacity-60">రైతు జాబితా మరియు హెచ్చరిక స్థితి</CardDescription>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input 
                  className="bg-accent border border-border/50 rounded-full h-8 px-8 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-primary w-40"
                  placeholder="Search farmer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border/50 text-[10px] uppercase font-black tracking-widest bg-accent/10">
                    <TableHead className="px-6 h-12">Farmer Name</TableHead>
                    <TableHead className="px-4 h-12">Village</TableHead>
                    <TableHead className="px-4 h-12 text-center">SMS Status</TableHead>
                    <TableHead className="px-4 h-12 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { name: 'S. Chandra', id: 'F001', village: 'Gorantla', crop: 'Groundnut', status: 'delivered' },
                    { name: 'K. Venkata', id: 'F002', village: 'Bukkapatnam', crop: 'Red Gram', status: 'delivered' },
                    { name: 'M. Ramesh', id: 'F003', village: 'Tadimarri', crop: 'Cotton', status: 'pending' },
                    { name: 'G. Naidu', id: 'F004', village: 'Gorantla', crop: 'Paddy', status: 'delivered' },
                    { name: 'T. Rama', id: 'F005', village: 'Bukkapatnam', crop: 'Groundnut', status: 'failed' },
                  ].filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())).map((f, idx) => (
                    <TableRow key={idx} className="hover:bg-accent/20 border-border/50 group transition-colors">
                      <TableCell className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-muted-foreground shadow-sm">
                            <Users className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-black text-xs text-foreground">{f.name}</p>
                            <p className="text-[9px] font-bold text-muted-foreground uppercase">{f.crop}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-4">
                        <span className="text-xs font-bold text-muted-foreground">{f.village}</span>
                      </TableCell>
                      <TableCell className="px-4 py-4 text-center">
                        <div className="flex items-center justify-center">
                          {f.status === 'delivered' ? (
                            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[9px] font-black border border-emerald-200/50">
                              <CheckCircle2 className="w-2.5 h-2.5" /> DELIVERED
                            </div>
                          ) : f.status === 'pending' ? (
                            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 text-[9px] font-black border border-amber-200/50">
                              <Loader2 className="w-2.5 h-2.5 animate-spin" /> PENDING
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 text-[9px] font-black border border-rose-200/50">
                              <AlertTriangle className="w-2.5 h-2.5" /> FAILED
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-4 text-right">
                        <Button 
                          size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-primary/10 hover:text-primary"
                          onClick={() => toast.info(`Initiating Voice Call to ${f.name}...`)}
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="lg:col-span-2 space-y-6">
            {/* ── GROUND TRUTH CARD ── */}
            <Card className="shadow-card border-none bg-card overflow-hidden">
              <CardHeader className="bg-primary/10 border-b border-primary/20 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-black flex items-center gap-2">
                    <Plus className="w-4.5 h-4.5 text-primary" />
                    New Ground Report
                  </CardTitle>
                </div>
                {!showReportForm && (
                  <Button size="sm" onClick={() => setShowReportForm(true)} className="h-8 rounded-xl font-black text-[10px] bg-primary text-white">
                    Start Report
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-0">
                <AnimatePresence>
                  {showReportForm ? (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                      <form onSubmit={submitReport} className="p-5 space-y-4">
                        <div className="grid grid-cols-1 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Village Name</Label>
                            <Input 
                              value={village} onChange={e => setVillage(e.target.value)} 
                              placeholder="Name of village" className="h-9 rounded-xl text-sm font-bold border-border/50 focus:ring-1 focus:ring-primary" required 
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Crop Condition</Label>
                              <Select value={cropCondition} onValueChange={setCropCondition} required>
                                <SelectTrigger className="h-9 rounded-xl text-sm font-bold border-border/50"><SelectValue placeholder="Status" /></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                  <SelectItem value="healthy">Healthy 🟢</SelectItem>
                                  <SelectItem value="stressed">Stressed 🟡</SelectItem>
                                  <SelectItem value="critical">Critical 🔴</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Soil Moisture</Label>
                              <Select value={soilCondition} onValueChange={setSoilCondition} required>
                                <SelectTrigger className="h-9 rounded-xl text-sm font-bold border-border/50"><SelectValue placeholder="Moisture" /></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                  <SelectItem value="moist">Moist</SelectItem>
                                  <SelectItem value="dry">Dry</SelectItem>
                                  <SelectItem value="very_dry">Very Dry</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Observations</Label>
                            <Textarea 
                              value={notes} onChange={e => setNotes(e.target.value)} 
                              placeholder="Field notes..." className="rounded-xl text-sm font-medium min-h-[80px]" 
                            />
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button type="submit" size="sm" className="flex-1 rounded-xl bg-primary text-white font-black text-xs">Submit Report</Button>
                          <Button type="button" size="sm" variant="outline" onClick={() => setShowReportForm(false)} className="rounded-xl font-bold text-xs">Cancel</Button>
                        </div>
                      </form>
                    </motion.div>
                  ) : (
                    <div className="p-8 text-center bg-accent/10">
                      <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center text-muted-foreground mx-auto mb-3">
                        <FileText className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-bold text-muted-foreground">No active draft reports.</p>
                      <p className="text-[10px] text-muted-foreground mt-1 px-8">Submit weekly observations to calibrate the AI model.</p>
                    </div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>

            {/* ── RECENT LOGS ── */}
            <Card className="shadow-card border-none bg-card overflow-hidden">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-black flex items-center gap-2">
                    <History className="w-4.5 h-4.5 text-amber-500" />
                    Recent Reports
                  </CardTitle>
                </div>
                <Button 
                  variant="ghost" size="sm" className="text-[10px] font-black uppercase tracking-widest" 
                  onClick={() => {
                    const data = "Date,Village,Crop Condition,Soil Condition\n" + 
                      reports.map(r => `${r.date},${r.village},${r.cropCondition},${r.soilCondition}`).join("\n");
                    downloadFile(data, `ground_reports_archive_${mandal.name}.csv`, "text/csv");
                    toast.success(`Exporting archived ground reports for ${mandal.name}`);
                  }}
                >
                  View Archives
                </Button>
              </CardHeader>
              <CardContent className="px-0 py-2">
                <div className="space-y-1">
                  {reports.map((r, i) => (
                    <div key={r.id} className="flex items-center gap-3 px-4 py-3 hover:bg-accent/30 transition-colors border-b border-border/40 last:border-0 group">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black ${
                        r.cropCondition === 'critical' ? 'bg-rose-500/10 text-rose-600' : 'bg-emerald-500/10 text-emerald-600'
                      }`}>
                        {r.village[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-black text-foreground mb-0.5">{r.village}</p>
                        <p className="telugu text-[9px] text-muted-foreground opacity-70 leading-none">{r.villageTE}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-foreground mb-0.5 uppercase">{r.cropCondition}</p>
                        <p className="text-[9px] text-muted-foreground font-medium">{r.date}</p>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                        <button className="p-1.5 hover:bg-accent rounded-lg text-muted-foreground hover:text-foreground" onClick={(e) => { e.stopPropagation(); toast.info(`Editing report for ${r.village}...`); }}><Edit3 className="w-3.5 h-3.5" /></button>
                        <button className="p-1.5 hover:bg-rose-50 rounded-lg text-muted-foreground hover:text-rose-500" onClick={(e) => { e.stopPropagation(); toast.success(`Report for ${r.village} permanently deleted.`); }}><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                  {reports.length === 0 && (
                    <p className="p-10 text-center text-xs text-muted-foreground italic">No reports submitted yet.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

        </div>

        {/* ── BROADCAST ADVISORY ── */}
        <Card className="shadow-card border-none bg-gradient-to-r from-emerald-600 to-green-700 overflow-hidden relative group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
          <CardContent className="p-6 relative z-10 flex flex-col md:flex-row items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-xl flex-shrink-0 animate-bounce group-hover:animate-none">
              <MessageSquare className="w-8 h-8" />
            </div>
            <div className="flex-1 text-center md:text-left">
              <h3 className="text-xl font-black text-white leading-tight">Emergency Advisory Relay</h3>
              <p className="telugu text-white/80 text-sm mt-1">అత్యవసర సలహాలను పంచుకోండి</p>
              <p className="text-white/60 text-xs mt-2 max-w-xl">7–10 day AI drought forecast for {mandal.name} mandal has crossed the DSI threshold. Broadcast crop-specific advisories (Paddy, Groundnut, Red Gram, Cotton) to all 1,482 farmers in your jurisdiction via SMS.</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button 
                size="lg" className="bg-white text-emerald-700 font-black rounded-xl hover:bg-white/90 shadow-elevated border-0 px-6"
                onClick={() => toast.success(`Broadcasting Advisory SMS to all 1,482 Farmers in ${mandal.name}!`)}
              >
                <Send className="w-4 h-4 mr-2" /> Relay Now
              </Button>
              <Button 
                size="lg" variant="ghost" className="text-white font-bold hover:bg-white/10 rounded-xl"
                onClick={() => toast.info("Archive feature coming soon.")}
              >
                View Drafts
              </Button>
            </div>
          </CardContent>
        </Card>

      </div>
    </DashboardLayout>
  );
};

export default RSKDashboard;
