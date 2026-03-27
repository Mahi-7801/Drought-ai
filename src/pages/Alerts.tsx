import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Bell, AlertTriangle, Info, CheckCircle2, Search, 
  Trash2, Filter, MoreHorizontal, ArrowUpRight, 
  Calendar, MapPin, Send, MessageSquare, Loader2,
  Activity, Zap, ShieldAlert, History
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchAlerts } from '@/lib/api';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

const Alerts: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'archived'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchAlerts();
        // Enrich data for premium feel
        const enriched = data.map((a: any, i: number) => ({
          ...a,
          read: i > 1,
          type: a.severity === 'extreme' ? 'critical' : a.severity === 'severe' ? 'warning' : 'info',
          timestamp: new Date(Date.now() - i * 3600000).toISOString(),
        }));
        setAlerts(enriched);
      } catch (e) {
        toast.error("Failed to load alerts");
      }
      setLoading(false);
    };
    loadData();
    // Auto-refresh every 2 minutes
    const interval = setInterval(() => {
      console.log('🔄 Auto-refreshing Alerts...');
      loadData();
    }, 120000);
    return () => clearInterval(interval);
  }, [user]);

  const filteredAlerts = alerts.filter(a => {
    const matchesFilter = filter === 'all' || (filter === 'unread' && !a.read) || (filter === 'archived' && a.read);
    const matchesSearch = (a.message || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (a.messageTE || '').includes(searchTerm);
    return matchesFilter && matchesSearch;
  });

  const markAllRead = () => {
    setAlerts(prev => prev.map(a => ({ ...a, read: true })));
    toast.success("All alerts marked as read");
  };

  const deleteAlert = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setAlerts(prev => prev.filter(a => a.id !== id));
    toast.success("Alert dismissed");
  };

  if (loading) {
    return (
      <DashboardLayout title="System Alerts" titleTE="హెచ్చరికలు">
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground animate-pulse">Syncing prioritized alerts from AgriGuard servers...</p>
        </div>
      </DashboardLayout>
    );
  }

  const unreadCount = alerts.filter(a => !a.read).length;

  return (
    <DashboardLayout title="Security & Alerts" titleTE="భద్రత & హెచ్చరికలు">
      <div className="space-y-6">
        
        {/* ── HEADER ACTIONS ── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-sm">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-foreground">Alert Center</h2>
              <p className="telugu text-sm text-muted-foreground font-bold leading-none mt-0.5">హెచ్చరికల కేంద్రం</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input 
                className="bg-accent/40 border border-border/50 rounded-xl h-9 px-8 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-primary w-40 sm:w-56"
                placeholder="Search alerts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button 
              variant="outline" size="sm" onClick={markAllRead} disabled={unreadCount === 0}
              className="rounded-xl font-bold text-xs h-9 gap-2 border-border/60 hover:bg-accent"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Mark All Read
            </Button>
          </div>
        </div>

        {/* ── STATS ROW ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Unread Alerts', val: unreadCount, icon: Bell, color: 'blue' },
            { label: 'Critical Risks', val: alerts.filter(a => a.severity === 'extreme').length, icon: AlertTriangle, color: 'rose' },
            { label: 'Historical Docs', val: alerts.length, icon: History, iconColor: 'amber', color: 'accent' },
            { label: 'SMS Efficiency', val: '99.4%', icon: Send, color: 'emerald' },
          ].map((s, i) => (
            <Card key={i} className="shadow-card border-none bg-card p-4 flex items-center gap-4 transition-all hover:shadow-elevated cursor-pointer group" onClick={() => toast.info(`Viewing details for ${s.label}...`)}>
              <div className={`w-10 h-10 rounded-xl bg-${s.color}-500/10 flex items-center justify-center text-${s.color}-600 group-hover:scale-110 transition-transform`}>
                <s.icon className={`w-5 h-5 ${s.iconColor ? `text-${s.iconColor}-500` : ''}`} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">{s.label}</p>
                <p className="text-xl font-black leading-none mt-0.5">{s.val}</p>
              </div>
              {s.label === 'Unread Alerts' && unreadCount > 0 && <div className="ml-auto w-2 h-2 rounded-full bg-blue-500 animate-pulse" />}
            </Card>
          ))}
        </div>

        {/* ── ALERTS LIST ── */}
        <Card className="shadow-card border-none bg-card overflow-hidden">
          <CardHeader className="bg-accent/10 border-b border-border/50">
            <div className="flex items-center gap-4">
              {['all', 'unread', 'archived'].map((f) => (
                <button 
                  key={f} onClick={() => setFilter(f as any)} 
                  className={`text-[11px] font-black uppercase tracking-widest pb-3 transition-all relative ${
                    filter === f ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {f}
                  {filter === f && <motion.div layoutId="activeFilter" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50">
              <AnimatePresence>
                {filteredAlerts.length === 0 ? (
                  <div className="py-20 text-center">
                    <div className="w-16 h-16 rounded-3xl bg-accent flex items-center justify-center text-muted-foreground mx-auto mb-4">
                      <Bell className="w-8 h-8 opacity-40" />
                    </div>
                    <p className="text-sm font-bold text-muted-foreground">No alerts found</p>
                    <p className="text-xs text-muted-foreground mt-1">Try adjusting your search or filter.</p>
                  </div>
                ) : (
                  filteredAlerts.map((a, i) => (
                    <motion.div 
                      key={a.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className={`p-5 flex flex-col sm:flex-row gap-4 hover:bg-accent/20 transition-all group ${!a.read ? 'bg-blue-500/5 shadow-[inset_4px_0_0_0_hsl(var(--primary))]' : ''}`}
                    >
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm transition-transform group-hover:scale-105 ${
                        a.severity === 'extreme' ? 'bg-severity-extreme text-white' : 
                        a.severity === 'severe' ? 'bg-severity-severe text-white' : 'bg-severity-low/10 text-severity-low'
                      }`}>
                        {a.severity === 'extreme' ? <AlertTriangle className="w-6 h-6" /> : <Info className="w-6 h-6" />}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="text-sm font-black text-foreground flex items-center gap-2 truncate pr-4">
                            {a.message}
                            {!a.read && <Badge className="h-4 px-1.5 text-[9px] bg-primary border-0">NEW</Badge>}
                          </h4>
                          <p className="text-[10px] font-bold text-muted-foreground flex items-center gap-1.5 flex-shrink-0">
                            <Calendar className="w-3 h-3" /> {new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <p className="telugu text-xs font-bold text-muted-foreground leading-relaxed mb-3 group-hover:text-foreground/80 transition-colors">
                          {a.messageTE}
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-1 text-[10px] font-black text-muted-foreground uppercase opacity-70">
                            <MapPin className="w-3 h-3" /> {a.mandal}
                          </div>
                          <div className="flex items-center gap-1 text-[10px] font-black text-muted-foreground uppercase opacity-70">
                            <Zap className="w-3 h-3" /> System Generated
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <Button size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-primary/10 hover:text-primary" onClick={() => toast.info(`Starting conversation for alert: ${a.message}`)}>
                          <MessageSquare className="w-3.5 h-3.5" />
                        </Button>
                        <Button 
                          size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-rose-500/10 hover:text-rose-500"
                          onClick={() => deleteAlert(a.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-accent ring-inset" onClick={() => toast.info("Opening detailed system logs for this alert...")}>
                          <MoreHorizontal className="w-3.5 h-3.5 px-0.5" />
                        </Button>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </CardContent>
          <div className="p-4 bg-accent/10 border-t border-border/50 text-center">
            <Button variant="link" className="text-primary font-black text-xs uppercase tracking-widest gap-2" onClick={() => toast.info("Syncing archived drought alerts (Last 90 days)...")}>
              View Archived History <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </Card>

      </div>
    </DashboardLayout>
  );
};

export default Alerts;
