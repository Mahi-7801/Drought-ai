import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/contexts/AuthContext';
import { 
  User, Bell, Shield, Smartphone, Globe, 
  Moon, Sun, HelpCircle, LogOut, Save,
  Zap, Info, CheckCircle2, MapPin, Mail,
  Phone, Key, Database, RefreshCw, Volume2, Languages
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Settings: React.FC = () => {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSave = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success("Settings updated successfully! / సెట్టింగ్‌లు సేవ్ చేయబడ్డాయి!");
    }, 800);
  };

  return (
    <DashboardLayout title="System Settings" titleTE="సెట్టింగ్‌లు">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* ── PROFILE SECTION ── */}
        <Card className="shadow-card border-none bg-card overflow-hidden">
          <CardHeader className="bg-accent/20 border-b border-border/50 py-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center text-primary shadow-sm border-2 border-primary/20 relative group overflow-hidden">
                <User className="w-12 h-12" />
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                  <p className="text-[10px] font-black uppercase text-white drop-shadow-md">Edit</p>
                </div>
              </div>
              <div className="text-center md:text-left flex-1">
                <h3 className="text-2xl font-black text-foreground">{user?.name}</h3>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mt-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground bg-accent/30 px-3 py-1.5 rounded-xl border border-border/50">
                    <Shield className="w-3.5 h-3.5 text-primary" /> {user?.role?.toUpperCase()}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground bg-accent/30 px-3 py-1.5 rounded-xl border border-border/50">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" /> {user?.mandal || 'Anantapur'}
                  </div>
                </div>
              </div>
              <Button variant="outline" className="rounded-xl font-bold h-10 gap-2 border-border/60 hover:bg-accent" onClick={logout}>
                <LogOut className="w-4 h-4" /> Sign Out
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-1.5">
                  <Mail className="w-3.5 h-3.5" /> Email Address
                </Label>
                <Input defaultValue={`${user?.name?.toLowerCase().replace(' ', '')}@agriguard.gov.in`} className="rounded-xl h-11 text-sm font-bold border-border/50 focus:ring-1 focus:ring-primary" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-1.5">
                  <Phone className="w-3.5 h-3.5" /> Mobile Number
                </Label>
                <div className="flex items-center gap-2">
                  <Input defaultValue="+91 98XXX XXX01" className="rounded-xl h-11 text-sm font-bold border-border/50 focus:ring-1 focus:ring-primary flex-1" />
                  <Button variant="ghost" size="sm" className="h-11 rounded-xl text-[10px] font-black text-primary px-4 bg-primary/5 hover:bg-primary/10">VERIFY</Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── PREFERENCES ── */}
        <Card className="shadow-card border-none bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-black flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" /> System Preferences
            </CardTitle>
            <CardDescription className="text-xs font-bold mt-0.5">Customize your regional dashboard experience</CardDescription>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            {[
              { label: 'Real-time Push Notifications', desc: 'Receive drought alerts on your browser immediately.', icon: Bell, checked: true },
              { label: 'Automatic Language Support (Telugu)', desc: 'Automatically show Telugu translations for advisories.', icon: Globe, checked: true },
              { label: 'Data Conservation Mode', desc: 'Load low-resolution satellite imagery to save data usage.', icon: Database, checked: false },
              { label: 'Dark Interface Mode', desc: 'Toggle between light and dark UI themes.', icon: Moon, checked: true },
            ].map((p, i) => (
              <div key={i} className="flex items-center justify-between group cursor-pointer p-2 rounded-xl hover:bg-accent/20 transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-all">
                    <p.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-foreground">{p.label}</h4>
                    <p className="text-[11px] font-medium text-muted-foreground max-w-sm">{p.desc}</p>
                  </div>
                </div>
                <Switch defaultChecked={p.checked} />
              </div>
            ))}
          </CardContent>
          <div className="p-6 bg-accent/10 border-t border-border/50 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[11px] font-black text-muted-foreground uppercase opacity-70">
              <RefreshCw className="w-3.5 h-3.5" /> Last Auto-sync: 2m ago
            </div>
            <Button className="rounded-2xl bg-primary text-white font-black px-8 h-12 shadow-glow-green border-0" onClick={handleSave} disabled={loading}>
              {loading ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          </div>
        </Card>



      </div>
    </DashboardLayout>
  );
};

export default Settings;
