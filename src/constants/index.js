export const ROLES = {
  CITIZEN: 'citizen',
  ADMIN: 'admin',
  OFFICER: 'officer',
};

export const ROLE_LABELS = {
  citizen: 'Citizen',
  admin: 'Administrator',
  officer: 'Field Officer',
};

export const ROLE_HOME = {
  citizen: '/dashboard',
  admin: '/admin/dashboard',
  officer: '/officer/dashboard',
};

export const STATUSES = {
  REPORTED: 'Reported',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
};

export const STATUS_LIST = ['Reported', 'In Progress', 'Resolved'];

export const PRIORITIES = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export const PRIORITY_LIST = ['Low', 'Medium', 'High', 'Critical'];

export const PRIORITY_COLORS = {
  Low: '#64748b',
  Medium: '#d97706',
  High: '#ea580c',
  Critical: '#dc2626',
};

export const CATEGORIES = [
  { id: 'Road Damage', label: 'Road Damage', icon: 'Construction', color: '#ea580c' },
  { id: 'Garbage', label: 'Garbage', icon: 'Trash2', color: '#16a34a' },
  { id: 'Water Leakage', label: 'Water Leakage', icon: 'Droplets', color: '#2563eb' },
  { id: 'Streetlight', label: 'Streetlight', icon: 'Lightbulb', color: '#d97706' },
  { id: 'Drainage', label: 'Drainage', icon: 'Waves', color: '#0d9488' },
  { id: 'Other', label: 'Other', icon: 'AlertCircle', color: '#64748b' },
];

export const CATEGORY_LIST = CATEGORIES.map((c) => c.id);

export const CATEGORY_COLORS = CATEGORIES.reduce((acc, cat) => {
  acc[cat.id] = cat.color;
  return acc;
}, {});

export const SORT_OPTIONS = [
  { value: 'date_desc', label: 'Newest First' },
  { value: 'date_asc', label: 'Oldest First' },
  { value: 'upvotes_desc', label: 'Most Popular' },
  { value: 'priority_desc', label: 'Highest Priority' },
];

export const DEFAULT_MAP_CENTER = {
  lat: 12.9716,
  lng: 77.5946,
};

export const DRAFT_STORAGE_KEY = 'civicpulse_complaint_draft';
export const AUTH_STORAGE_KEY = 'civicpulse_auth_user';
export const THEME_STORAGE_KEY = 'civicpulse_theme';
export const PREFS_STORAGE_KEY = 'civicpulse_notification_prefs';
