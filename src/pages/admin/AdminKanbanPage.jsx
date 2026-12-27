import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  GripVertical,
  UserCheck,
  Clock,
  CheckSquare,
  Square,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationContext';
import {
  fetchComplaints,
  fetchOfficers,
  updateComplaint,
  bulkUpdateComplaints,
  complaintOptimisticallyUpdated,
  selectAllComplaints,
  selectOfficers,
  selectComplaintsStatus,
  selectComplaintsError,
} from '../../store/complaintsSlice';
import { activityService } from '../../services';
import {
  PriorityBadge,
  Modal,
  Button,
  LoadingSpinner,
  ErrorState,
} from '../../components/common';
import { STATUS_LIST, PRIORITY_LIST } from '../../constants';
import { timeAgo } from '../../utils/formatters';

const COLUMN_COLORS = {
  Reported: 'var(--color-warning)',
  'In Progress': 'var(--color-info)',
  Resolved: 'var(--color-success)',
};

export function AdminKanbanPage() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const toast = useToast();
  const { createNotification } = useNotifications();

  const complaints = useSelector(selectAllComplaints);
  const officers = useSelector(selectOfficers);
  const status = useSelector(selectComplaintsStatus);
  const error = useSelector(selectComplaintsError);

  const [draggedId, setDraggedId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkPriority, setBulkPriority] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Edit modal
  const [activeComplaint, setActiveComplaint] = useState(null);
  const [modalForm, setModalForm] = useState({
    status: 'Reported',
    priority: 'Medium',
    assignedOfficerId: '',
    resolutionNotes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchComplaints());
    if (officers.length === 0) dispatch(fetchOfficers());
  }, [dispatch, status, officers.length]);

  const columns = useMemo(
    () =>
      STATUS_LIST.map((colStatus) => ({
        status: colStatus,
        items: complaints.filter((c) => c.status === colStatus),
      })),
    [complaints]
  );

  const officerMap = useMemo(
    () => officers.reduce((acc, o) => ({ ...acc, [o.id]: o }), {}),
    [officers]
  );

  const openEditModal = (complaint) => {
    setActiveComplaint(complaint);
    setModalForm({
      status: complaint.status,
      priority: complaint.priority,
      assignedOfficerId: complaint.assignedOfficerId || '',
      resolutionNotes: complaint.resolutionNotes || '',
    });
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDrop = async (targetStatus) => {
    setDragOverCol(null);
    if (!draggedId) return;
    const complaint = complaints.find((c) => String(c.id) === String(draggedId));
    setDraggedId(null);
    if (!complaint || complaint.status === targetStatus) return;

    const prevStatus = complaint.status;
    dispatch(
      complaintOptimisticallyUpdated({
        id: complaint.id,
        changes: { status: targetStatus },
      })
    );

    try {
      const historyEntry = {
        action: `Moved from ${prevStatus} to ${targetStatus} via Kanban Board`,
        status: targetStatus,
        by: user.name,
        at: new Date().toISOString(),
      };
      await dispatch(
        updateComplaint({
          id: complaint.id,
          updates: {
            status: targetStatus,
            history: [...(complaint.history || []), historyEntry],
          },
        })
      ).unwrap();

      await activityService.log({
        userId: user.id,
        action: `Moved complaint #${complaint.id} to ${targetStatus}`,
        complaintId: complaint.id,
      });

      if (complaint.citizenId) {
        createNotification({
          userId: complaint.citizenId,
          role: 'citizen',
          type: targetStatus === 'Resolved' ? 'resolved' : 'status_change',
          title: `Complaint #${complaint.id} moved to ${targetStatus}`,
          message: `'${complaint.title}' status changed from ${prevStatus} to ${targetStatus}.`,
          complaintId: complaint.id,
        });
      }

      toast.success(`Complaint #${complaint.id} moved to ${targetStatus}`);
    } catch {
      dispatch(
        complaintOptimisticallyUpdated({
          id: complaint.id,
          changes: { status: prevStatus },
        })
      );
      toast.error('Failed to move complaint.');
    }
  };

  const handleSaveModal = async () => {
    if (!activeComplaint) return;
    setSaving(true);
    try {
      const officerObj = officerMap[modalForm.assignedOfficerId];
      const historyEntry = {
        action: `Updated: Status=${modalForm.status}, Priority=${modalForm.priority}${
          officerObj ? `, Officer=${officerObj.name}` : ''
        }`,
        status: modalForm.status,
        by: user.name,
        at: new Date().toISOString(),
      };
      await dispatch(
        updateComplaint({
          id: activeComplaint.id,
          updates: {
            ...modalForm,
            history: [...(activeComplaint.history || []), historyEntry],
          },
        })
      ).unwrap();

      if (
        modalForm.assignedOfficerId &&
        modalForm.assignedOfficerId !== activeComplaint.assignedOfficerId &&
        officerObj?.userId
      ) {
        createNotification({
          userId: officerObj.userId,
          role: 'officer',
          type: 'assignment',
          title: `Assigned: Complaint #${activeComplaint.id}`,
          message: `You were assigned '${activeComplaint.title}'.`,
          complaintId: activeComplaint.id,
        });
      }

      if (modalForm.status !== activeComplaint.status && activeComplaint.citizenId) {
        createNotification({
          userId: activeComplaint.citizenId,
          role: 'citizen',
          type: modalForm.status === 'Resolved' ? 'resolved' : 'status_change',
          title: `Complaint #${activeComplaint.id} is now ${modalForm.status}`,
          message: `'${activeComplaint.title}' updated by ${user.name}.`,
          complaintId: activeComplaint.id,
        });
      }

      toast.success(`Saved updates for #${activeComplaint.id}`);
      setActiveComplaint(null);
    } catch (err) {
      toast.error(err || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkApply = async () => {
    if (selectedIds.length === 0) return;
    const updates = {};
    if (bulkStatus) updates.status = bulkStatus;
    if (bulkPriority) updates.priority = bulkPriority;
    if (Object.keys(updates).length === 0) {
      toast.warning('Choose a status or priority to apply.');
      return;
    }

    setBulkBusy(true);
    try {
      await dispatch(
        bulkUpdateComplaints({ ids: selectedIds, updates, actorName: user.name })
      ).unwrap();
      toast.success(`Updated ${selectedIds.length} complaint(s)!`);
      setSelectedIds([]);
      setBulkStatus('');
      setBulkPriority('');
    } catch (err) {
      toast.error(err || 'Bulk update failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  if (status === 'loading' && complaints.length === 0) {
    return <LoadingSpinner message="Loading Kanban board..." />;
  }

  if (status === 'failed' && complaints.length === 0) {
    return (
      <ErrorState
        title="Could not load board"
        message={error}
        onRetry={() => dispatch(fetchComplaints())}
      />
    );
  }

  return (
    <div className="flex-col gap-5">
      <div className="page-header">
        <div>
          <h1 className="page-title">Complaint Kanban Board</h1>
          <p className="page-subtitle">
            Drag and drop complaints across columns, or select cards for bulk updates.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <Layers size={15} /> Powered by Redux Toolkit normalized state
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div
          className="card flex items-center justify-between flex-wrap gap-3"
          style={{
            padding: '12px 16px',
            background: 'var(--color-primary-tint)',
            borderColor: 'var(--color-primary)',
          }}
        >
          <span className="font-bold text-sm">
            {selectedIds.length} complaint{selectedIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label="Bulk status"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="form-select"
              style={{ width: 150, padding: '6px 10px', fontSize: '0.82rem' }}
            >
              <option value="">Status (no change)</option>
              {STATUS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              aria-label="Bulk priority"
              value={bulkPriority}
              onChange={(e) => setBulkPriority(e.target.value)}
              className="form-select"
              style={{ width: 150, padding: '6px 10px', fontSize: '0.82rem' }}
            >
              <option value="">Priority (no change)</option>
              {PRIORITY_LIST.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <Button size="sm" variant="primary" loading={bulkBusy} onClick={handleBulkApply}>
              Apply Bulk Update
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Columns */}
      <div className="kanban-board">
        {columns.map((col) => (
          <section
            key={col.status}
            aria-label={`${col.status} column`}
            className={`kanban-column ${dragOverCol === col.status ? 'drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverCol !== col.status) setDragOverCol(col.status);
            }}
            onDragLeave={() => setDragOverCol(null)}
            onDrop={() => handleDrop(col.status)}
          >
            <div className="kanban-col-header">
              <div className="flex items-center gap-2">
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: COLUMN_COLORS[col.status],
                  }}
                />
                <span>{col.status}</span>
              </div>
              <span className="badge badge-neutral">{col.items.length}</span>
            </div>

            <div className="kanban-col-body">
              {col.items.length === 0 ? (
                <div
                  className="text-xs text-muted"
                  style={{
                    textAlign: 'center',
                    padding: '28px 12px',
                    border: '1px dashed var(--border-strong)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  Drop complaints here
                </div>
              ) : (
                col.items.map((complaint) => {
                  const isSelected = selectedIds.includes(complaint.id);
                  const officer = officerMap[complaint.assignedOfficerId];
                  return (
                    <div
                      key={complaint.id}
                      draggable
                      onDragStart={() => setDraggedId(complaint.id)}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverCol(null);
                      }}
                      className={`kanban-card ${isSelected ? 'selected' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2" style={{ marginBottom: 8 }}>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleSelect(complaint.id)}
                            aria-label={`Select complaint ${complaint.id}`}
                            style={{ background: 'none', border: 'none', padding: 2, color: 'var(--text-muted)' }}
                          >
                            {isSelected ? (
                              <CheckSquare size={15} style={{ color: 'var(--color-primary)' }} />
                            ) : (
                              <Square size={15} />
                            )}
                          </button>
                          <GripVertical size={14} className="text-muted" aria-hidden="true" />
                          <span className="text-xs font-bold text-muted">#{complaint.id}</span>
                        </div>
                        <PriorityBadge priority={complaint.priority} />
                      </div>

                      <h3 className="font-bold text-sm" style={{ marginBottom: 6 }}>
                        {complaint.title}
                      </h3>

                      <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 10 }}>
                        <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                          {complaint.category}
                        </span>
                      </div>

                      <div
                        className="flex items-center justify-between text-xs text-muted"
                        style={{
                          paddingTop: 8,
                          borderTop: '1px solid var(--border-color)',
                        }}
                      >
                        <span className="flex items-center gap-1 truncate">
                          <UserCheck size={13} />
                          {officer ? officer.name : 'Unassigned'}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                            onClick={() => openEditModal(complaint)}
                          >
                            Edit
                          </button>
                          <Link
                            to={`/complaints/${complaint.id}`}
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '2px 5px' }}
                            aria-label={`Open complaint ${complaint.id}`}
                          >
                            <ExternalLink size={13} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        ))}
      </div>

      {/* Edit Complaint Modal */}
      <Modal
        isOpen={Boolean(activeComplaint)}
        onClose={() => setActiveComplaint(null)}
        title={activeComplaint ? `Manage Complaint #${activeComplaint.id}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveComplaint(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSaveModal}>
              Save Changes
            </Button>
          </>
        }
      >
        {activeComplaint && (
          <div className="flex-col gap-4">
            <div>
              <div className="font-bold">{activeComplaint.title}</div>
              <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                {activeComplaint.address}
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label htmlFor="kanban-status" className="form-label">Status</label>
                <select
                  id="kanban-status"
                  value={modalForm.status}
                  onChange={(e) => setModalForm((p) => ({ ...p, status: e.target.value }))}
                  className="form-select"
                >
                  {STATUS_LIST.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="kanban-priority" className="form-label">Priority</label>
                <select
                  id="kanban-priority"
                  value={modalForm.priority}
                  onChange={(e) => setModalForm((p) => ({ ...p, priority: e.target.value }))}
                  className="form-select"
                >
                  {PRIORITY_LIST.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="kanban-officer" className="form-label">Assign Field Officer</label>
              <select
                id="kanban-officer"
                value={modalForm.assignedOfficerId}
                onChange={(e) =>
                  setModalForm((p) => ({ ...p, assignedOfficerId: e.target.value }))
                }
                className="form-select"
              >
                <option value="">Unassigned</option>
                {officers.map((off) => (
                  <option key={off.id} value={off.id}>
                    {off.name} — {off.zone} ({off.specialization})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="kanban-notes" className="form-label">Resolution Notes</label>
              <textarea
                id="kanban-notes"
                value={modalForm.resolutionNotes}
                onChange={(e) =>
                  setModalForm((p) => ({ ...p, resolutionNotes: e.target.value }))
                }
                placeholder="Add dispatch instructions or completion notes..."
                className="form-textarea"
                style={{ minHeight: 85 }}
              />
            </div>

            {/* Complaint History */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
              <div className="flex items-center gap-2 text-xs font-bold text-muted" style={{ marginBottom: 8 }}>
                <Clock size={13} /> COMPLAINT HISTORY
              </div>
              <ul className="flex-col gap-2" style={{ listStyle: 'none', maxHeight: 150, overflowY: 'auto' }}>
                {[...(activeComplaint.history || [])].reverse().map((h, i) => (
                  <li key={`${h.at}-${i}`} className="text-xs">
                    <span className="font-semibold">{h.action}</span>{' '}
                    <span className="text-muted">({h.by} · {timeAgo(h.at)})</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
