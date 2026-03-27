import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import InteractiveSeverityMap from '@/components/InteractiveSeverityMap';
import {
  Droplets, BarChart3, Bell, Sprout, Shield, Store,
  ChevronDown, ArrowRight, Satellite, Brain, MessageSquare,
  User, CheckCircle, Zap, Activity, Globe, Lock, Menu, X
} from 'lucide-react';

const features = [
  { icon: Brain, title: 'AI Drought Forecasting', titleTE: 'AI కరువు అంచనా', desc: '7–10 day drought probability forecasts at mandal level using ML models trained on ENSO, IOD, SMAP & satellite data.', color: 'from-violet-500 to-purple-600', bg: 'bg-violet-500/10' },
  { icon: BarChart3, title: 'Drought Severity Index', titleTE: 'కరువు తీవ్రత సూచిక', desc: 'Composite DSI combining soil moisture, NDVI vegetation health, rainfall deficit & temperature anomalies.', color: 'from-amber-400 to-orange-500', bg: 'bg-amber-500/10' },
  { icon: Sprout, title: 'Crop Advisory Engine', titleTE: 'పంట సలహా ఇంజిన్', desc: 'Tailored advisories for paddy, groundnut, red gram & cotton — irrigation scheduling, protective measures & harvest timing.', color: 'from-emerald-400 to-green-600', bg: 'bg-emerald-500/10' },
  { icon: Bell, title: 'Automated SMS Alerts', titleTE: 'ఆటోమేటెడ్ SMS హెచ్చరికలు', desc: 'Instant alerts in Telugu when drought probability exceeds thresholds, reaching farmers via SMS & app notifications.', color: 'from-red-400 to-rose-600', bg: 'bg-red-500/10' },
  { icon: Satellite, title: 'Satellite Intelligence', titleTE: 'ఉపగ్రహ తెలివితేటలు', desc: 'Sentinel-2, Sentinel-1 & Planet 3m weekly imagery differentiating irrigated vs rain-fed parcels within mandals.', color: 'from-cyan-400 to-blue-600', bg: 'bg-cyan-500/10' },
  { icon: MessageSquare, title: 'Decision Dashboards', titleTE: 'నిర్ణయ డాష్‌బోర్డ్‌లు', desc: 'Real-time monitoring dashboards for Agriculture Department officials with severity maps & consolidated advisories.', color: 'from-pink-400 to-fuchsia-600', bg: 'bg-pink-500/10' },
];

const stats = [
  { value: '≥60%', label: 'Hit Rate Target', labelTE: 'హిట్ రేట్ లక్ష్యం', icon: Activity },
  { value: '≤30%', label: 'False Alarm Rate', labelTE: 'తప్పు అలారం రేటు', icon: Zap },
  { value: '5+', label: 'Mandals Covered', labelTE: 'మండలాలు', icon: Globe },
  { value: '<24h', label: 'Alert Delivery', labelTE: 'హెచ్చరిక డెలివరీ', icon: Bell },
];

