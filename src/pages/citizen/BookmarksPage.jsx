import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bookmark, Compass } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { bookmarkService } from '../../services';
import {
  fetchComplaints,
  selectAllComplaints,
  selectComplaintsStatus,
} from '../../store/complaintsSlice';
import { ComplaintCard, EmptyState, LoadingSpinner } from '../../components/common';

export function BookmarksPage() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const toast = useToast();

  const complaints = useSelector(selectAllComplaints);
  const status = useSelector(selectComplaintsStatus);
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBookmarks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await bookmarkService.getByUser(user.id);
      setBookmarks(data);
    } catch {
      toast.error('Failed to load bookmarks.');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchComplaints());
    loadBookmarks();
  }, [dispatch, status, loadBookmarks]);

  const savedComplaints = useMemo(() => {
    const ids = new Set(bookmarks.map((b) => String(b.complaintId)));
    return complaints.filter((c) => ids.has(String(c.id)));
  }, [bookmarks, complaints]);

  const handleToggleBookmark = async (complaint) => {
    const existing = bookmarks.find((b) => String(b.complaintId) === String(complaint.id));
    if (!existing) return;
    setBookmarks((prev) => prev.filter((b) => b.id !== existing.id));
    try {
      await bookmarkService.remove(existing.id);
      toast.info('Removed from bookmarks.');
    } catch {
      loadBookmarks();
    }
  };

  if (loading && bookmarks.length === 0) {
    return <LoadingSpinner message="Loading saved bookmarks..." />;
  }

  return (
    <div className="flex-col gap-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Saved Bookmarks</h1>
          <p className="page-subtitle">Quick access to civic issues you are following closely.</p>
        </div>
      </div>

      {savedComplaints.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No bookmarks yet"
          message="Bookmark complaints from the Explorer or Detail pages to keep track of their progress."
          action={
            <Link to="/explore" className="btn btn-primary btn-sm">
              <Compass size={15} /> Browse Complaints
            </Link>
          }
        />
      ) : (
        <div className="complaints-grid">
          {savedComplaints.map((c) => (
            <ComplaintCard
              key={c.id}
              complaint={c}
              isBookmarked
              onToggleBookmark={handleToggleBookmark}
            />
          ))}
        </div>
      )}
    </div>
  );
}
