import { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  ThumbsUp,
  Bookmark,
  Share2,
  MapPin,
  Calendar,
  UserCheck,
  MessageSquare,
  Send,
  Trash2,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import {
  commentService,
  bookmarkService,
  activityService,
  complaintService,
} from '../services';
import {
  fetchComplaints,
  fetchOfficers,
  updateComplaint,
  deleteComplaint,
  complaintOptimisticallyUpdated,
  selectComplaintById,
  selectAllComplaints,
  selectOfficers,
} from '../store/complaintsSlice';
import {
  Card,
  CardHeader,
  CardBody,
  StatusBadge,
  PriorityBadge,
  Button,
  LoadingSpinner,
  ErrorState,
  Modal,
} from '../components/common';
import { CommentItem } from '../features/complaints/CommentItem';
import {
  formatDateTime,
  getCategoryPlaceholder,
  timeAgo,
} from '../utils/formatters';
import { STATUS_LIST, PRIORITY_LIST } from '../constants';

export function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, role } = useAuth();
  const toast = useToast();
  const { createNotification } = useNotifications();

  const complaintFromStore = useSelector((state) => selectComplaintById(state, id));
  const allComplaints = useSelector(selectAllComplaints);
  const officers = useSelector(selectOfficers);

  const [fallbackComplaint, setFallbackComplaint] = useState(null);
  const [loading, setLoading] = useState(!complaintFromStore);
  const [error, setError] = useState(null);

  const complaint = complaintFromStore || fallbackComplaint;

  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  const [bookmark, setBookmark] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  // Admin/Officer management state
  const [editStatus, setEditStatus] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editOfficerId, setEditOfficerId] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [savingManage, setSavingManage] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fetchedComplaint, fetchedComments] = await Promise.all([
        complaintService.getById(id),
        commentService.getByComplaint(id),
      ]);
      setFallbackComplaint(fetchedComplaint);
      setComments(fetchedComments);
      if (user) {
        const userBookmarks = await bookmarkService.getByUser(user.id);
        setBookmark(
          userBookmarks.find((b) => String(b.complaintId) === String(id)) || null
        );
      }
    } catch (err) {
      setError(err?.response?.status === 404 ? 'Complaint not found.' : err.message);
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    dispatch(fetchOfficers());
    if (allComplaints.length === 0) {
      dispatch(fetchComplaints());
    }
    loadData();
  }, [dispatch, allComplaints.length, loadData]);

  useEffect(() => {
    if (complaint) {
      setEditStatus(complaint.status);
      setEditPriority(complaint.priority);
      setEditOfficerId(complaint.assignedOfficerId || '');
      setResolutionNotes(complaint.resolutionNotes || '');
    }
  }, [complaint]);

  const assignedOfficer = useMemo(
    () => officers.find((o) => o.id === complaint?.assignedOfficerId),
    [officers, complaint?.assignedOfficerId]
  );

  const relatedComplaints = useMemo(() => {
    if (!complaint) return [];
    return allComplaints
      .filter((c) => c.id !== complaint.id && c.category === complaint.category)
      .slice(0, 3);
  }, [allComplaints, complaint]);

  const rootComments = useMemo(
    () =>
      comments
        .filter((c) => !c.parentId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [comments]
  );

  const hasUpvoted = Boolean(complaint?.upvotedBy?.includes(user?.id));
  const canManage =
    role === 'admin' ||
    (role === 'officer' && complaint?.assignedOfficerId === user?.officerId);
  const canDelete = role === 'admin' || (user && complaint?.citizenId === user.id);

  const handleUpvote = async () => {
    if (!complaint || !user) return;
    const prevUpvotedBy = complaint.upvotedBy || [];
    const nextUpvotedBy = hasUpvoted
      ? prevUpvotedBy.filter((uid) => uid !== user.id)
      : [...prevUpvotedBy, user.id];
    const nextUpvotes = Math.max(0, (complaint.upvotes || 0) + (hasUpvoted ? -1 : 1));

    dispatch(
      complaintOptimisticallyUpdated({
        id: complaint.id,
        changes: { upvotes: nextUpvotes, upvotedBy: nextUpvotedBy },
      })
    );
    setFallbackComplaint((prev) =>
      prev ? { ...prev, upvotes: nextUpvotes, upvotedBy: nextUpvotedBy } : prev
    );

    try {
      await dispatch(
        updateComplaint({
          id: complaint.id,
          updates: { upvotes: nextUpvotes, upvotedBy: nextUpvotedBy },
        })
      ).unwrap();
    } catch {
      dispatch(
        complaintOptimisticallyUpdated({
          id: complaint.id,
          changes: { upvotes: complaint.upvotes, upvotedBy: prevUpvotedBy },
        })
      );
      toast.error('Failed to update upvote.');
    }
  };

  const handleBookmark = async () => {
    if (!complaint || !user) return;
    if (bookmark) {
      try {
        await bookmarkService.remove(bookmark.id);
        setBookmark(null);
        toast.info('Removed from bookmarks.');
      } catch {
        toast.error('Failed to remove bookmark.');
      }
    } else {
      try {
        const added = await bookmarkService.add(user.id, complaint.id);
        setBookmark(added);
        toast.success('Complaint bookmarked!');
      } catch {
        toast.error('Failed to bookmark complaint.');
      }
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Complaint link copied to clipboard!');
      } else {
        toast.info(`Share link: ${shareUrl}`);
      }
    } catch {
      toast.info(`Share link: ${shareUrl}`);
    }
  };

  const handleAddComment = async (parentId, text) => {
    if (!text.trim() || !user) return;
    setCommentBusy(true);
    try {
      const created = await commentService.create({
        complaintId: id,
        parentId,
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        text,
      });
      setComments((prev) => [...prev, created]);
      if (!parentId) setNewComment('');
      toast.success(parentId ? 'Reply posted!' : 'Comment added!');

      if (complaint.citizenId && complaint.citizenId !== user.id) {
        createNotification({
          userId: complaint.citizenId,
          role: 'citizen',
          type: 'comment',
          title: `New comment on complaint #${complaint.id}`,
          message: `${user.name} commented: "${text.slice(0, 70)}${text.length > 70 ? '...' : ''}"`,
          complaintId: complaint.id,
        });
      }
    } catch {
      toast.error('Could not save comment.');
    } finally {
      setCommentBusy(false);
    }
  };

  const handleEditComment = async (commentId, text) => {
    try {
      const updated = await commentService.update(commentId, text);
      setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)));
      toast.success('Comment updated.');
    } catch {
      toast.error('Failed to update comment.');
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await commentService.remove(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId && c.parentId !== commentId));
      toast.info('Comment deleted.');
    } catch {
      toast.error('Failed to delete comment.');
    }
  };

  const handleSaveManagement = async () => {
    if (!complaint) return;
    setSavingManage(true);
    try {
      const officerObj = officers.find((o) => o.id === editOfficerId);
      const changes = [];
      if (editStatus !== complaint.status) changes.push(`Status → ${editStatus}`);
      if (role === 'admin' && editPriority !== complaint.priority) {
        changes.push(`Priority → ${editPriority}`);
      }
      if (role === 'admin' && editOfficerId !== (complaint.assignedOfficerId || '')) {
        changes.push(
          officerObj ? `Assigned to ${officerObj.name}` : 'Unassigned field officer'
        );
      }
      if (resolutionNotes !== (complaint.resolutionNotes || '')) {
        changes.push('Updated resolution notes');
      }

      const historyEntry = {
        action: changes.length > 0 ? changes.join(' · ') : 'Updated complaint record',
        status: editStatus,
        by: user.name,
        at: new Date().toISOString(),
      };

      const updates = {
        status: editStatus,
        resolutionNotes,
        ...(role === 'admin'
          ? { priority: editPriority, assignedOfficerId: editOfficerId }
          : {}),
        history: [...(complaint.history || []), historyEntry],
      };

      const updated = await dispatch(
        updateComplaint({ id: complaint.id, updates })
      ).unwrap();
      setFallbackComplaint(updated);

      // Log activity & send real notifications
      await activityService.log({
        userId: user.id,
        action: `${historyEntry.action} on #${complaint.id}`,
        complaintId: complaint.id,
      });

      if (editStatus !== complaint.status && complaint.citizenId) {
        createNotification({
          userId: complaint.citizenId,
          role: 'citizen',
          type: editStatus === 'Resolved' ? 'resolved' : 'status_change',
          title: `Complaint #${complaint.id} is now ${editStatus}`,
          message: `'${complaint.title}' was updated to ${editStatus} by ${user.name}.`,
          complaintId: complaint.id,
        });
      }

      if (
        role === 'admin' &&
        editOfficerId &&
        editOfficerId !== complaint.assignedOfficerId &&
        officerObj?.userId
      ) {
        createNotification({
          userId: officerObj.userId,
          role: 'officer',
          type: 'assignment',
          title: `Assigned: Complaint #${complaint.id}`,
          message: `You were assigned to handle '${complaint.title}'.`,
          complaintId: complaint.id,
        });
      }

      toast.success('Complaint updated successfully!');
    } catch (err) {
      toast.error(err || 'Failed to save updates.');
    } finally {
      setSavingManage(false);
    }
  };

  const handleDeleteComplaint = async () => {
    try {
      await dispatch(deleteComplaint(complaint.id)).unwrap();
      toast.info(`Complaint #${complaint.id} deleted.`);
      navigate('/explore');
    } catch (err) {
      toast.error(err || 'Could not delete complaint.');
    }
  };

  if (loading && !complaint) {
    return <LoadingSpinner message="Loading complaint details..." />;
  }

  if (error || !complaint) {
    return (
      <ErrorState
        title="Complaint unavailable"
        message={error || 'The requested complaint could not be found.'}
        onRetry={() => navigate('/explore')}
      />
    );
  }

  const imageSrc = complaint.imageUrl || getCategoryPlaceholder(complaint.category);

  return (
    <div className="flex-col gap-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant={hasUpvoted ? 'primary' : 'secondary'}
            size="sm"
            onClick={handleUpvote}
          >
            <ThumbsUp size={15} /> {hasUpvoted ? 'Upvoted' : 'Upvote'} ({complaint.upvotes || 0})
          </Button>
          <Button
            variant={bookmark ? 'navy' : 'secondary'}
            size="sm"
            onClick={handleBookmark}
          >
            <Bookmark size={15} fill={bookmark ? 'currentColor' : 'none'} />
            {bookmark ? 'Saved' : 'Bookmark'}
          </Button>
          <Button variant="secondary" size="sm" onClick={handleShare}>
            <Share2 size={15} /> Share
          </Button>
          {canDelete && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setDeleteModalOpen(true)}
            >
              <Trash2 size={15} /> Delete
            </Button>
          )}
        </div>
      </div>

      {/* Main Split Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(290px, 1fr)', gap: 20 }}>
        {/* Left Column */}
        <div className="flex-col gap-5">
          <Card style={{ overflow: 'hidden' }}>
            <img
              src={imageSrc}
              alt={complaint.title}
              style={{ width: '100%', maxHeight: 340, objectFit: 'cover' }}
            />
            <CardBody>
              <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 10 }}>
                <span className="badge badge-neutral">#{complaint.id}</span>
                <span className="badge badge-primary">{complaint.category}</span>
                <StatusBadge status={complaint.status} />
                <PriorityBadge priority={complaint.priority} />
              </div>

              <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: 12 }}>
                {complaint.title}
              </h1>

              <p className="text-secondary" style={{ lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                {complaint.description}
              </p>

              <div
                className="flex flex-wrap gap-6 text-sm text-muted"
                style={{
                  marginTop: 20,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border-color)',
                }}
              >
                <span className="flex items-center gap-2">
                  <MapPin size={15} /> {complaint.address}
                </span>
                <span className="flex items-center gap-2">
                  <Calendar size={15} /> Reported {formatDateTime(complaint.createdAt)}
                </span>
                <span className="flex items-center gap-2">
                  <UserCheck size={15} />
                  {assignedOfficer ? `Officer: ${assignedOfficer.name}` : 'Unassigned'}
                </span>
              </div>

              {complaint.resolutionNotes && (
                <div className="alert alert-success" style={{ marginTop: 18 }}>
                  <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong>Resolution / Progress Notes:</strong>
                    <div style={{ marginTop: 4 }}>{complaint.resolutionNotes}</div>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Community Comments */}
          <Card>
            <CardHeader
              title={`Community Discussion (${comments.length})`}
              action={<MessageSquare size={17} className="text-muted" />}
            />
            <CardBody>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddComment(null, newComment);
                }}
                className="flex-col gap-3"
                style={{ marginBottom: 24 }}
              >
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Share an update, confirm the issue, or ask a question..."
                  className="form-textarea"
                  style={{ minHeight: 82 }}
                  aria-label="Add a comment"
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={commentBusy}
                    disabled={!newComment.trim()}
                  >
                    <Send size={14} /> Post Comment
                  </Button>
                </div>
              </form>

              {rootComments.length === 0 ? (
                <p className="text-muted text-sm" style={{ textAlign: 'center', padding: 16 }}>
                  No comments yet. Start the discussion!
                </p>
              ) : (
                <div>
                  {rootComments.map((comment) => (
                    <CommentItem
                      key={comment.id}
                      comment={comment}
                      allComments={comments}
                      currentUser={user}
                      onReply={handleAddComment}
                      onEdit={handleEditComment}
                      onDelete={handleDeleteComment}
                    />
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="flex-col gap-5">
          {/* Admin / Field Officer Action Panel */}
          {canManage && (
            <Card>
              <CardHeader title={role === 'admin' ? 'Manage Complaint' : 'Update Field Progress'} />
              <CardBody className="flex-col gap-3">
                <div className="form-group">
                  <label htmlFor="detail-status" className="form-label">Status</label>
                  <select
                    id="detail-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="form-select"
                  >
                    {STATUS_LIST.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {role === 'admin' && (
                  <>
                    <div className="form-group">
                      <label htmlFor="detail-priority" className="form-label">Priority</label>
                      <select
                        id="detail-priority"
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value)}
                        className="form-select"
                      >
                        {PRIORITY_LIST.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="detail-officer" className="form-label">
                        Assign Field Officer
                      </label>
                      <select
                        id="detail-officer"
                        value={editOfficerId}
                        onChange={(e) => setEditOfficerId(e.target.value)}
                        className="form-select"
                      >
                        <option value="">Unassigned</option>
                        {officers.map((off) => (
                          <option key={off.id} value={off.id}>
                            {off.name} ({off.zone})
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label htmlFor="detail-notes" className="form-label">
                    Resolution / Work Notes
                  </label>
                  <textarea
                    id="detail-notes"
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Add inspection findings or resolution summary..."
                    className="form-textarea"
                    style={{ minHeight: 85 }}
                  />
                </div>

                <Button
                  variant="primary"
                  loading={savingManage}
                  onClick={handleSaveManagement}
                  className="w-full"
                >
                  Save Changes
                </Button>
              </CardBody>
            </Card>
          )}

          {/* Complaint History Timeline */}
          <Card>
            <CardHeader
              title="Status History"
              action={<Clock size={16} className="text-muted" />}
            />
            <CardBody>
              {(complaint.history || []).length === 0 ? (
                <p className="text-sm text-muted">No history entries yet.</p>
              ) : (
                <ul className="flex-col gap-3" style={{ listStyle: 'none' }}>
                  {[...complaint.history].reverse().map((h, i) => (
                    <li
                      key={`${h.at}-${i}`}
                      style={{
                        borderLeft: '2px solid var(--color-primary)',
                        paddingLeft: 12,
                      }}
                    >
                      <div className="text-sm font-semibold">{h.action}</div>
                      <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                        By {h.by} · {timeAgo(h.at)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          {/* Metadata Card */}
          <Card>
            <CardHeader title="Coordinates & Reporter" />
            <CardBody className="flex-col gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Reported By</span>
                <span className="font-semibold">{complaint.citizenName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Latitude</span>
                <span className="font-medium">{complaint.latitude}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Longitude</span>
                <span className="font-medium">{complaint.longitude}</span>
              </div>
              <Link to="/map" className="btn btn-secondary btn-sm w-full" style={{ marginTop: 8 }}>
                <MapPin size={14} /> Open on City Map
              </Link>
            </CardBody>
          </Card>

          {/* Related Complaints */}
          {relatedComplaints.length > 0 && (
            <Card>
              <CardHeader title="Related Complaints" />
              <CardBody className="flex-col gap-3">
                {relatedComplaints.map((rel) => (
                  <Link
                    key={rel.id}
                    to={`/complaints/${rel.id}`}
                    style={{
                      display: 'block',
                      paddingBottom: 10,
                      borderBottom: '1px solid var(--border-color)',
                    }}
                  >
                    <div className="font-semibold text-sm">{rel.title}</div>
                    <div className="flex items-center gap-2" style={{ marginTop: 5 }}>
                      <StatusBadge status={rel.status} />
                      <span className="text-xs text-muted">#{rel.id}</span>
                    </div>
                  </Link>
                ))}
              </CardBody>
            </Card>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Complaint"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteComplaint}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-secondary">
          Are you sure you want to permanently delete complaint{' '}
          <strong>#{complaint.id}</strong>? This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
