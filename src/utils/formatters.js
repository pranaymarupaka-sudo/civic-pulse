export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(dateString) {
  if (!dateString) return '';
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const diffSec = Math.floor((now - then) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(dateString);
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';
}

export function getStatusBadgeClass(status) {
  switch (status) {
    case 'Reported':
      return 'badge badge-reported';
    case 'In Progress':
      return 'badge badge-in-progress';
    case 'Resolved':
      return 'badge badge-resolved';
    default:
      return 'badge badge-neutral';
  }
}

export function getPriorityBadgeClass(priority) {
  switch (priority) {
    case 'Critical':
      return 'badge badge-critical';
    case 'High':
      return 'badge badge-high';
    case 'Medium':
      return 'badge badge-medium';
    case 'Low':
      return 'badge badge-low';
    default:
      return 'badge badge-neutral';
  }
}

export function getPriorityRank(priority) {
  switch (priority) {
    case 'Critical':
      return 4;
    case 'High':
      return 3;
    case 'Medium':
      return 2;
    case 'Low':
      return 1;
    default:
      return 0;
  }
}

/**
 * Calculates distance in km between two lat/lng coordinates using the Haversine formula.
 */
export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number'
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function exportToCsv(filename, rows) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates a clean SVG data URI placeholder banner for a complaint category when no photo is uploaded.
 */
export function getCategoryPlaceholder(category = 'Other') {
  const colors = {
    'Road Damage': ['#ea580c', '#9a3412'],
    Garbage: ['#16a34a', '#166534'],
    'Water Leakage': ['#2563eb', '#1e40af'],
    Streetlight: ['#d97706', '#92400e'],
    Drainage: ['#0d9488', '#115e59'],
    Other: ['#475569', '#1e293b'],
  };
  const [c1, c2] = colors[category] || colors.Other;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
    </linearGradient></defs>
    <rect width="600" height="320" fill="url(#g)"/>
    <circle cx="520" cy="70" r="90" fill="rgba(255,255,255,0.08)"/>
    <circle cx="80" cy="270" r="110" fill="rgba(255,255,255,0.06)"/>
    <text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="rgba(255,255,255,0.92)" font-family="Inter,Arial,sans-serif" font-size="28" font-weight="700">${category}</text>
    <text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" fill="rgba(255,255,255,0.72)" font-family="Inter,Arial,sans-serif" font-size="14">CivicPulse Infrastructure Report</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
