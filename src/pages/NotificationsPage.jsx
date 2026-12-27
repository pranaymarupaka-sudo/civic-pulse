import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  RefreshCw,
  MessageSquare,
  UserCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { Card, CardBody, Button, EmptyState, LoadingSpinner } from '../components/common';
import { timeAgo } from '../utils/formatters';

const TYPE_ICONS = {
  comment: MessageSquare,
  assignment: UserCheck,
  resolved: CheckCircle2,
  status_change: AlertCircle,
};

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    loading,
    refresh,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();
  const [filter, setFilter] = useState('all');

  const visible = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.read);
    return notifications;
  }, [notifications, filter]);

  if (loading && notifications.length === 0) {
    return <LoadingSpinner message="Loading notifications..." />;
  }

  return (
    <div className="flex-col gap-5" style={{ maxWidth: 880 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'} · Auto-refresh active
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="secondary" size="sm" onClick={refresh}>
            <RefreshCw size={14} /> Refresh
          </Button>
          {unreadCount > 0 && (
            <Button variant="primary" size="sm" onClick={markAllAsRead}>
              <CheckCheck size={14} /> Mark All Read
            </Button>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setFilter('all')}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${filter === 'unread' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setFilter('unread')}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
          message="Updates about your complaints, assignments, and comments will appear here automatically."
        />
      ) : (
        <Card>
          <CardBody style={{ padding: 0 }}>
            {visible.map((n, idx) => {
              const Icon = TYPE_ICONS[n.type] || Bell;
              return (
                <div
                  key={n.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 14,
                    padding: '16px 20px',
                    background: n.read ? 'transparent' : 'var(--color-primary-tint)',
                    borderBottom:
                      idx < visible.length - 1 ? '1px solid var(--border-color)' : 'none',
                  }}
                >
                  <div
                    className="stat-icon"
                    style={{
                      width: 38,
                      height: 38,
                      background:
                        n.type === 'resolved'
                          ? 'var(--color-success-soft)'
                          : 'var(--color-primary-soft)',
                      color:
                        n.type === 'resolved'
                          ? 'var(--color-success)'
                          : 'var(--color-primary)',
                    }}
                  >
                    <Icon size={18} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{n.title}</span>
                      {!n.read && (
                        <span className="badge badge-primary" style={{ fontSize: '0.66rem' }}>
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-secondary" style={{ marginTop: 3 }}>
                      {n.message}
                    </p>
                    <div className="flex items-center gap-4" style={{ marginTop: 8 }}>
                      <span className="text-xs text-muted">{timeAgo(n.createdAt)}</span>
                      {n.complaintId && (
                        <Link
                          to={`/complaints/${n.complaintId}`}
                          className="text-xs font-semibold"
                          style={{ color: 'var(--color-primary)' }}
                        >
                          View Complaint #{n.complaintId}
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {!n.read && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => markAsRead(n.id)}
                        aria-label="Mark as read"
                      >
                        <CheckCheck size={15} />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteNotification(n.id)}
                      aria-label="Delete notification"
                      style={{ color: 'var(--color-danger)' }}
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