const portals = [
  {
    icon: Sprout, role: 'Farmer', roleTE: 'రైతు', path: '/login',
    desc: 'Drought alerts, 7-day forecasts, crop advisories & market prices',
    gradient: 'from-emerald-500 to-green-600',
    bg: 'bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-950/30 dark:to-green-950/20',
    border: 'border-emerald-200/60 dark:border-emerald-800/40',
    features: ['Personalized Dashboard', 'Telugu Language Support', 'SMS Alerts'],
  },
  {
    icon: Shield, role: 'Officer', roleTE: 'అధికారి', path: '/login',
    desc: 'Mandal monitoring, DSI severity maps, alert management & reports',
    gradient: 'from-blue-500 to-sky-600',
    bg: 'bg-gradient-to-br from-blue-50 to-sky-50 dark:from-blue-950/30 dark:to-sky-950/20',
    border: 'border-blue-200/60 dark:border-blue-800/40',
    features: ['Live Severity Map', 'Alert Broadcasting', 'Export Reports'],
  },
  {
    icon: Store, role: 'RSK Operator', roleTE: 'RSK ఆపరేటర్', path: '/login',
    desc: 'Village operations, advisory relay, ground truth reporting',
    gradient: 'from-amber-500 to-orange-600',
    bg: 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20',
    border: 'border-amber-200/60 dark:border-amber-800/40',
    features: ['Farmer List Management', 'Ground Reports', 'Advisory Relay'],
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.12, duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  }),
};

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  useEffect(() => {
    const fn = () => setIsScrolled(window.scrollY > 40);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* ── NAVBAR ── */}
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
        isScrolled
          ? 'bg-background/80 backdrop-blur-xl border-b border-border/60 py-3 shadow-sm'
          : 'bg-transparent py-5'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-green flex items-center justify-center shadow-glow-green">
              <Droplets className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className={`font-extrabold text-base tracking-tight leading-none ${isScrolled ? 'text-foreground' : 'text-white'}`}>
                AgriGuard AI
              </span>
              <p className={`text-[9px] font-bold uppercase tracking-widest mt-0.5 ${isScrolled ? 'text-amber-600' : 'text-amber-400'}`}>
                Govt of Andhra Pradesh
              </p>
            </div>
          </div>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {[['Features', 'features'], ['Live Map', 'live-map'], ['Portals', 'portals']].map(([label, id]) => (
              <button
                key={id}
                onClick={() => scrollTo(id)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  isScrolled
                    ? 'text-foreground hover:bg-accent'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => navigate('/login')}
              className="bg-gradient-green text-white shadow-glow-green border-0 rounded-full px-5 font-semibold hover:opacity-90 transition-opacity"
            >
              Login <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
            <button
              className={`md:hidden p-2 rounded-lg ${isScrolled ? 'text-foreground' : 'text-white'}`}
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-background/95 backdrop-blur-xl border-b border-border px-4 pb-4"
            >
              {[['Features', 'features'], ['Live Map', 'live-map'], ['Portals', 'portals']].map(([label, id]) => (
                <button key={id} onClick={() => scrollTo(id)} className="w-full text-left py-3 text-sm font-semibold text-foreground border-b border-border last:border-0">
                  {label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* ── HERO ── */}
      <section ref={heroRef} className="relative min-h-screen flex flex-col justify-center overflow-hidden">
        {/* Background layers */}
        <motion.div className="absolute inset-0" style={{ y: heroY }}>
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1920&q=80')] bg-cover bg-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/30" />
        </motion.div>

        {/* Decorative orbs */}
        <div className="absolute top-32 right-16 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-24 left-12 w-96 h-96 rounded-full bg-amber-500/8 blur-3xl pointer-events-none" />

        <motion.div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-24 w-full" style={{ opacity: heroOpacity }}>
          <div className="max-w-3xl">
            <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={0}>
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-semibold mb-8 border border-white/20">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                AI for Climate Resilience — Agriculture Dept. AP
              </div>
            </motion.div>

            <motion.h1
              className="text-5xl sm:text-6xl lg:text-7xl font-black text-white leading-[1.12] mb-5 tracking-tight"
              initial="hidden" animate="visible" variants={fadeUp} custom={1}
            >
              Drought<br />
              Forecast &<br />
              <span className="text-gradient-amber">Crop Advisory</span>
            </motion.h1>

            <motion.p
              className="telugu text-xl text-white/80 mb-3 font-medium"
              initial="hidden" animate="visible" variants={fadeUp} custom={2}
            >
              కరువు అంచనా & పంట సలహా వ్యవస్థ
            </motion.p>

            <motion.p
              className="text-white/70 text-lg mb-10 max-w-xl leading-relaxed"
              initial="hidden" animate="visible" variants={fadeUp} custom={3}
            >
              AI-powered 7–10 day drought probability forecasts with crop-specific advisories for Anantapur, Kurnool &amp; Prakasam districts.
            </motion.p>

            <motion.div className="flex flex-wrap gap-3" initial="hidden" animate="visible" variants={fadeUp} custom={4}>
              <Button
                size="lg"
                onClick={() => navigate('/login')}
                className="bg-gradient-green text-white border-0 shadow-glow-green rounded-xl px-7 py-6 text-base font-semibold hover:opacity-90"
              >
                Get Started <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                size="lg" variant="outline"
                onClick={() => scrollTo('features')}
                className="bg-white/8 border-white/25 text-white hover:bg-white/15 hover:text-white hover:border-white/40 backdrop-blur-sm rounded-xl px-7 py-6 text-base font-semibold"
              >
                Learn More <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </motion.div>

            {/* Trust badges */}
            <motion.div className="flex items-center gap-6 mt-10" initial="hidden" animate="visible" variants={fadeUp} custom={5}>
              {[
                { icon: Lock, label: 'Secure & Official' },
                { icon: CheckCircle, label: 'Free for Farmers' },
                { icon: Globe, label: 'Telugu Support' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-1.5 text-white/50 text-xs">
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </div>
              ))}
            </motion.div>
          </div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown className="w-7 h-7 text-white/30" />
        </motion.div>
      </section>

      {/* ── STATS BAR ── */}
      <section className="relative bg-gradient-green">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_2px_2px,white_1px,transparent_0)] bg-[size:24px_24px]" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((s, i) => (
              <motion.div
                key={s.label} className="text-center text-white"
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              >
                <s.icon className="w-5 h-5 opacity-70 mx-auto mb-2" />
                <p className="text-4xl font-black">{s.value}</p>
                <p className="text-sm font-medium opacity-80 mt-1">{s.label}</p>
                <p className="telugu text-xs opacity-50 mt-0.5">{s.labelTE}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="py-24 bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div
            className="text-center mb-14"
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wide mb-4">
              <Zap className="w-3.5 h-3.5" /> System Capabilities
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-foreground tracking-tight">
              Everything You Need to<br className="hidden sm:block" /> Combat Drought
            </h2>
            <p className="telugu text-lg text-muted-foreground mt-3">వ్యవస్థ సామర్థ్యాలు</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title} className="card-hover"
                initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              >
                <div className="bg-card rounded-2xl p-6 shadow-card border border-border h-full group hover:border-primary/30 transition-colors duration-300">
                  <div className={`w-12 h-12 rounded-2xl ${f.bg} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300`}>
                    <div className={`bg-gradient-to-br ${f.color} rounded-xl w-8 h-8 flex items-center justify-center`}>
                      <f.icon className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <h3 className="font-bold text-base text-foreground mb-1">{f.title}</h3>
                  <p className="telugu text-xs text-muted-foreground mb-3">{f.titleTE}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── LIVE MAP ── */}
      <section id="live-map" className="py-24 bg-muted/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div
            className="text-center mb-10"
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wide mb-4">
              <Activity className="w-3.5 h-3.5" />
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              Live
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-foreground tracking-tight">Live Severity Map</h2>
            <p className="telugu text-lg text-muted-foreground mt-3">ప్రత్యక్ష తీవ్రత మ్యాప్</p>
            <p className="text-sm text-muted-foreground mt-2">Click on any mandal to explore drought data in real-time</p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.7 }}
            className="rounded-3xl overflow-hidden shadow-elevated border border-border"
          >
            <InteractiveSeverityMap />
          </motion.div>
        </div>
      </section>

      {/* ── PORTALS ── */}
      <section id="portals" className="py-24 bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.div
            className="text-center mb-14"
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wide mb-4">
              <User className="w-3.5 h-3.5" /> Access Portals
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-foreground tracking-tight">Three Access Portals</h2>
            <p className="telugu text-lg text-muted-foreground mt-3">మూడు యాక్సెస్ పోర్టల్‌లు</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {portals.map((p, i) => (
              <motion.div
                key={p.role} className="card-hover cursor-pointer"
                initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.12 }}
                onClick={() => navigate('/login')}
              >
                <div className={`rounded-2xl p-6 border ${p.bg} ${p.border} shadow-card h-full flex flex-col`}>
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${p.gradient} flex items-center justify-center text-white shadow-lg mb-5`}>
                    <p.icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-0.5">{p.role}</h3>
                  <p className="telugu text-sm text-muted-foreground mb-3">{p.roleTE}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-5">{p.desc}</p>
                  <div className="mt-auto space-y-2">
                    {p.features.map(f => (
                      <div key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                        <CheckCircle className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                  <Button
                    className={`mt-5 w-full rounded-xl bg-gradient-to-r ${p.gradient} text-white border-0 font-semibold hover:opacity-90`}
                    size="sm"
                  >
                    Login as {p.role} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 bg-gradient-green relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_2px_2px,white_1px,transparent_0)] bg-[size:32px_32px]" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2" />
        <motion.div
          className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center text-white"
          initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
        >
          <h2 className="text-3xl md:text-4xl font-black mb-4 tracking-tight">Ready to protect your harvest?</h2>
          <p className="telugu text-lg opacity-80 mb-2">మీ పంటను రక్షించడానికి సిద్ధంగా ఉన్నారా?</p>
          <p className="opacity-70 text-base mb-8">Join thousands of farmers, officers & RSK operators using AI-powered drought intelligence.</p>
          <Button
            size="lg" onClick={() => navigate('/login')}
            className="bg-white text-primary font-bold rounded-xl px-8 py-6 text-base shadow-elevated hover:bg-white/90 transition-colors"
          >
            Login to Dashboard <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </motion.div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-foreground dark:bg-card text-background dark:text-foreground py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-green flex items-center justify-center">
                <Droplets className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="font-bold text-sm">AgriGuard AI — Drought Forecast System</p>
                <p className="telugu text-xs opacity-60">కరువు అంచనా & పంట సలహా వ్యవస్థ</p>
              </div>
            </div>
            <div className="text-center">
              <p className="text-xs opacity-40">Agriculture Department, Government of Andhra Pradesh</p>
              <p className="text-xs opacity-30 mt-1">PoC: Anantapur District — 5 Mandals | Kharif Season</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold opacity-70">System Live</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
