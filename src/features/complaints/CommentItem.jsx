import { useState } from 'react';
import { Reply, Edit2, Trash2, Check, X } from 'lucide-react';
import { getInitials, timeAgo } from '../../utils/formatters';
import { ROLE_LABELS } from '../../constants';
import { Button } from '../../components/common';

/**
 * Recursive CommentItem renders threaded replies to arbitrary depth.
 */
export function CommentItem({
  comment,
  allComments,
  currentUser,
  depth = 0,
  onReply,
  onEdit,
  onDelete,
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.text);
  const [busy, setBusy] = useState(false);

  const isOwner = currentUser?.id === comment.userId;
  const canDelete = isOwner || currentUser?.role === 'admin';
  const replies = allComments
    .filter((c) => c.parentId === comment.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const submitReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setBusy(true);
    try {
      await onReply(comment.id, replyText.trim());
      setReplyText('');
      setReplyOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    if (!editText.trim()) return;
    setBusy(true);
    try {
      await onEdit(comment.id, editText.trim());
      setIsEditing(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={depth === 0 ? 'comment-root' : 'comment-item'}>
      <div className="flex gap-3">
        <div className="avatar avatar-sm" style={{ marginTop: 2 }}>
          {getInitials(comment.userName)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-sm">{comment.userName}</span>
            <span
              className={`badge ${
                comment.userRole === 'admin'
                  ? 'badge-critical'
                  : comment.userRole === 'officer'
                    ? 'badge-primary'
                    : 'badge-neutral'
              }`}
              style={{ fontSize: '0.68rem', padding: '1px 7px' }}
            >
              {ROLE_LABELS[comment.userRole] || 'Citizen'}
            </span>
            <span className="text-xs text-muted">
              {timeAgo(comment.createdAt)}
              {comment.editedAt ? ' (edited)' : ''}
            </span>
          </div>

          {isEditing ? (
            <form onSubmit={submitEdit} className="flex-col gap-2" style={{ marginTop: 8 }}>
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="form-textarea"
                style={{ minHeight: 70 }}
                aria-label="Edit comment"
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" variant="primary" loading={busy}>
                  <Check size={13} /> Save
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setIsEditing(false);
                    setEditText(comment.text);
                  }}
                >
                  <X size={13} /> Cancel
                </Button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-secondary" style={{ marginTop: 5, whiteSpace: 'pre-wrap' }}>
              {comment.text}
            </p>
          )}

          {!isEditing && (
            <div className="flex items-center gap-3" style={{ marginTop: 8 }}>
              {depth < 4 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 6px', fontSize: '0.78rem' }}
                  onClick={() => setReplyOpen((prev) => !prev)}
                >
                  <Reply size={13} /> Reply
                </button>
              )}
              {isOwner && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 6px', fontSize: '0.78rem' }}
                  onClick={() => setIsEditing(true)}
                >
                  <Edit2 size={13} /> Edit
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 6px', fontSize: '0.78rem', color: 'var(--color-danger)' }}
                  onClick={() => onDelete(comment.id)}
                >
                  <Trash2 size={13} /> Delete
                </button>
              )}
            </div>
          )}

          {replyOpen && (
            <form onSubmit={submitReply} className="flex-col gap-2" style={{ marginTop: 10 }}>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to ${comment.userName}...`}
                className="form-textarea"
                style={{ minHeight: 68 }}
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" variant="primary" loading={busy}>
                  Post Reply
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setReplyOpen(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}

          {replies.length > 0 && (
            <div style={{ marginTop: 8 }}>
              {replies.map((reply) => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  allComments={allComments}
                  currentUser={currentUser}
                  depth={depth + 1}
                  onReply={onReply}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
