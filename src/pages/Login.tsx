import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sprout, Shield, Store, ArrowLeft, Droplets, Loader2, Eye, EyeOff, CheckCircle, Zap } from 'lucide-react';
import { toast } from 'sonner';

const DISTRICT_MANDALS: Record<string, string[]> = {
  Anantapur: ['Anantapur', 'Dharmavaram', 'Kadiri', 'Penukonda', 'Rayadurg'],
  Kurnool: ['Kurnool', 'Dhone', 'Adoni'],
  Prakasam: ['Ongole', 'Markapur'],
  Nandyal: ['Nandyal', 'Allagadda', 'Banaganapalle'],
};

const DEPARTMENTS = [
  'Agriculture Department AP',
  'District Collector Office',
  'State Emergency Operations',
];

interface RoleConfig {
  role: UserRole;
  icon: React.ElementType;
  label: string;
  labelTE: string;
  desc: string;
  gradient: string;
  demoId: string;
  demoPass: string;
  demoLabel: string;
  accentColor: string;
}

const ROLES: RoleConfig[] = [
  {
    role: 'farmer', icon: Sprout, label: 'Farmer', labelTE: 'రైతు లాగిన్',
    desc: 'View drought alerts & crop advisories',
    gradient: 'from-emerald-500 to-green-600',
    demoId: '9999999999', demoPass: 'farmer@123', demoLabel: 'Demo Farmer',
    accentColor: 'emerald',
  },
  {
    role: 'officer', icon: Shield, label: 'Officer', labelTE: 'అధికారి లాగిన్',
    desc: 'Monitor mandals & manage alerts',
    gradient: 'from-blue-500 to-sky-600',
    demoId: 'officer001', demoPass: 'officer@123', demoLabel: 'Demo Officer',
    accentColor: 'blue',
  },
  {
    role: 'rsk', icon: Store, label: 'RSK Operator', labelTE: 'RSK లాగిన్',
    desc: 'Relay advisories & ground reporting',
    gradient: 'from-amber-500 to-orange-600',
    demoId: 'rsk001', demoPass: 'rsk@123', demoLabel: 'Demo RSK',
    accentColor: 'amber',
  },
];

const accentMap: Record<string, string> = {
  emerald: 'focus:ring-emerald-500 border-emerald-200 dark:border-emerald-800',
  blue: 'focus:ring-blue-500 border-blue-200 dark:border-blue-800',
  amber: 'focus:ring-amber-500 border-amber-200 dark:border-amber-800',
};

