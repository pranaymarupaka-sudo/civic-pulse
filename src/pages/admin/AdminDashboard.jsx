import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FileText,
  Clock,
  Loader2,
  CheckCircle2,
  KanbanSquare,
  BarChart3,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationContext';
import {
  fetchComplaints,
  fetchOfficers,
  updateComplaint,
  selectAllComplaints,
  selectOfficers,
  selectComplaintStats,
  selectComplaintsStatus,
  selectComplaintsError,
} from '../../store/complaintsSlice';
import { activityService } from '../../services';
import {
  StatCard,
  Card,
  CardHeader,
  CardBody,
  LoadingSpinner,
  ErrorState,
} from '../../components/common';
import { formatDate } from '../../utils/formatters';
import { STATUS_LIST, PRIORITY_LIST } from '../../constants';

export function AdminDashboard() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const toast = useToast();
  const { createNotification } = useNotifications();

  const complaints = useSelector(selectAllComplaints);
  const officers = useSelector(selectOfficers);
  const stats = useSelector(selectComplaintStats);
  const status = useSelector(selectComplaintsStatus);
  const error = useSelector(selectComplaintsError);

  const [filterStatus, setFilterStatus] = useState('All');

  useEffect(() => {
    if (status === 'idle') dispatch(fetchComplaints());
    if (officers.length === 0) dispatch(fetchOfficers());
  }, [dispatch, status, officers.length]);

  const filtered = useMemo(() => {
    if (filterStatus === 'All') return complaints;
    return complaints.filter((c) => c.status === filterStatus);
  }, [complaints, filterStatus]);

  const criticalCount = useMemo(
    () => complaints.filter((c) => c.priority === 'Critical' && c.status !== 'Resolved').length,
    [complaints]
  );

  const handleQuickUpdate = async (complaint, field, value) => {
    try {
      const officerObj =
        field === 'assignedOfficerId' ? officers.find((o) => o.id === value) : null;
      const actionLabel =
        field === 'status'
          ? `Status changed to ${value}`
          : field === 'priority'
            ? `Priority changed to ${value}`
            : officerObj
              ? `Assigned to ${officerObj.name}`
              : 'Officer unassigned';

      const updates = {
        [field]: value,
        history: [
          ...(complaint.history || []),
          {
            action: actionLabel,
            status: field === 'status' ? value : complaint.status,
            by: user.name,
            at: new Date().toISOString(),
          },
        ],
      };

      await dispatch(updateComplaint({ id: complaint.id, updates })).unwrap();

      await activityService.log({
        userId: user.id,
        action: `${actionLabel} on complaint #${complaint.id}`,
        complaintId: complaint.id,
      });

      if (field === 'status' && complaint.citizenId) {
        createNotification({
          userId: complaint.citizenId,
          role: 'citizen',
          type: value === 'Resolved' ? 'resolved' : 'status_change',
          title: `Complaint #${complaint.id} is now ${value}`,
          message: `Administrator ${user.name} updated '${complaint.title}' to ${value}.`,
          complaintId: complaint.id,
        });
      }

      if (field === 'assignedOfficerId' && officerObj?.userId) {
        createNotification({
          userId: officerObj.userId,
          role: 'officer',
          type: 'assignment',
          title: `Assigned: Complaint #${complaint.id}`,
          message: `You have been assigned '${complaint.title}'.`,
          complaintId: complaint.id,
        });
      }

      toast.success(`Updated #${complaint.id}: ${actionLabel}`);
    } catch (err) {
      toast.error(err || 'Failed to update complaint.');
    }
  };

  if (status === 'loading' && complaints.length === 0) {
    return <LoadingSpinner message="Loading administrator console..." />;
  }

  if (status === 'failed' && complaints.length === 0) {
    return (
      <ErrorState
        title="Could not load complaints"
        message={error}
        onRetry={() => dispatch(fetchComplaints())}
      />
    );
  }

  return (
    <div className="flex-col gap-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Administrator Console</h1>
          <p className="page-subtitle">
            Manage city-wide complaints, assign field officers, and monitor operations.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/admin/kanban" className="btn btn-primary">
            <KanbanSquare size={16} /> Open Kanban Board
          </Link>
          <Link to="/admin/analytics" className="btn btn-secondary">
            <BarChart3 size={16} /> Analytics & Reports
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard
          label="Total Complaints"
          value={stats.total}
          trend={`${stats.resolutionRate}% overall resolution rate`}
          icon={FileText}
          iconBg="var(--color-primary-soft)"
          iconColor="var(--color-primary)"
        />
        <StatCard
          label="Reported"
          value={stats.reported}
          trend="Pending initial triage"
          icon={Clock}
          iconBg="var(--color-warning-soft)"
          iconColor="var(--color-warning)"
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          trend="Assigned to field teams"
          icon={Loader2}
          iconBg="var(--color-info-soft)"
          iconColor="var(--color-info)"
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          trend={`${criticalCount} active critical issue${criticalCount === 1 ? '' : 's'}`}
          icon={criticalCount > 0 ? AlertTriangle : CheckCircle2}
          iconBg={criticalCount > 0 ? 'var(--color-danger-soft)' : 'var(--color-success-soft)'}
          iconColor={criticalCount > 0 ? 'var(--color-danger)' : 'var(--color-success)'}
        />
      </div>

      <Card>
        <CardHeader
          title={`All Complaints (${filtered.length})`}
          action={
            <div className="flex gap-2 flex-wrap">
              {['All', ...STATUS_LIST].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`btn btn-sm ${filterStatus === s ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setFilterStatus(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          }
        />
        <CardBody style={{ padding: 0 }}>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>ID & Title</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned Officer</th>
                  <th>Reported</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td style={{ minWidth: 230 }}>
                      <div className="font-semibold text-sm">{c.title}</div>
                      <div className="text-xs text-muted">
                        #{c.id} · by {c.citizenName}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{c.category}</span>
                    </td>
                    <td>
                      <select
                        aria-label={`Priority for complaint ${c.id}`}
                        value={c.priority}
                        onChange={(e) => handleQuickUpdate(c, 'priority', e.target.value)}
                        className="form-select"
                        style={{ padding: '5px 8px', fontSize: '0.8rem', width: 112 }}
                      >
                        {PRIORITY_LIST.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        aria-label={`Status for complaint ${c.id}`}
                        value={c.status}
                        onChange={(e) => handleQuickUpdate(c, 'status', e.target.value)}
                        className="form-select"
                        style={{ padding: '5px 8px', fontSize: '0.8rem', width: 130 }}
                      >
                        {STATUS_LIST.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        aria-label={`Assign officer for complaint ${c.id}`}
                        value={c.assignedOfficerId || ''}
                        onChange={(e) => handleQuickUpdate(c, 'assignedOfficerId', e.target.value)}
                        className="form-select"
                        style={{ padding: '5px 8px', fontSize: '0.8rem', width: 155 }}
                      >
                        <option value="">Unassigned</option>
                        {officers.map((off) => (
                          <option key={off.id} value={off.id}>
                            {off.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-xs text-muted">{formatDate(c.createdAt)}</td>
                    <td>
                      <Link
                        to={`/complaints/${c.id}`}
                        className="btn btn-ghost btn-sm"
                        title="Open details"
                      >
                        <ExternalLink size={14} /> View
                      </Link>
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
