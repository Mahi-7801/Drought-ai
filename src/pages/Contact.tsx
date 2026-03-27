import React from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Mail, Phone, MapPin, Send, MessageSquare, 
  HelpCircle, ExternalLink, Globe, PhoneCall,
  Clock, ShieldCheck, Zap, Info, ArrowUpRight
} from 'lucide-react';
import { toast } from 'sonner';
import { sendContactMessage } from '@/lib/api';

const Contact: React.FC = () => {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [formData, setFormData] = React.useState({
    name: '',
    email_phone: '',
    subject: '',
    message: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await sendContactMessage(formData);
      toast.success("Message received! Our team will contact you soon. / మీ సందేశం మాకు అందింది!");
      setFormData({ name: '', email_phone: '', subject: '', message: '' });
    } catch (e) {
      toast.error("Message transmission failed. Retrying...");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Support Center" titleTE="సహాయం">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* ── HEADER SECTION ── */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-primary to-emerald-800 p-8 text-white shadow-elevated">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-2xl">
            <h2 className="text-3xl font-black mb-2 tracking-tight">Need Assistance?</h2>
            <p className="telugu text-lg opacity-80 mb-4">మమ్మల్ని సంప్రదించండి</p>
            <p className="text-white/70 text-sm leading-relaxed mb-6">
              Our regional helpdesks are available 24/7 for farmers and field officers. Whether you need technical support for satellite feeds or have questions about a drought advisory, we're here to help.
            </p>
            <div className="flex gap-4">
              <div className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-xs font-bold border border-white/20">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                Live: Support Team Active
              </div>
            </div>
          </div>
          <div className="hidden lg:block absolute right-12 bottom-0 w-48 h-48 opacity-20 pointer-events-none translate-y-8">
            <HelpCircle className="w-full h-full" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          
          {/* ── CONTACT FORM ── */}
          <Card className="lg:col-span-3 shadow-card border-none bg-card overflow-hidden h-full flex flex-col">
            <CardHeader className="bg-accent/20 border-b border-border/50 py-6">
              <CardTitle className="text-lg font-black flex items-center gap-2 text-foreground">
                <MessageSquare className="w-5 h-5 text-primary" />
                Send us a Message
              </CardTitle>
              <CardDescription className="text-xs font-bold mt-0.5">Response typically within 4-6 hours</CardDescription>
            </CardHeader>
            <CardContent className="p-8">
              <form onSubmit={handleSubmit} className="space-y-6 max-w-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-1.5">Full Name</Label>
                    <Input 
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      placeholder="Enter your name" className="rounded-xl h-11 text-sm font-bold border-border/50 focus:ring-1 focus:ring-primary" required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-1.5">Email / Phone</Label>
                    <Input 
                      value={formData.email_phone}
                      onChange={e => setFormData({...formData, email_phone: e.target.value})}
                      placeholder="How should we reach you?" className="rounded-xl h-11 text-sm font-bold border-border/50 focus:ring-1 focus:ring-primary" required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-1.5">Subject</Label>
                  <Input 
                    value={formData.subject}
                    onChange={e => setFormData({...formData, subject: e.target.value})}
                    placeholder="e.g. Technical Help with Satellite Map" className="rounded-xl h-11 text-sm font-bold border-border/50 focus:ring-1 focus:ring-primary" required 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-1.5">Message / సందేశం</Label>
                  <Textarea 
                    value={formData.message}
                    onChange={e => setFormData({...formData, message: e.target.value})}
                    placeholder="Type your concerns here..." className="rounded-xl min-h-[150px] text-sm font-medium border-border/50 focus:ring-1 focus:ring-primary" required 
                  />
                </div>
                <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto px-10 h-12 rounded-2xl bg-primary text-white font-black text-xs shadow-glow-green border-0 uppercase tracking-widest">
                  {isSubmitting ? 'Sending...' : 'Send Message'} <Send className="w-4 h-4 ml-2" />
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* ── CONTACT INFO ── */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="shadow-card border-none bg-card p-6 h-full flex flex-col justify-between">
              <h3 className="text-sm font-black uppercase text-muted-foreground mb-6 flex items-center gap-2">
                <Info className="w-4 h-4 text-primary" /> Regional Offices
              </h3>
              <div className="space-y-8">
                {[
                  { label: 'Headquarters', val: 'Collectorate Complex, Anantapur, AP', icon: MapPin, color: 'primary' },
                  { label: 'Technical Center', val: 'Agri-Guard Cloud Data Lab, Guntur', icon: Zap, color: 'amber' },
                  { label: 'Drought Hotline', val: '+91 1800-425-4444 (Toll-Free)', icon: PhoneCall, color: 'emerald' },
                  { label: 'Email Support', val: 'sos@agriguard.ap.gov.in', icon: Mail, color: 'blue' },
                ].map((m, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className={`w-11 h-11 rounded-2xl bg-${m.color === 'primary' ? 'primary' : m.color + '-500'}/10 flex items-center justify-center text-${m.color === 'primary' ? 'primary' : m.color + '-600'} flex-shrink-0 shadow-sm`}>
                      <m.icon className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-0.5 opacity-60">{m.label}</p>
                      <p className="text-sm font-black text-foreground leading-snug">{m.val}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 pt-6 border-t border-border/50">
                <div className="p-5 rounded-2xl bg-accent/20 border border-border/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Operational Hours</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-muted-foreground mb-1">
                    <span>Mon - Fri</span>
                    <span className="text-foreground">09:00 AM - 06:00 PM</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-muted-foreground italic">
                    <span>Sat - Sun</span>
                    <span className="text-foreground italic">Emergency Only</span>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="shadow-card border-none bg-gradient-to-br from-card to-accent/30 p-6 flex flex-col overflow-hidden relative group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-8 -mt-8" />
              <div className="flex items-center gap-4 relative z-10">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-sm border border-primary/20">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-foreground">Government Portal</h4>
                  <p className="text-[10px] font-bold text-muted-foreground italic truncate">www.agriculture.ap.gov.in</p>
                </div>
                <Button size="icon" variant="ghost" className="w-8 h-8 rounded-full hover:bg-primary/10 ml-auto" onClick={() => {
                  toast.info("Navigating to Official Agriculture Portal...");
                  window.open("https://agriculture.ap.gov.in", "_blank");
                }}><ArrowUpRight className="w-4 h-4 text-primary" /></Button>
              </div>
            </Card>
          </div>

        </div>

      </div>
    </DashboardLayout>
  );
};

export default Contact;