const Login: React.FC = () => {
  const { login, loginBackend, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname;

  const [selectedRole, setSelectedRole] = useState<RoleConfig | null>(null);
  const [isRegister, setIsRegister] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState('');
  const [mandal, setMandal] = useState('');
  const [department, setDepartment] = useState('');

  const getRoleRedirectPath = (role: UserRole) => {
    if (role === 'farmer') return from || '/dashboard';
    if (role === 'officer') return from || '/officer';
    if (role === 'rsk') return from || '/rsk';
    return '/';
  };

  const resetForm = () => {
    setId(''); setPassword(''); setName('');
    setDistrict(''); setMandal(''); setDepartment('');
    setIsRegister(false); setShowPass(false);
  };

  const autofillDemo = () => {
    if (!selectedRole) return;
    setId(selectedRole.demoId);
    setPassword(selectedRole.demoPass);
    if (selectedRole.role === 'farmer') { setDistrict('Anantapur'); setMandal('Anantapur'); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    setIsLoading(true);
    try {
      if (isRegister) {
        const result = await register(selectedRole.role, name, id, password, district, mandal, department);
        if (result.success) {
          toast.success('Registration successful! Please log in.');
          setIsRegister(false);
        } else {
          toast.error(result.error || 'Registration failed.');
        }
      } else {
        const backendOk = await loginBackend(selectedRole.role, id, password);
        if (backendOk) {
          toast.success('Welcome back! / స్వాగతం!');
          navigate(getRoleRedirectPath(selectedRole.role), { replace: true });
          return;
        }
        const demoOk = login(selectedRole.role, id, password);
        if (demoOk) {
          toast.success('Demo login successful!');
          navigate(getRoleRedirectPath(selectedRole.role), { replace: true });
          return;
        }
        toast.error('Invalid credentials. / చెల్లని ఆధారాలు.');
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex relative overflow-hidden">
      {/* Left panel — decorative */}
      <div className="hidden lg:flex lg:w-[45%] relative bg-gradient-hero overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_2px_2px,white_1px,transparent_0)] bg-[size:28px_28px]" />
        <div className="absolute top-1/4 -left-16 w-80 h-80 bg-emerald-400/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-0 w-72 h-72 bg-amber-400/15 rounded-full blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center">
              <Droplets className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-black text-base tracking-tight">AgriGuard AI</p>
              <p className="text-[10px] text-amber-300 uppercase tracking-widest font-bold">Govt of Andhra Pradesh</p>
            </div>
          </div>

          {/* Center text */}
          <div>
            <h1 className="text-4xl font-black leading-tight mb-4">
              Drought<br />Forecasting<br />
              <span className="text-amber-300">&amp; Crop Advisory</span>
            </h1>
            <p className="telugu text-lg text-white/70 mb-6">కరువు అంచనా & పంట సలహా వ్యవస్థ</p>
            <div className="space-y-3">
              {[
                'AI-powered 7–10 day drought forecasts',
                'Mandal-level DSI & severity alerts',
                'Crop-specific advisories in Telugu',
                'Automated SMS alerts to farmers',
              ].map(t => (
                <div key={t} className="flex items-center gap-3 text-sm text-white/70">
                  <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  {t}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom badge */}
          <div className="flex items-center gap-2 text-xs text-white/50">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            System Online — Real-time data active
          </div>
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center gap-3 mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-green flex items-center justify-center">
            <Droplets className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <p className="font-black text-sm">AgriGuard AI</p>
            <p className="telugu text-xs text-muted-foreground">కరువు అంచనా వ్యవస్థ</p>
          </div>
        </div>

        <div className="w-full max-w-md">
          <AnimatePresence mode="wait">
            {!selectedRole ? (
              /* ── Role Selection ── */
              <motion.div key="role-select" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
                <div className="mb-8">
                  <h2 className="text-2xl font-black text-foreground tracking-tight">Welcome back</h2>
                  <p className="text-muted-foreground text-sm mt-1">Select your role to continue</p>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {ROLES.map((r, i) => (
                    <motion.button
                      key={r.role}
                      initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.07 }}
                      onClick={() => setSelectedRole(r)}
                      className="flex items-center gap-4 w-full text-left bg-card border border-border rounded-2xl p-4 hover:border-primary/40 hover:shadow-card transition-all duration-200 group"
                    >
                      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${r.gradient} flex items-center justify-center flex-shrink-0 shadow-md group-hover:scale-105 transition-transform`}>
                        <r.icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-foreground text-sm">{r.label}</p>
                        <p className="telugu text-xs text-muted-foreground">{r.labelTE}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{r.desc}</p>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-muted-foreground rotate-180 group-hover:translate-x-1 transition-transform" />
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ) : (
              /* ── Login / Register Form ── */
              <motion.div key="login-form" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
                {/* Back button */}
                <button
                  onClick={() => { setSelectedRole(null); resetForm(); }}
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-sm mb-6 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" /> All roles
                </button>

                {/* Role header */}
                <div className="flex items-center gap-4 mb-7">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${selectedRole.gradient} flex items-center justify-center shadow-lg`}>
                    <selectedRole.icon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-foreground tracking-tight">
                      {isRegister ? `Register as` : `${selectedRole.label} Login`}
                      {isRegister && <span className={`ml-2 text-gradient-green`}>{selectedRole.label}</span>}
                    </h2>
                    <p className="telugu text-sm text-muted-foreground">{selectedRole.labelTE}</p>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Full Name — register only */}
                  {isRegister && (
                    <div>
                      <Label className="text-xs font-semibold text-foreground">Full Name / పూర్తి పేరు</Label>
                      <Input
                        value={name} onChange={e => setName(e.target.value)}
                        placeholder="Enter your full name" className="mt-1.5 rounded-xl" required
                      />
                    </div>
                  )}

                  {/* District + Mandal — farmer/rsk on register */}
                  {isRegister && (selectedRole.role === 'farmer' || selectedRole.role === 'rsk') && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold text-foreground">District</Label>
                        <Select value={district} onValueChange={v => { setDistrict(v); setMandal(''); }} required>
                          <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue placeholder="Select district" /></SelectTrigger>
                          <SelectContent>{Object.keys(DISTRICT_MANDALS).map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-foreground">Mandal</Label>
                        <Select value={mandal} onValueChange={setMandal} disabled={!district} required>
                          <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue placeholder="Select mandal" /></SelectTrigger>
                          <SelectContent>{(district ? DISTRICT_MANDALS[district] : []).map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  {/* Department — officer register */}
                  {isRegister && selectedRole.role === 'officer' && (
                    <div>
                      <Label className="text-xs font-semibold text-foreground">Department</Label>
                      <Select value={department} onValueChange={setDepartment} required>
                        <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue placeholder="Select department" /></SelectTrigger>
                        <SelectContent>{DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* ID */}
                  <div>
                    <Label className="text-xs font-semibold text-foreground">
                      {selectedRole.role === 'farmer' ? 'Phone Number / ఫోన్ నంబరు' :
                       selectedRole.role === 'officer' ? 'Employee ID / ఉద్యోగి ID' : 'Operator ID'}
                    </Label>
                    <Input
                      value={id} onChange={e => setId(e.target.value)}
                      placeholder={selectedRole.role === 'farmer' ? '10-digit phone number' : `e.g. ${selectedRole.demoId}`}
                      className="mt-1.5 rounded-xl" required
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <Label className="text-xs font-semibold text-foreground">Password / పాస్‌వర్డ్</Label>
                    <div className="relative mt-1.5">
                      <Input
                        type={showPass ? 'text' : 'password'}
                        value={password} onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••" className="rounded-xl pr-10" required
                      />
                      <button
                        type="button" tabIndex={-1}
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Submit */}
                  <Button
                    type="submit"
                    className={`w-full rounded-xl font-semibold py-5 bg-gradient-to-r ${selectedRole.gradient} text-white border-0 hover:opacity-90 transition-opacity`}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Please wait...</>
                    ) : (
                      isRegister ? 'Create Account' : `Login as ${selectedRole.label}`
                    )}
                  </Button>

                  {/* Register toggle — farmer only */}
                  {selectedRole.role === 'farmer' && (
                    <p className="text-center text-xs text-muted-foreground">
                      {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
                      <button type="button" onClick={() => setIsRegister(!isRegister)} className="text-primary font-semibold hover:underline">
                        {isRegister ? 'Login here' : 'Register here'}
                      </button>
                    </p>
                  )}

                  {/* Demo credentials */}
                  {!isRegister && (
                    <div className="rounded-xl bg-muted/60 border border-border p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Zap className="w-3.5 h-3.5 text-amber-500" />
                          <p className="text-xs font-bold text-foreground">{selectedRole.demoLabel} — Quick Demo</p>
                        </div>
                        <button
                          type="button" onClick={autofillDemo}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          ⚡ Autofill
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-background rounded-lg px-2.5 py-1.5">
                          <p className="text-muted-foreground text-[10px] font-medium mb-0.5">ID</p>
                          <code className="font-mono font-semibold text-foreground">{selectedRole.demoId}</code>
                        </div>
                        <div className="bg-background rounded-lg px-2.5 py-1.5">
                          <p className="text-muted-foreground text-[10px] font-medium mb-0.5">Password</p>
                          <code className="font-mono font-semibold text-foreground">{selectedRole.demoPass}</code>
                        </div>
                      </div>
                    </div>
                  )}
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom link */}
        <button
          onClick={() => navigate('/')}
          className="mt-8 flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </button>
      </div>
    </div>
  );
};

export default Login;
