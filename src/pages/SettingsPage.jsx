import { useState, useId } from 'react';
import { Sun, Moon, Save, Bell, User, Accessibility } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader, CardBody, Button, Modal } from '../components/common';
import { ROLE_LABELS } from '../constants';

export function SettingsPage() {
  const { user, updateUserProfile } = useAuth();
  const { isDark, setTheme } = useTheme();
  const { prefs, setPrefs } = useNotifications();
  const toast = useToast();

  // Accessible unique field IDs via useId
  const nameId = useId();
  const phoneId = useId();
  const wardId = useId();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    ward: user?.ward || '',
  });
  const [saving, setSaving] = useState(false);
  const [a11yModalOpen, setA11yModalOpen] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile.name.trim()) {
      toast.error('Name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile({
        name: profile.name.trim(),
        phone: profile.phone.trim(),
        ward: profile.ward.trim(),
      });
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const togglePref = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
    toast.info('Notification preference saved.');
  };

  return (
    <div className="flex-col gap-6" style={{ maxWidth: 820 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings & Accessibility</h1>
          <p className="page-subtitle">
            Manage your profile, theme appearance, and notification preferences.
          </p>
        </div>
      </div>

      {/* Profile Editing */}
      <Card>
        <CardHeader
          title="Profile Information"
          action={<User size={17} className="text-muted" />}
        />
        <CardBody>
          <form onSubmit={handleSaveProfile} className="flex-col gap-4">
            <div className="grid-2" style={{ gap: 14 }}>
              <div className="form-group">
                <label htmlFor={nameId} className="form-label">Full Name</label>
                <input
                  id={nameId}
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Role</label>
                <input
                  type="text"
                  value={ROLE_LABELS[user?.role] || 'User'}
                  disabled
                  className="form-input"
                  style={{ opacity: 0.7 }}
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: 14 }}>
              <div className="form-group">
                <label htmlFor={phoneId} className="form-label">Phone Number</label>
                <input
                  id={phoneId}
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label htmlFor={wardId} className="form-label">Ward / Assigned Zone</label>
                <input
                  id={wardId}
                  type="text"
                  value={profile.ward}
                  onChange={(e) => setProfile((p) => ({ ...p, ward: e.target.value }))}
                  className="form-input"
                />
              </div>
            </div>

            <div>
              <Button type="submit" variant="primary" loading={saving}>
                <Save size={15} /> Save Profile Changes
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Theme Appearance */}
      <Card>
        <CardHeader
          title="Appearance"
          action={isDark ? <Moon size={17} className="text-muted" /> : <Sun size={17} className="text-muted" />}
        />
        <CardBody>
          <p className="text-sm text-secondary" style={{ marginBottom: 14 }}>
            Choose how CivicPulse looks on this device. Saved automatically in LocalStorage.
          </p>
          <div className="flex gap-3 flex-wrap">
            <Button
              variant={!isDark ? 'primary' : 'secondary'}
              onClick={() => setTheme('light')}
            >
              <Sun size={16} /> Light Mode
            </Button>
            <Button
              variant={isDark ? 'primary' : 'secondary'}
              onClick={() => setTheme('dark')}
            >
              <Moon size={16} /> Dark Mode
            </Button>
          </div>
        </CardBody>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <CardHeader
          title="Notification Preferences"
          action={<Bell size={17} className="text-muted" />}
        />
        <CardBody className="flex-col gap-4">
          {[
            { key: 'statusUpdates', label: 'Complaint status changes', desc: 'Alert when a complaint moves to In Progress or Resolved.' },
            { key: 'assignments', label: 'Officer assignments', desc: 'Notify when field officers are assigned to complaints.' },
            { key: 'comments', label: 'Community comments & replies', desc: 'Alert when someone replies to your complaint discussion.' },
            { key: 'pollingEnabled', label: 'Live background polling (15s)', desc: 'Automatically fetch fresh notifications from JSON Server.' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-sm">{item.label}</div>
                <div className="text-xs text-muted">{item.desc}</div>
              </div>
              <label className="toggle" aria-label={item.label}>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key])}
                  onChange={() => togglePref(item.key)}
                />
                <span className="toggle-slider" />
              </label>
            </div>
          ))}
        </CardBody>
      </Card>

      {/* Accessibility Info */}
      <Card>
        <CardHeader
          title="Accessibility & Keyboard Navigation"
          action={<Accessibility size={17} className="text-muted" />}
        />
        <CardBody className="flex items-center justify-between flex-wrap gap-3">
          <p className="text-sm text-secondary" style={{ maxWidth: 480 }}>
            CivicPulse includes skip links, visible focus rings, ARIA labels, Escape-to-close
            portal dialogs, and high-contrast light/dark themes.
          </p>
          <Button variant="secondary" size="sm" onClick={() => setA11yModalOpen(true)}>
            Keyboard Guide
          </Button>
        </CardBody>
      </Card>

      <Modal
        isOpen={a11yModalOpen}
        onClose={() => setA11yModalOpen(false)}
        title="Keyboard Navigation Guide"
        size="sm"
        footer={
          <Button variant="primary" onClick={() => setA11yModalOpen(false)}>
            Got it
          </Button>
        }
      >
        <ul className="flex-col gap-2 text-sm text-secondary" style={{ listStyle: 'none' }}>
          <li><strong>Tab / Shift + Tab:</strong> Move focus between interactive controls</li>
          <li><strong>Enter / Space:</strong> Activate buttons, links, and toggles</li>
          <li><strong>Escape:</strong> Close open dropdown menus and modal dialogs</li>
          <li><strong>Skip Link:</strong> Press Tab at the top of any page to jump to main content</li>
        </ul>
      </Modal>
    </div>
  );
}
