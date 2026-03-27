import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  Droplets, LogOut, User, Home, Sprout, Bell, Settings,
  Phone, BookOpen, CloudRain, TrendingUp, MapPin, Satellite,
  Menu, X, Shield, Store, ChevronRight, Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';


interface NavItem {
  icon: React.ElementType;
  label: string;
  labelTE: string;
  href: string;
}

const farmerNav: NavItem[] = [
  { icon: Home, label: 'Dashboard', labelTE: 'డాష్‌బోర్డ్', href: '/dashboard' },
  { icon: Sprout, label: 'My Crops', labelTE: 'నా పంటలు', href: '/crops' },
  { icon: CloudRain, label: 'Weather', labelTE: 'వాతావరణం', href: '/weather' },
  { icon: Bell, label: 'Alerts', labelTE: 'హెచ్చరికలు', href: '/alerts' },
  { icon: BookOpen, label: 'Advisory', labelTE: 'సలహాలు', href: '/advisory' },
  { icon: TrendingUp, label: 'Market', labelTE: 'మార్కెట్', href: '/market' },
  { icon: Satellite, label: 'Satellite', labelTE: 'ఉపగ్రహం', href: '/satellite' },
  { icon: Phone, label: 'Contact', labelTE: 'సంప్రదింపులు', href: '/contact' },
  { icon: Settings, label: 'Settings', labelTE: 'అమరికలు', href: '/settings' },
];

const officerNav: NavItem[] = [
  { icon: Shield, label: 'Officer Dashboard', labelTE: 'అధికారి డాష్‌బోర్డ్', href: '/officer' },
  { icon: Bell, label: 'Alerts', labelTE: 'హెచ్చరికలు', href: '/alerts' },
  { icon: Satellite, label: 'Satellite', labelTE: 'ఉపగ్రహం', href: '/satellite' },
  { icon: CloudRain, label: 'Weather', labelTE: 'వాతావరణం', href: '/weather' },
  { icon: Settings, label: 'Settings', labelTE: 'అమరికలు', href: '/settings' },
];

const rskNav: NavItem[] = [
  { icon: Store, label: 'RSK Dashboard', labelTE: 'RSK డాష్‌బోర్డ్', href: '/rsk' },
  { icon: Bell, label: 'Alerts', labelTE: 'హెచ్చరికలు', href: '/alerts' },
  { icon: BookOpen, label: 'Advisory', labelTE: 'సలహాలు', href: '/advisory' },
  { icon: Phone, label: 'Contact', labelTE: 'సంప్రదింపులు', href: '/contact' },
  { icon: Settings, label: 'Settings', labelTE: 'అమరికలు', href: '/settings' },
];

const roleConfig = {
  farmer: { nav: farmerNav, gradient: 'from-emerald-600 to-green-700', badge: 'Farmer', badgeTE: 'రైతు', badgeColor: 'bg-emerald-500/20 text-emerald-300' },
  officer: { nav: officerNav, gradient: 'from-blue-600 to-sky-700', badge: 'Officer', badgeTE: 'అధికారి', badgeColor: 'bg-blue-500/20 text-blue-300' },
  rsk: { nav: rskNav, gradient: 'from-amber-600 to-orange-700', badge: 'RSK', badgeTE: 'RSK', badgeColor: 'bg-amber-500/20 text-amber-300' },
  judge: { nav: farmerNav, gradient: 'from-violet-600 to-purple-700', badge: 'Validation Judge', badgeTE: 'న్యాయమూర్తి', badgeColor: 'bg-violet-500/20 text-violet-300' },
};

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  titleTE?: string;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, title, titleTE }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = (user?.role || 'farmer') as keyof typeof roleConfig;
  const config = roleConfig[role] || roleConfig.farmer;
  const navItems = config.nav;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={`px-5 py-5 bg-gradient-to-br ${config.gradient} flex-shrink-0`}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/20">
            <Droplets className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-black text-sm leading-tight">AgriGuard AI</p>
            <p className="text-white/60 text-[9px] uppercase tracking-widest font-bold">Govt. of AP</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/70 hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User card */}
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/15">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-bold truncate">{user?.name || 'User'}</p>
              <p className="telugu text-white/60 text-xs truncate">{user?.nameTE || ''}</p>
              {user?.mandal && (
                <div className="flex items-center gap-1 mt-0.5">
                  <MapPin className="w-2.5 h-2.5 text-white/50" />
                  <p className="text-white/50 text-[10px] truncate">{user.mandal}</p>
                </div>
              )}
            </div>
          </div>
          <div className={`mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${config.badgeColor}`}>
            {config.badge}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <button
              key={item.href}
              onClick={() => { navigate(item.href); setSidebarOpen(false); }}
              className={`flex items-center gap-3 w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              }`}
            >
              <item.icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-foreground'}`} />
              <span className="flex-1">{item.label}</span>
              {isActive && <ChevronRight className="w-3.5 h-3.5 text-primary-foreground/60" />}
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="flex-shrink-0 p-3 border-t border-border">
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-150"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout / లాగ్అవుట్</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* ── Desktop Sidebar ── */}
      <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 bg-card border-r border-border shadow-sm">
        <SidebarContent />
      </aside>

      {/* ── Mobile Sidebar Overlay ── */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              className="lg:hidden fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              className="lg:hidden fixed inset-y-0 left-0 w-72 bg-card border-r border-border shadow-elevated z-50 flex flex-col"
              initial={{ x: -288 }} animate={{ x: 0 }} exit={{ x: -288 }}
              transition={{ type: 'spring', stiffness: 400, damping: 40 }}
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── Main Content ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* ── Top Header ── */}
        <header className="flex-shrink-0 h-16 flex items-center gap-3 px-4 sm:px-6 bg-card border-b border-border shadow-sm">
          {/* Mobile menu toggle */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 -ml-1 rounded-xl hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Page title */}
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-bold text-foreground truncate">
              {title || `${user?.name}'s Dashboard`}
            </h1>
            {titleTE && <p className="telugu text-xs text-muted-foreground leading-none mt-0.5">{titleTE}</p>}
          </div>

            {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Notifications Bell */}
            <Button
              variant="ghost" size="icon"
              className="w-9 h-9 rounded-full bg-accent hover:bg-accent/80 relative"
              onClick={() => navigate('/alerts')}
            >
              <Bell className="w-4 h-4 text-muted-foreground" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border border-card animate-pulse" />
            </Button>

            {/* User avatar */}
            <div className="flex items-center gap-2.5">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-foreground leading-tight">{user?.name}</p>
                <p className="text-[10px] text-muted-foreground">{config.badge}</p>
              </div>
              <Button
                variant="ghost" size="icon"
                className={`w-9 h-9 rounded-full bg-gradient-to-br ${config.gradient} flex items-center justify-center hover:opacity-90 transition-opacity`}
                onClick={() => navigate('/settings')}
              >
                <User className="w-4 h-4 text-white" />
              </Button>
            </div>
          </div>
        </header>

        {/* ── Page Content ── */}
        <main className="flex-1 overflow-y-auto relative">
          <div className="max-w-7xl mx-auto p-4 sm:p-6">
            {children}
          </div>

        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
