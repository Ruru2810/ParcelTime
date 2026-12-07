import { AlertCircle, CheckCircle2, Clock, PackageCheck, Truck } from 'lucide-react';

interface StatusConfig {
  label: string;
  textClass: string;
  icon: typeof Clock;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  received: {
    label: 'Received at Gate',
    textClass: 'text-[#344054]',
    icon: Clock,
  },
  stored: {
    label: 'Ready to Schedule',
    textClass: 'text-[#2563EB]',
    icon: PackageCheck,
  },
  scheduled: {
    label: 'Scheduled',
    textClass: 'text-[#B54708]',
    icon: Clock,
  },
  out_for_delivery: {
    label: 'Out for Delivery',
    textClass: 'text-[#2563EB]',
    icon: Truck,
  },
  delivered: {
    label: 'Delivered',
    textClass: 'text-[#027A48]',
    icon: CheckCircle2,
  },
  failed: {
    label: 'Delivery Failed',
    textClass: 'text-[#B42318]',
    icon: AlertCircle,
  },
  rescheduled: {
    label: 'Rescheduled',
    textClass: 'text-[#B54708]',
    icon: Clock,
  },
  assigned: {
    label: 'Assigned',
    textClass: 'text-[#344054]',
    icon: Clock,
  },
  in_transit: {
    label: 'In Transit',
    textClass: 'text-[#2563EB]',
    icon: Truck,
  },
  completed: {
    label: 'Completed',
    textClass: 'text-[#027A48]',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    textClass: 'text-[#667085]',
    icon: AlertCircle,
  },
};

export function StatusIndicator({ status }: { status: string }) {
  const cfg = STATUS_MAP[status] || {
    label: status.replace(/_/g, ' '),
    textClass: 'text-[#344054]',
    icon: Clock,
  };
  const Icon = cfg.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${cfg.textClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
