import React from 'react';
import { ReportStatus } from '../../types';
import { Clock, Eye, Wrench, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';

interface StatusBadgeProps {
  status: ReportStatus;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  showIcon = true,
  className = '',
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'submitted':
        return {
          label: 'Submitted',
          bg: 'bg-slate-100 text-slate-700 border-slate-300',
          dot: 'bg-slate-500',
          icon: Clock,
          tooltip: 'Demonstration status: recorded on this device only. There is no CivicAlert database or moderation yet.',
        };
      case 'under_review':
        return {
          label: 'Under Review',
          bg: 'bg-amber-50 text-amber-800 border-amber-300',
          dot: 'bg-amber-500',
          icon: Eye,
          tooltip: 'Demonstration status only: no moderator has reviewed or verified this report.',
        };
      case 'in_progress':
        return {
          label: 'In Progress',
          bg: 'bg-blue-50 text-blue-800 border-blue-300',
          dot: 'bg-blue-500',
          icon: Wrench,
          tooltip: 'Demonstrated activity or inspection recorded on this incident.',
        };
      case 'resolved':
        return {
          label: 'Resolved',
          bg: 'bg-[#EAF7F1] text-[#087F5B] border-[#087F5B]/30',
          dot: 'bg-[#087F5B]',
          icon: CheckCircle2,
          tooltip: 'Demonstration status only: illustrative outcome, not a confirmed clearance.',
        };
      case 'rejected':
        return {
          label: 'Rejected',
          bg: 'bg-rose-50 text-rose-800 border-rose-300',
          dot: 'bg-rose-500',
          icon: XCircle,
          tooltip: 'Report does not meet environmental criteria or contains abuse.',
        };
      case 'duplicate':
        return {
          label: 'Duplicate',
          bg: 'bg-purple-50 text-purple-800 border-purple-300',
          dot: 'bg-purple-500',
          icon: AlertTriangle,
          tooltip: 'Merged with an existing incident recorded at this location.',
        };
      case 'closed_unverified':
      default:
        return {
          label: 'Closed - Unverified',
          bg: 'bg-gray-100 text-gray-700 border-gray-300',
          dot: 'bg-gray-500',
          icon: XCircle,
          tooltip: 'Insufficient evidence or location could not be confirmed.',
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-xs px-2.5 py-0.5 gap-1.5',
    md: 'text-xs md:text-sm px-3 py-1 gap-2',
    lg: 'text-sm md:text-base px-3.5 py-1.5 gap-2.5',
  };

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  return (
    <span
      className={`inline-flex items-center font-medium border rounded-full ${config.bg} ${sizeClasses[size]} ${className}`}
      title={config.tooltip}
    >
      {showIcon && <Icon className={`${iconSizes[size]} shrink-0`} />}
      <span>{config.label}</span>
    </span>
  );
};
