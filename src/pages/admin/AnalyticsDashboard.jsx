import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Download,
  FileText,
  CheckCircle2,
  Clock,
  TrendingUp,
} from 'lucide-react';
import {
  fetchComplaints,
  fetchOfficers,
  selectAllComplaints,
  selectOfficers,
  selectComplaintsStatus,
  selectComplaintsError,
} from '../../store/complaintsSlice';
import {
  StatCard,
  Card,
  CardHeader,
  CardBody,
  Button,
  LoadingSpinner,
  ErrorState,
} from '../../components/common';
import { exportToCsv, formatDate } from '../../utils/formatters';
import { CATEGORY_COLORS } from '../../constants';
import { useToast } from '../../context/ToastContext';

const STATUS_COLORS = {
  Reported: '#f59e0b',
  'In Progress': '#3b82f6',
  Resolved: '#10b981',
};

const RANGE_OPTIONS = [
  { value: 'all', label: 'All Time' },
  { value: '30', label: 'Last 30 Days' },
  { value: '90', label: 'Last 90 Days' },
  { value: '180', label: 'Last 6 Months' },
];

export default function AnalyticsDashboard() {
  const dispatch = useDispatch();
  const toast = useToast();
  const complaints = useSelector(selectAllComplaints);
  const officers = useSelector(selectOfficers);
  const status = useSelector(selectComplaintsStatus);
  const error = useSelector(selectComplaintsError);

  const [dateRange, setDateRange] = useState('all');

  useEffect(() => {
    if (status === 'idle') dispatch(fetchComplaints());
    if (officers.length === 0) dispatch(fetchOfficers());
  }, [dispatch, status, officers.length]);

  // Filter complaints dynamically by selected date range
  const filteredComplaints = useMemo(() => {
    if (dateRange === 'all') return complaints;
    const days = Number(dateRange);
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return complaints.filter((c) => new Date(c.createdAt).getTime() >= cutoff);
  }, [complaints, dateRange]);

  // Summary metrics derived directly from API records
  const summary = useMemo(() => {
    const total = filteredComplaints.length;
    const resolved = filteredComplaints.filter((c) => c.status === 'Resolved').length;
    const inProgress = filteredComplaints.filter((c) => c.status === 'In Progress').length;
    const pending = filteredComplaints.filter((c) => c.status === 'Reported').length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { total, resolved, inProgress, pending, resolutionRate };
  }, [filteredComplaints]);

  // Category Breakdown for Bar Chart
  const categoryData = useMemo(() => {
    const map = {};
    filteredComplaints.forEach((c) => {
      map[c.category] = (map[c.category] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, count]) => ({
        name,
        count,
        fill: CATEGORY_COLORS[name] || '#0d9488',
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredComplaints]);

  // Status Distribution for Pie Chart
  const statusData = useMemo(() => {
    const counts = { Reported: 0, 'In Progress': 0, Resolved: 0 };
    filteredComplaints.forEach((c) => {
      counts[c.status] = (counts[c.status] || 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value, color: STATUS_COLORS[name] }));
  }, [filteredComplaints]);

  // Monthly Trend for Line Chart
  const monthlyData = useMemo(() => {
    const buckets = {};
    filteredComplaints.forEach((c) => {
      const d = new Date(c.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      if (!buckets[key]) {
        buckets[key] = { key, month: label, total: 0, resolved: 0 };
      }
      buckets[key].total += 1;
      if (c.status === 'Resolved') buckets[key].resolved += 1;
    });
    return Object.values(buckets).sort((a, b) => a.key.localeCompare(b.key));
  }, [filteredComplaints]);

  // Field Officer Performance
  const officerPerformance = useMemo(() => {
    return officers.map((off) => {
      const assigned = filteredComplaints.filter((c) => c.assignedOfficerId === off.id);
      const resolved = assigned.filter((c) => c.status === 'Resolved').length;
      const active = assigned.filter((c) => c.status !== 'Resolved').length;
      const rate = assigned.length > 0 ? Math.round((resolved / assigned.length) * 100) : 0;
      return {
        id: off.id,
        name: off.name,
        zone: off.zone,
        assigned: assigned.length,
        resolved,
        active,
        rate,
      };
    });
  }, [officers, filteredComplaints]);

  const handleExportCsv = () => {
    const rows = filteredComplaints.map((c) => ({
      ID: c.id,
      Title: c.title,
      Category: c.category,
      Priority: c.priority,
      Status: c.status,
      Address: c.address,
      Citizen: c.citizenName,
      Upvotes: c.upvotes || 0,
      CreatedAt: formatDate(c.createdAt),
    }));
    exportToCsv(`civicpulse-analytics-${dateRange}.csv`, rows);
    toast.success(`Exported ${rows.length} complaints to CSV.`);
  };

  if (status === 'loading' && complaints.length === 0) {
    return <LoadingSpinner message="Calculating live city analytics..." />;
  }

  if (status === 'failed' && complaints.length === 0) {
    return (
      <ErrorState
        title="Could not load analytics"
        message={error}
        onRetry={() => dispatch(fetchComplaints())}
      />
    );
  }

  return (
    <div className="flex-col gap-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics & Reporting Dashboard</h1>
          <p className="page-subtitle">
            Live infrastructure metrics calculated directly from JSON Server API records.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Date range filter"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="form-select"
            style={{ width: 165 }}
          >
            {RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <Button variant="primary" onClick={handleExportCsv}>
            <Download size={15} /> Export CSV
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stat-grid">
        <StatCard
          label="Total Complaints"
          value={summary.total}
          trend="Within selected range"
          icon={FileText}
          iconBg="var(--color-primary-soft)"
          iconColor="var(--color-primary)"
        />
        <StatCard
          label="Resolved"
          value={summary.resolved}
          trend={`${summary.inProgress} currently in progress`}
          icon={CheckCircle2}
          iconBg="var(--color-success-soft)"
          iconColor="var(--color-success)"
        />
        <StatCard
          label="Pending Triage"
          value={summary.pending}
          trend="Awaiting assignment"
          icon={Clock}
          iconBg="var(--color-warning-soft)"
          iconColor="var(--color-warning)"
        />
        <StatCard
          label="Resolution Rate"
          value={`${summary.resolutionRate}%`}
          trend="Resolved ÷ Total complaints"
          icon={TrendingUp}
          iconBg="var(--color-info-soft)"
          iconColor="var(--color-info)"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid-2">
        <Card>
          <CardHeader title="Monthly Complaint Trend" />
          <CardBody style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total Reported"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Status Distribution" />
          <CardBody style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={95}
                  paddingAngle={3}
                  label={({ name, percent }) => `${name} (${Math.round(percent * 100)}%)`}
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid-2">
        <Card>
          <CardHeader title="Category Breakdown" />
          <CardBody style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" radius={[6, 6, 0, 0]}>
                  {categoryData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Field Officer Performance" />
          <CardBody style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={officerPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="active" name="Pending / Active" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      {/* Officer Table */}
      <Card>
        <CardHeader title="Officer Resolution Summary" />
        <CardBody style={{ padding: 0 }}>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Officer Name</th>
                  <th>Assigned Zone</th>
                  <th>Total Assigned</th>
                  <th>Active</th>
                  <th>Resolved</th>
                  <th>Resolution Rate</th>
                </tr>
              </thead>
              <tbody>
                {officerPerformance.map((o) => (
                  <tr key={o.id}>
                    <td className="font-semibold">{o.name}</td>
                    <td className="text-muted">{o.zone}</td>
                    <td>{o.assigned}</td>
                    <td>{o.active}</td>
                    <td>{o.resolved}</td>
                    <td>
                      <span className="badge badge-primary">{o.rate}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
