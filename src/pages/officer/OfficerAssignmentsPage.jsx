import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, MapPin, ExternalLink } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchComplaints,
  selectAllComplaints,
  selectComplaintsStatus,
} from '../../store/complaintsSlice';
import {
  Card,
  CardBody,
  StatusBadge,
  PriorityBadge,
  LoadingSpinner,
  EmptyState,
} from '../../components/common';
import { formatDate } from '../../utils/formatters';

export function OfficerAssignmentsPage() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const complaints = useSelector(selectAllComplaints);
  const status = useSelector(selectComplaintsStatus);
  const [tab, setTab] = useState('pending');

  useEffect(() => {
    if (status === 'idle') dispatch(fetchComplaints());
  }, [dispatch, status]);

  const mine = useMemo(
    () => (user?.officerId ? complaints.filter((c) => c.assignedOfficerId === user.officerId) : []),
    [complaints, user?.officerId]
  );

  const visible = useMemo(() => {
    if (tab === 'pending') return mine.filter((c) => c.status !== 'Resolved');
    if (tab === 'completed') return mine.filter((c) => c.status === 'Resolved');
    return mine;
  }, [mine, tab]);

  if (status === 'loading' && complaints.length === 0) {
    return <LoadingSpinner message="Loading assignments..." />;
  }

  return (
    <div className="flex-col gap-5">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Field Assignments</h1>
          <p className="page-subtitle">Filter between pending and completed work orders.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className={`btn btn-sm ${tab === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('pending')}
          >
            Pending ({mine.filter((c) => c.status !== 'Resolved').length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'completed' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('completed')}
          >
            Completed ({mine.filter((c) => c.status === 'Resolved').length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('all')}
          >
            All ({mine.length})
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={tab === 'pending' ? 'All caught up!' : 'No assignments found'}
          message="There are no complaints matching this filter right now."
        />
      ) : (
        <Card>
          <CardBody style={{ padding: 0 }}>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title & Location</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((c) => (
                    <tr key={c.id}>
                      <td className="font-semibold text-xs text-muted">#{c.id}</td>
                      <td style={{ minWidth: 240 }}>
                        <div className="font-semibold text-sm">{c.title}</div>
                        <div className="flex items-center gap-1 text-xs text-muted" style={{ marginTop: 3 }}>
                          <MapPin size={12} /> {c.address}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-neutral">{c.category}</span>
                      </td>
                      <td>
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="text-xs text-muted">{formatDate(c.updatedAt)}</td>
                      <td>
                        <Link to={`/complaints/${c.id}`} className="btn btn-secondary btn-sm">
                          <ExternalLink size={13} /> Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
