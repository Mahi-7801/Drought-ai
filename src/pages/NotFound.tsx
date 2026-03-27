import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  ArrowLeft, Home, Search, 
  Map, Ghost, AlertTriangle, CloudRain,
  Satellite
} from 'lucide-react';
import { motion } from 'framer-motion';

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 relative overflow-hidden">
      
      {/* ── BACKGROUND ACCENTS ── */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary/5 rounded-full -ml-48 -mt-48 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full -mr-48 -mb-48 blur-3xl pointer-events-none" />
      
      {/* ── 404 CONTENT ── */}
      <div className="relative z-10 max-w-lg w-full text-center">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8 relative"
        >
          <div className="absolute inset-0 flex items-center justify-center opacity-10 animate-pulse">
            <span className="text-[18rem] font-black text-primary tracking-tighter">404</span>
          </div>
          <div className="w-40 h-40 mx-auto rounded-3xl bg-primary/10 flex items-center justify-center text-primary shadow-elevated border-2 border-primary/20 relative animate-bounce-slow">
            <Satellite className="w-20 h-20" />
            <div className="absolute top-2 right-2 flex gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="space-y-4"
        >
          <h1 className="text-4xl font-black text-foreground tracking-tight leading-tight">Coordinates Lost.</h1>
          <p className="telugu text-xl font-bold text-muted-foreground opacity-80">ఈ పేజీ అందుబాటులో లేదు</p>
          <p className="text-sm text-muted-foreground font-medium max-w-sm mx-auto leading-relaxed">
            The satellite has failed to locate the requested data packet. This page might have been moved, deleted, or never existed in the current telemetry.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-8">
            <Button 
                onClick={() => navigate(-1)} 
                variant="outline" 
                className="w-full sm:w-auto rounded-2xl h-12 px-8 font-black text-[10px] uppercase tracking-widest border-border/60 hover:bg-accent gap-2"
            >
              <ArrowLeft className="w-4 h-4" /> Go Back
            </Button>
            <Button 
                onClick={() => navigate('/')} 
                className="w-full sm:w-auto rounded-2xl h-12 px-8 font-black text-[10px] uppercase tracking-widest bg-primary text-white shadow-glow-green border-0 gap-2"
            >
              <Home className="w-4 h-4" /> System Home
            </Button>
          </div>
        </motion.div>
      </div>

      {/* ── FOOTER DECOR ── */}
      <div className="mt-20 flex items-center gap-8 opacity-20 grayscale pointer-events-none">
        <CloudRain className="w-6 h-6" />
        <Map className="w-6 h-6" />
        <AlertTriangle className="w-6 h-6" />
        <Ghost className="w-6 h-6" />
      </div>

    </div>
  );
};

export default NotFound;
