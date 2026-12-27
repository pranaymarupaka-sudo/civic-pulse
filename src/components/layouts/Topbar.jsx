import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  Bell,
  Sun,
  Moon,
  LogOut,
  Settings,
  CheckCheck,
  WifiOff,
  ChevronDown,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { useOutsideClick } from '../../hooks/useOutsideClick';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useNotifications } from '../../context/NotificationContext';
import { ROLE_LABELS } from '../../constants';
import { getInitials, timeAgo } from '../../utils/formatters';

export function Topbar({ onMenuClick }) {
  const { user, role, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const isOnline = useOnlineStatus();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useOutsideClick(notifRef, () => setNotifOpen(false), notifOpen);
  useOutsideClick(profileRef, () => setProfileOpen(false), profileOpen);

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <>
      {!isOnline && (
        <div className="offline-banner" role="alert">
          <WifiOff size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
          You are currently offline. Some live updates may be unavailable.
        </div>
      )}
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-menu-btn"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
          <div>
            <span className="font-bold" style={{ fontSize: '0.95rem' }}>
              Smart City Operations
            </span>
            <span
              className="badge badge-primary"
              style={{ marginLeft: 10, fontSize: '0.7rem' }}
            >
              {ROLE_LABELS[role] || 'User'}
            </span>
          </div>
        </div>

        <div className="topbar-right">
          {/* Theme Toggle */}
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Notification Dropdown */}
          <div className="dropdown" ref={notifRef}>
            <button
              type="button"
              className="btn btn-ghost btn-icon notif-btn"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </button>

            {notifOpen && (
              <div className="dropdown-menu" style={{ width: 320 }}>
                <div
                  className="flex items-center justify-between"
                  style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-color)' }}
                >
                  <span className="font-bold text-sm">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={markAllAsRead}
                      style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                    >
                      <CheckCheck size={13} /> Mark all read
                    </button>
                  )}
                </div>

                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                  {notifications.length === 0 ? (
                    <div className="text-muted text-sm" style={{ padding: 20, textAlign: 'center' }}>
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.slice(0, 6).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        className="dropdown-item"
                        style={{
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: 2,
                          background: n.read ? 'transparent' : 'var(--color-primary-tint)',
                          borderBottom: '1px solid var(--border-color)',
                        }}
                        onClick={() => {
                          if (!n.read) markAsRead(n.id);
                          setNotifOpen(false);
                          if (n.complaintId) navigate(`/complaints/${n.complaintId}`);
                        }}
                      >
                        <div className="flex items-center justify-between w-full gap-2">
                          <span className="font-semibold text-xs truncate">{n.title}</span>
                          {!n.read && (
                            <span
                              style={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                background: 'var(--color-primary)',
                                flexShrink: 0,
                              }}
                            />
                          )}
                        </div>
                        <span className="text-xs text-secondary" style={{ lineHeight: 1.35 }}>
                          {n.message}
                        </span>
                        <span className="text-xs text-muted">{timeAgo(n.createdAt)}</span>
                      </button>
                    ))
                  )}
                </div>

                <div style={{ padding: 8, textAlign: 'center', borderTop: '1px solid var(--border-color)' }}>
                  <Link
                    to="/notifications"
                    className="text-xs font-semibold"
                    style={{ color: 'var(--color-primary)' }}
                    onClick={() => setNotifOpen(false)}
                  >
                    View all notifications →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="dropdown" ref={profileRef}>
            <button
              type="button"
              className="btn btn-ghost flex items-center gap-2"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-expanded={profileOpen}
              style={{ padding: '4px 8px' }}
            >
              <span className="avatar avatar-sm">{getInitials(user?.name)}</span>
              <span
                className="text-sm font-semibold truncate"
                style={{ maxWidth: 120 }}
              >
                {user?.name}
              </span>
              <ChevronDown size={14} className="text-muted" />
            </button>

            {profileOpen && (
              <div className="dropdown-menu">
                <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-color)' }}>
                  <div className="font-bold text-sm">{user?.name}</div>
                  <div className="text-xs text-muted truncate">{user?.email}</div>
                </div>
                <Link
                  to="/settings"
                  className="dropdown-item"
                  onClick={() => setProfileOpen(false)}
                >
                  <UserIcon size={15} /> Profile & Preferences
                </Link>
                <Link
                  to="/settings"
                  className="dropdown-item"
                  onClick={() => setProfileOpen(false)}
                >
                  <Settings size={15} /> Settings
                </Link>
                <div className="dropdown-divider" />
                <button type="button" className="dropdown-item danger" onClick={handleLogout}>
                  <LogOut size={15} /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
