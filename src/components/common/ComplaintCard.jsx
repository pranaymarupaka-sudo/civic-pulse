import { memo } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ThumbsUp, Bookmark, Calendar, ArrowRight } from 'lucide-react';
import { StatusBadge, PriorityBadge } from './Badge';
import { formatDate, getCategoryPlaceholder } from '../../utils/formatters';

/**
 * Memoized ComplaintCard prevents unnecessary re-renders when sibling filters or pages change.
 */
export const ComplaintCard = memo(function ComplaintCard({
  complaint,
  isBookmarked = false,
  hasUpvoted = false,
  onToggleBookmark,
  onUpvote,
  view = 'grid',
}) {
  const imageSrc = complaint.imageUrl || getCategoryPlaceholder(complaint.category);

  if (view === 'list') {
    return (
      <article className="card card-hover" style={{ padding: 16 }}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-4" style={{ flex: 1, minWidth: 240 }}>
            <img
              src={imageSrc}
              alt={complaint.category}
              style={{
                width: 88,
                height: 68,
                objectFit: 'cover',
                borderRadius: 'var(--radius-md)',
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 4 }}>
                <span className="text-xs font-semibold text-muted">#{complaint.id}</span>
                <StatusBadge status={complaint.status} />
                <PriorityBadge priority={complaint.priority} />
                <span className="badge badge-neutral">{complaint.category}</span>
              </div>
              <Link
                to={`/complaints/${complaint.id}`}
                className="font-bold"
                style={{ fontSize: '1rem', display: 'block' }}
              >
                {complaint.title}
              </Link>
              <div className="flex items-center gap-4 text-xs text-muted" style={{ marginTop: 6 }}>
                <span className="flex items-center gap-1">
                  <MapPin size={13} /> {complaint.address}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar size={13} /> {formatDate(complaint.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onUpvote && (
              <button
                type="button"
                className={`btn btn-sm ${hasUpvoted ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onUpvote(complaint)}
                aria-label={`Upvote complaint ${complaint.id}`}
              >
                <ThumbsUp size={14} /> {complaint.upvotes || 0}
              </button>
            )}
            {onToggleBookmark && (
              <button
                type="button"
                className={`btn btn-sm ${isBookmarked ? 'btn-navy' : 'btn-secondary'}`}
                onClick={() => onToggleBookmark(complaint)}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark complaint'}
              >
                <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            )}
            <Link to={`/complaints/${complaint.id}`} className="btn btn-sm btn-ghost">
              Details <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="card card-hover complaint-card">
      <Link to={`/complaints/${complaint.id}`} style={{ display: 'block', position: 'relative' }}>
        <img
          src={imageSrc}
          alt={complaint.title}
          className="complaint-card-img"
          loading="lazy"
        />
        <span
          className="badge"
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(15, 30, 54, 0.82)',
            color: '#fff',
          }}
        >
          #{complaint.id} · {complaint.category}
        </span>
      </Link>

      <div className="complaint-card-body">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <StatusBadge status={complaint.status} />
          <PriorityBadge priority={complaint.priority} />
        </div>

        <Link to={`/complaints/${complaint.id}`} className="complaint-card-title">
          {complaint.title}
        </Link>

        <p className="complaint-card-desc">{complaint.description}</p>

        <div className="flex items-center gap-1 text-xs text-muted" style={{ marginTop: 'auto' }}>
          <MapPin size={13} style={{ flexShrink: 0 }} />
          <span className="truncate">{complaint.address}</span>
        </div>

        <div
          className="flex items-center justify-between"
          style={{
            paddingTop: 10,
            borderTop: '1px solid var(--border-color)',
            marginTop: 4,
          }}
        >
          <div className="flex items-center gap-2">
            {onUpvote && (
              <button
                type="button"
                className={`btn btn-sm ${hasUpvoted ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onUpvote(complaint)}
                aria-label={`Upvote ${complaint.title}`}
              >
                <ThumbsUp size={13} /> {complaint.upvotes || 0}
              </button>
            )}
            {onToggleBookmark && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => onToggleBookmark(complaint)}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark complaint'}
                style={{ color: isBookmarked ? 'var(--color-primary)' : undefined }}
              >
                <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>
          <span className="text-xs text-muted">{formatDate(complaint.createdAt)}</span>
        </div>
      </div>
    </article>
  );
});
