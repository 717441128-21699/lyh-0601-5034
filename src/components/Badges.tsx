import type { Severity, TicketStatus } from '../../shared/types';

interface SeverityBadgeProps {
  severity: Severity;
}

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  const badgeClass = severity === 'high' 
    ? 'badge-high' 
    : severity === 'medium' 
      ? 'badge-medium' 
      : 'badge-low';
  
  const label = severity === 'high' ? '高危' : severity === 'medium' ? '中危' : '低危';

  return (
    <span className={badgeClass}>
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
        severity === 'high' ? 'bg-red-500 animate-pulse' : 
        severity === 'medium' ? 'bg-amber-500' : 'bg-green-500'
      }`} />
      {label}
    </span>
  );
}

interface StatusBadgeProps {
  status: TicketStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const badgeMap: Record<TicketStatus, { class: string; label: string }> = {
    pending: { class: 'badge-pending', label: '待处理' },
    processing: { class: 'badge-processing', label: '处理中' },
    rechecking: { class: 'badge-processing', label: '复检中' },
    closed: { class: 'badge-closed', label: '已关闭' },
    rejected: { class: 'badge-high', label: '已退回' },
  };

  const config = badgeMap[status] || badgeMap.pending;

  return (
    <span className={config.class}>
      {config.label}
    </span>
  );
}
