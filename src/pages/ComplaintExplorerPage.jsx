import { useEffect, useState, useMemo, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Search,
  LayoutGrid,
  List,
  RotateCcw,
  FilePlus2,
  Compass,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { usePagination } from '../hooks/usePagination';
import { useToast } from '../context/ToastContext';
import { bookmarkService } from '../services';
import {
  fetchComplaints,
  updateComplaint,
  complaintOptimisticallyUpdated,
  selectAllComplaints,
  selectComplaintsStatus,
  selectComplaintsError,
} from '../store/complaintsSlice';
import {
  ComplaintCard,
  Pagination,
  LoadingSpinner,
  ErrorState,
  EmptyState,
  Button,
} from '../components/common';
import {
  CATEGORY_LIST,
  PRIORITY_LIST,
  STATUS_LIST,
  SORT_OPTIONS,
} from '../constants';
import { getPriorityRank } from '../utils/formatters';

export function ComplaintExplorerPage() {
  const { user, role } = useAuth();
  const dispatch = useDispatch();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const complaints = useSelector(selectAllComplaints);
  const status = useSelector(selectComplaintsStatus);
  const error = useSelector(selectComplaintsError);

  // Sync filters from URL search params
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const debouncedQuery = useDebounce(searchInput, 280);

  const category = searchParams.get('category') || '';
  const priority = searchParams.get('priority') || '';
  const complaintStatus = searchParams.get('status') || '';
  const sort = searchParams.get('sort') || 'date_desc';
  const view = searchParams.get('view') || 'grid';

  const [bookmarks, setBookmarks] = useState([]);

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchComplaints());
    }
  }, [dispatch, status]);

  useEffect(() => {
    if (!user) return;
    bookmarkService
      .getByUser(user.id)
      .then(setBookmarks)
      .catch(() => {});
  }, [user]);

  const updateParam = useCallback(
    (key, value) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) {
            next.set(key, value);
          } else {
            next.delete(key);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // Keep URL 'q' synchronized with debounced input
  useEffect(() => {
    const currentQ = searchParams.get('q') || '';
    if (debouncedQuery !== currentQ) {
      updateParam('q', debouncedQuery.trim());
    }
  }, [debouncedQuery, searchParams, updateParam]);

  const handleResetFilters = useCallback(() => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => String(b.complaintId))),
    [bookmarks]
  );

  // Derived filtered + sorted complaints
  const filteredComplaints = useMemo(() => {
    const query = debouncedQuery.trim().toLowerCase();

    const filtered = complaints.filter((c) => {
      if (category && c.category !== category) return false;
      if (priority && c.priority !== priority) return false;
      if (complaintStatus && c.status !== complaintStatus) return false;
      if (query) {
        const haystack = `${c.id} ${c.title} ${c.description} ${c.address} ${c.category}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case 'date_asc':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case 'upvotes_desc':
          return (b.upvotes || 0) - (a.upvotes || 0);
        case 'priority_desc':
          return getPriorityRank(b.priority) - getPriorityRank(a.priority);
        case 'date_desc':
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });
  }, [complaints, category, priority, complaintStatus, debouncedQuery, sort]);

  const { currentPage, totalPages, paginatedItems, goToPage } = usePagination(
    filteredComplaints,
    6
  );

  // Optimistic upvote toggle
  const handleUpvote = useCallback(
    async (complaint) => {
      if (!user) return;
      const prevUpvotedBy = complaint.upvotedBy || [];
      const alreadyUpvoted = prevUpvotedBy.includes(user.id);
      const nextUpvotedBy = alreadyUpvoted
        ? prevUpvotedBy.filter((id) => id !== user.id)
        : [...prevUpvotedBy, user.id];
      const nextUpvotes = Math.max(0, (complaint.upvotes || 0) + (alreadyUpvoted ? -1 : 1));

      dispatch(
        complaintOptimisticallyUpdated({
          id: complaint.id,
          changes: { upvotes: nextUpvotes, upvotedBy: nextUpvotedBy },
        })
      );

      try {
        await dispatch(
          updateComplaint({
            id: complaint.id,
            updates: { upvotes: nextUpvotes, upvotedBy: nextUpvotedBy },
          })
        ).unwrap();
      } catch {
        // Revert optimistic update on failure
        dispatch(
          complaintOptimisticallyUpdated({
            id: complaint.id,
            changes: { upvotes: complaint.upvotes, upvotedBy: prevUpvotedBy },
          })
        );
        toast.error('Could not update upvote.');
      }
    },
    [dispatch, user, toast]
  );

  const handleToggleBookmark = useCallback(
    async (complaint) => {
      if (!user) return;
      const existing = bookmarks.find((b) => String(b.complaintId) === String(complaint.id));
      if (existing) {
        setBookmarks((prev) => prev.filter((b) => b.id !== existing.id));
        try {
          await bookmarkService.remove(existing.id);
          toast.info('Removed from bookmarks.');
        } catch {
          setBookmarks((prev) => [...prev, existing]);
        }
      } else {
        try {
          const added = await bookmarkService.add(user.id, complaint.id);
          setBookmarks((prev) => [...prev, added]);
          toast.success('Saved to bookmarks.');
        } catch {
          toast.error('Failed to save bookmark.');
        }
      }
    },
    [bookmarks, user, toast]
  );

  const hasActiveFilters = Boolean(category || priority || complaintStatus || debouncedQuery);

  if (status === 'loading' && complaints.length === 0) {
    return <LoadingSpinner message="Loading city complaints..." />;
  }

  if (status === 'failed' && complaints.length === 0) {
    return (
      <ErrorState
        title="Unable to load complaints"
        message={error}
        onRetry={() => dispatch(fetchComplaints())}
      />
    );
  }

  return (
    <div className="flex-col gap-5">
      <div className="page-header">
        <div>
          <h1 className="page-title">Complaint Explorer</h1>
          <p className="page-subtitle">
            Browse, search, filter, and upvote {complaints.length} city infrastructure reports.
          </p>
        </div>
        {role === 'citizen' && (
          <Link to="/report" className="btn btn-primary">
            <FilePlus2 size={16} /> Report Issue
          </Link>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="card" style={{ padding: 16 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(220px, 1.8fr) repeat(4, minmax(130px, 1fr))',
            gap: 12,
          }}
        >
          <div className="input-with-icon">
            <span className="input-icon-left">
              <Search size={16} />
            </span>
            <input
              type="search"
              aria-label="Search complaints"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by ID, title, address..."
              className="form-input has-left"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => updateParam('category', e.target.value)}
            className="form-select"
          >
            <option value="">All Categories</option>
            {CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => updateParam('priority', e.target.value)}
            className="form-select"
          >
            <option value="">All Priorities</option>
            {PRIORITY_LIST.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={complaintStatus}
            onChange={(e) => updateParam('status', e.target.value)}
            className="form-select"
          >
            <option value="">All Statuses</option>
            {STATUS_LIST.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort complaints"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="form-select"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div
          className="flex items-center justify-between flex-wrap gap-3"
          style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted">
              Showing <strong>{filteredComplaints.length}</strong> result
              {filteredComplaints.length === 1 ? '' : 's'}
            </span>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={handleResetFilters}>
                <RotateCcw size={13} /> Clear filters
              </Button>
            )}
          </div>

          <div className="flex items-center gap-1" role="group" aria-label="View layout">
            <button
              type="button"
              className={`btn btn-sm ${view === 'grid' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => updateParam('view', 'grid')}
              aria-pressed={view === 'grid'}
            >
              <LayoutGrid size={14} /> Grid
            </button>
            <button
              type="button"
              className={`btn btn-sm ${view === 'list' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => updateParam('view', 'list')}
              aria-pressed={view === 'list'}
            >
              <List size={14} /> List
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {paginatedItems.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No matching complaints"
          message="Try adjusting your search query or clearing the active filters."
          action={
            hasActiveFilters && (
              <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            )
          }
        />
      ) : view === 'list' ? (
        <div className="flex-col gap-3">
          {paginatedItems.map((complaint) => (
            <ComplaintCard
              key={complaint.id}
              complaint={complaint}
              view="list"
              isBookmarked={bookmarkedIds.has(String(complaint.id))}
              hasUpvoted={(complaint.upvotedBy || []).includes(user?.id)}
              onToggleBookmark={handleToggleBookmark}
              onUpvote={handleUpvote}
            />
          ))}
        </div>
      ) : (
        <div className="complaints-grid">
          {paginatedItems.map((complaint) => (
            <ComplaintCard
              key={complaint.id}
              complaint={complaint}
              view="grid"
              isBookmarked={bookmarkedIds.has(String(complaint.id))}
              hasUpvoted={(complaint.upvotedBy || []).includes(user?.id)}
              onToggleBookmark={handleToggleBookmark}
              onUpvote={handleUpvote}
            />
          ))}
        </div>
      )}

      <div style={{ marginTop: 8 }}>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => {
            goToPage(page);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>
    </div>
  );
}
