import { getStatusBadgeClass, getPriorityBadgeClass } from '../../utils/formatters';

export function Badge({ children, variant = 'neutral', className = '' }) {
  return <span className={`badge badge-${variant} ${className}`.trim()}>{children}</span>;
}

export function StatusBadge({ status }) {
  return <span className={getStatusBadgeClass(status)}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  return <span className={getPriorityBadgeClass(priority)}>{priority}</span>;
}
