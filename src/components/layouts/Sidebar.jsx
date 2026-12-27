import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  Compass,
  MapPin,
  Bell,
  Settings,
  KanbanSquare,
  BarChart3,
  ClipboardList,
  Building2,
  X,
  LogOut,
  ShieldCheck,
  Bookmark,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../context/NotificationContext';
import { ROLE_LABELS } from '../../constants';

function getNavSections(role) {
  if (role === 'admin') {
    return [
      {
        label: 'Administration',
        items: [
          { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
          { to: '/admin/kanban', label: 'Kanban Board', icon: KanbanSquare },
          { to: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
        ],
      },
      {
        label: 'City Platform',
        items: [
          { to: '/explore', label: 'Complaint Explorer', icon: Compass },
          { to: '/map', label: 'Interactive City Map', icon: MapPin },
          { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ];
  }

  if (role === 'officer') {
    return [
      {
        label: 'Field Operations',
        items: [
          { to: '/officer/dashboard', label: 'Officer Dashboard', icon: LayoutDashboard },
          { to: '/officer/assignments', label: 'My Assignments', icon: ClipboardList },
        ],
      },
      {
        label: 'City Platform',
        items: [
          { to: '/map', label: 'City Map', icon: MapPin },
          { to: '/explore', label: 'All Complaints', icon: Compass },
          { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ];
  }

  // Citizen navigation
  return [
    {
      label: 'Citizen Portal',
      items: [
        { to: '/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
        { to: '/report', label: 'Report an Issue', icon: FilePlus2 },
        { to: '/explore', label: 'Complaint Explorer', icon: Compass },
        { to: '/map', label: 'Interactive City Map', icon: MapPin },
        { to: '/bookmarks', label: 'Saved Bookmarks', icon: Bookmark },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
        { to: '/settings', label: 'Settings', icon: Settings },
      ],
    },
  ];
}

export function Sidebar({ isOpen, onClose }) {
  const { user, role, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const sections = getNavSections(role);

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="brand-logo">
            <div className="brand-mark">
              <Building2 size={19} />
            </div>
            <span>CivicPulse</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-menu-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
            style={{ color: '#cbd5e1' }}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {sections.map((section) => (
            <div key={section.label}>
              <div className="sidebar-section-label">{section.label}</div>
              {section.items.map(({ to, label, icon: Icon, showBadge }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onClose}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={18} />
                  <span style={{ flex: 1 }}>{label}</span>
                  {showBadge && unreadCount > 0 && (
                    <span
                      className="badge"
                      style={{
                        background: 'var(--color-danger)',
                        color: '#fff',
                        fontSize: '0.7rem',
                        padding: '1px 7px',
                      }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div
            className="flex items-center gap-2 text-xs"
            style={{
              color: 'rgba(203, 213, 225, 0.8)',
              marginBottom: 10,
              padding: '6px 8px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(255,255,255,0.05)',
            }}
          >
            <ShieldCheck size={15} style={{ color: '#14b8a6', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div className="truncate font-semibold" style={{ color: '#fff' }}>
                {user?.name}
              </div>
              <div style={{ fontSize: '0.7rem', opacity: 0.75 }}>
                {ROLE_LABELS[role] || 'User'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="sidebar-link w-full"
            style={{ border: 'none', background: 'transparent', color: '#fca5a5' }}
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
