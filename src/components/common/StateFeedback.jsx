import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function LoadingSpinner({ message = 'Loading data...' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p className="text-muted text-sm">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load the requested information.',
  onRetry,
}) {
  return (
    <div className="state-box card" role="alert">
      <div
        className="state-icon"
        style={{ background: 'var(--color-danger-soft)', color: 'var(--color-danger)' }}
      >
        <AlertCircle size={26} />
      </div>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{title}</h3>
      <p className="text-muted text-sm" style={{ maxWidth: 420 }}>
        {message}
      </p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw size={15} /> Try Again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No items found',
  message = 'There is nothing to display right now.',
  action,
}) {
  return (
    <div className="state-box card">
      <div className="state-icon">
        <Icon size={26} />
      </div>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{title}</h3>
      <p className="text-muted text-sm" style={{ maxWidth: 420 }}>
        {message}
      </p>
      {action && <div style={{ marginTop: 4 }}>{action}</div>}
    </div>
  );
}
