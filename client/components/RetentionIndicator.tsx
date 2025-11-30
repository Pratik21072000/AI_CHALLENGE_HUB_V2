import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Clock, Archive } from 'lucide-react';

interface RetentionIndicatorProps {
  retentionUntil?: string;
  status?: string;
  className?: string;
}

export default function RetentionIndicator({ retentionUntil, status, className = "" }: RetentionIndicatorProps) {
  if (!retentionUntil) return null;
  
  const retentionDate = new Date(retentionUntil);
  const now = new Date();
  const daysRemaining = Math.ceil((retentionDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  // Don't show if already expired
  if (daysRemaining <= 0) return null;
  
  // Only show for reviewed submissions
  const reviewedStatuses = ['Approved', 'Rejected', 'Needs Rework'];
  if (!status || !reviewedStatuses.includes(status)) return null;
  
  return (
    <Badge 
      variant="outline" 
      className={`text-xs border-blue-200 text-blue-700 bg-blue-50 ${className}`}
    >
      <Archive className="w-3 h-3 mr-1" />
      Retained {daysRemaining} day{daysRemaining !== 1 ? 's' : ''}
    </Badge>
  );
}
