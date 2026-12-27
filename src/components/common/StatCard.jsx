export function StatCard({ label, value, trend, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="card stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {trend && <div className="stat-trend">{trend}</div>}
      </div>
      {Icon && (
        <div
          className="stat-icon"
          style={{
            background: iconBg || 'var(--color-primary-soft)',
            color: iconColor || 'var(--color-primary)',
          }}
          aria-hidden="true"
        >
          <Icon size={22} />
        </div>
      )}
    </div>
  );
}
