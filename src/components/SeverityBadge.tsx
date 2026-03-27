import React from 'react';
import { SeverityLevel } from '@/data/mockData';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const config: Record<SeverityLevel, { label: string; labelTE: string; className: string }> = {
  low: { label: 'Low', labelTE: 'తక్కువ', className: 'bg-severity-low text-primary-foreground' },
  moderate: { label: 'Moderate', labelTE: 'మితమైన', className: 'bg-severity-moderate text-foreground' },
  severe: { label: 'Severe', labelTE: 'తీవ్రమైన', className: 'bg-severity-severe text-primary-foreground' },
  extreme: { label: 'Extreme', labelTE: 'అత్యంత', className: 'bg-severity-extreme text-primary-foreground' },
};

const SeverityBadge: React.FC<{ severity: SeverityLevel; showTelugu?: boolean }> = ({ severity, showTelugu = false }) => {
  const c = config[severity];
  return (
    <Badge className={cn('font-semibold border-0', c.className)}>
      {c.label}{showTelugu && <span className="telugu ml-1">({c.labelTE})</span>}
    </Badge>
  );
};

export default SeverityBadge;
