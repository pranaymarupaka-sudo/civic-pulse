import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationContext';
import {
  fetchComplaints,
  updateComplaint,
  selectAllComplaints,
  selectComplaintsStatus,
  selectComplaintsError,
} from '../../store/complaintsSlice';
import { activityService } from '../../services';
import {
  StatCard,
  Card,
  CardHeader,
  CardBody,
  StatusBadge,
  PriorityBadge,
  Button,
  Modal,
  LoadingSpinner,
  ErrorState,
  EmptyState,
} from '../../components/common';
import { STATUS_LIST } from '../../constants';
import { formatDate } from '../../utils/formatters';

export function OfficerDashboard() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const toast = useToast();
  const { createNotification } = useNotifications();

  const allComplaints = useSelector(selectAllComplaints);
  const status = useSelector(selectComplaintsStatus);
  const error = useSelector(selectComplaintsError);

  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('In Progress');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchComplaints());
  }, [dispatch, status]);

  // Field officers see ONLY their assigned complaints
  const assignedComplaints = useMemo(() => {
    if (!user?.officerId) return [];
    return allComplaints.filter((c) => c.assignedOfficerId === user.officerId);
  }, [allComplaints, user?.officerId]);

  const stats = useMemo(() => {
    const total = assignedComplaints.length;
    const pending = assignedComplaints.filter((c) => c.status === 'Reported').length;
    const inProgress = assignedComplaints.filter((c) => c.status === 'In Progress').length;
    const resolved = assignedComplaints.filter((c) => c.status === 'Resolved').length;
    return { total, pending, inProgress, resolved };
  }, [assignedComplaints]);

  const openUpdateModal = (complaint, defaultStatus) => {
    setSelected(complaint);
    setNextStatus(defaultStatus || complaint.status);
    setNotes(complaint.resolutionNotes || '');
  };

  const handleSaveProgress = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const historyEntry = {
        action:
          nextStatus === 'Resolved'
            ? `Marked as Resolved by ${user.name}`
            : `Progress updated (${nextStatus}) by ${user.name}`,
        status: nextStatus,
        by: user.name,
        at: new Date().toISOString(),
      };
      await dispatch(
        updateComplaint({
          id: selected.id,
          updates: {
            status: nextStatus,
            resolutionNotes: notes,
            history: [...(selected.history || []), historyEntry],
          },
        })
      ).unwrap();

      await activityService.log({
        userId: user.id,
        action: `${historyEntry.action} on complaint #${selected.id}`,
        complaintId: selected.id,
      });

      if (selected.citizenId) {
        createNotification({
          userId: selected.citizenId,
          role: 'citizen',
          type: nextStatus === 'Resolved' ? 'resolved' : 'status_change',
          title: `Complaint #${selected.id} ${nextStatus === 'Resolved' ? 'Resolved' : 'Updated'}`,
          message: `Field Officer ${user.name} updated '${selected.title}' to ${nextStatus}.`,
          complaintId: selected.id,
        });
      }

      toast.success(`Complaint #${selected.id} marked as ${nextStatus}!`);
      setSelected(null);
    } catch (err) {
      toast.error(err || 'Could not update complaint.');
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading' && allComplaints.length === 0) {
    return <LoadingSpinner message="Loading your field assignments..." />;
  }

  if (status === 'failed' && allComplaints.length === 0) {
    return (
      <ErrorState
        title="Could not load assignments"
        message={error}
        onRetry={() => dispatch(fetchComplaints())}
      />
    );
  }

  return (
    <div className="flex-col gap-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Field Officer Dashboard</h1>
          <p className="page-subtitle">
            Welcome, {user?.name}. Manage your assigned inspections and resolution updates.
          </p>
        </div>
        <Link to="/officer/assignments" className="btn btn-primary">
          <ClipboardList size={16} /> View All Assignments
        </Link>
      </div>

      <div className="stat-grid">
        <StatCard
          label="Assigned Total"
          value={stats.total}
          trend="Work orders assigned to you"
          icon={ClipboardList}
          iconBg="var(--color-primary-soft)"
          iconColor="var(--color-primary)"
        />
        <StatCard
          label="Pending Start"
          value={stats.pending}
          trend="Awaiting field visit"
          icon={Clock}
          iconBg="var(--color-warning-soft)"
          iconColor="var(--color-warning)"
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          trend="Currently being repaired"
          icon={Wrench}
          iconBg="var(--color-info-soft)"
          iconColor="var(--color-info)"
        />
        <StatCard
          label="Completed"
          value={stats.resolved}
          trend="Marked resolved"
          icon={CheckCircle2}
          iconBg="var(--color-success-soft)"
          iconColor="var(--color-success)"
        />
      </div>

      <Card>
        <CardHeader title="My Assigned Complaints" />
        <CardBody>
          {assignedComplaints.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No complaints assigned yet"
              message="Administrators will assign field work orders to your queue here."
            />
          ) : (
            <div className="flex-col gap-3">
              {assignedComplaints.map((c) => (
                <div
                  key={c.id}
                  className="card"
                  style={{
                    padding: 16,
                    background: 'var(--bg-surface-alt)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 14,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 240 }}>
                    <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 5 }}>
                      <span className="text-xs font-bold text-muted">#{c.id}</span>
                      <StatusBadge status={c.status} />
                      <PriorityBadge priority={c.priority} />
                      <span className="badge badge-neutral">{c.category}</span>
                    </div>
                    <h3 className="font-bold">{c.title}</h3>
                    <div className="flex items-center gap-3 text-xs text-muted" style={{ marginTop: 6 }}>
                      <span className="flex items-center gap-1">
                        <MapPin size={13} /> {c.address}
                      </span>
                      <span>Reported {formatDate(c.createdAt)}</span>
                    </div>
                    {c.resolutionNotes && (
                      <p className="text-xs text-secondary" style={{ marginTop: 6 }}>
                        <strong>Latest note:</strong> {c.resolutionNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {c.status !== 'Resolved' && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openUpdateModal(c, 'In Progress')}
                        >
                          Update Progress
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => openUpdateModal(c, 'Resolved')}
                        >
                          <CheckCircle2 size={14} /> Resolve
                        </Button>
                      </>
                    )}
                    <Link to={`/complaints/${c.id}`} className="btn btn-ghost btn-sm">
                      <ExternalLink size={14} /> Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Update Work Order #${selected.id}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSaveProgress}>
              Save Update
            </Button>
          </>
        }
      >
        {selected && (
          <div className="flex-col gap-4">
            <div className="font-bold">{selected.title}</div>
            <div className="form-group">
              <label htmlFor="officer-status" className="form-label">Work Status</label>
              <select
                id="officer-status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="form-select"
              >
                {STATUS_LIST.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="officer-notes" className="form-label">
                Resolution / Inspection Notes
              </label>
              <textarea
                id="officer-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe materials used, site inspection details, or verification status..."
                className="form-textarea"
                style={{ minHeight: 100 }}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
