import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FileText,
  Clock,
  Loader2,
  CheckCircle2,
  FilePlus2,
  Compass,
  MapPin,
  Activity,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { activityService } from '../../services';
import {
  fetchComplaints,
  selectAllComplaints,
  selectComplaintsStatus,
  selectComplaintsError,
} from '../../store/complaintsSlice';
import {
  StatCard,
  Card,
  CardHeader,
  CardBody,
  ComplaintCard,
  LoadingSpinner,
  ErrorState,
  EmptyState,
} from '../../components/common';
import { timeAgo } from '../../utils/formatters';

export function CitizenDashboard() {
  const { user } = useAuth();
  const dispatch = useDispatch();

  const allComplaints = useSelector(selectAllComplaints);
  const status = useSelector(selectComplaintsStatus);
  const error = useSelector(selectComplaintsError);

  const { data: activityLogs = [] } = useFetch(() => activityService.getAll(), [], {
    initialData: [],
  });

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchComplaints());
    }
  }, [dispatch, status]);

  const myComplaints = useMemo(
    () => allComplaints.filter((c) => c.citizenId === user?.id),
    [allComplaints, user?.id]
  );

  const stats = useMemo(() => {
    const total = myComplaints.length;
    const pending = myComplaints.filter((c) => c.status === 'Reported').length;
    const inProgress = myComplaints.filter((c) => c.status === 'In Progress').length;
    const resolved = myComplaints.filter((c) => c.status === 'Resolved').length;
    return { total, pending, inProgress, resolved };
  }, [myComplaints]);

  const recentComplaints = useMemo(() => myComplaints.slice(0, 4), [myComplaints]);

  const myActivities = useMemo(() => {
    const ownedIds = new Set(myComplaints.map((c) => String(c.id)));
    return (activityLogs || [])
      .filter((a) => a.userId === user?.id || (a.complaintId && ownedIds.has(String(a.complaintId))))
      .slice(0, 6);
  }, [activityLogs, myComplaints, user?.id]);

  if (status === 'loading' && allComplaints.length === 0) {
    return <LoadingSpinner message="Loading your dashboard..." />;
  }

  if (status === 'failed' && allComplaints.length === 0) {
    return (
      <ErrorState
        title="Could not load dashboard data"
        message={error}
        onRetry={() => dispatch(fetchComplaints())}
      />
    );
  }

  return (
    <div className="flex-col gap-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">
            Track your submitted civic reports and stay updated on resolutions in{' '}
            {user?.ward || 'your neighborhood'}.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/map" className="btn btn-secondary">
            <MapPin size={16} /> View City Map
          </Link>
          <Link to="/report" className="btn btn-primary">
            <FilePlus2 size={16} /> Report an Issue
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="stat-grid">
        <StatCard
          label="Total Reports"
          value={stats.total}
          trend="Submitted by your account"
          icon={FileText}
          iconBg="var(--color-primary-soft)"
          iconColor="var(--color-primary)"
        />
        <StatCard
          label="Pending"
          value={stats.pending}
          trend="Awaiting officer assignment"
          icon={Clock}
          iconBg="var(--color-warning-soft)"
          iconColor="var(--color-warning)"
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          trend="Actively being resolved"
          icon={Loader2}
          iconBg="var(--color-info-soft)"
          iconColor="var(--color-info)"
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          trend="Completed infrastructure fixes"
          icon={CheckCircle2}
          iconBg="var(--color-success-soft)"
          iconColor="var(--color-success)"
        />
      </div>

      {/* Main Content */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(280px, 1fr)', gap: 20 }}>
        {/* Recent Complaints */}
        <section>
          <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>My Recent Complaints</h2>
            <Link
              to="/explore"
              className="text-sm font-semibold flex items-center gap-1"
              style={{ color: 'var(--color-primary)' }}
            >
              Explore all <ArrowRight size={14} />
            </Link>
          </div>

          {recentComplaints.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No complaints submitted yet"
              message="Spotted a pothole, broken streetlight, or leaking pipe? Report it in four quick steps."
              action={
                <Link to="/report" className="btn btn-primary btn-sm">
                  <FilePlus2 size={15} /> Report Your First Issue
                </Link>
              }
            />
          ) : (
            <div className="complaints-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))' }}>
              {recentComplaints.map((complaint) => (
                <ComplaintCard key={complaint.id} complaint={complaint} />
              ))}
            </div>
          )}
        </section>

        {/* Recent Activities */}
        <Card style={{ alignSelf: 'start' }}>
          <CardHeader
            title="Recent Activity"
            action={<Activity size={17} className="text-muted" />}
          />
          <CardBody>
            {myActivities.length === 0 ? (
              <p className="text-muted text-sm">No recent activity recorded yet.</p>
            ) : (
              <ul className="flex-col gap-3" style={{ listStyle: 'none' }}>
                {myActivities.map((item) => (
                  <li
                    key={item.id}
                    style={{
                      paddingBottom: 12,
                      borderBottom: '1px solid var(--border-color)',
                    }}
                  >
                    <div className="text-sm font-medium">{item.action}</div>
                    <div className="flex items-center justify-between" style={{ marginTop: 4 }}>
                      <span className="text-xs text-muted">{timeAgo(item.createdAt)}</span>
                      {item.complaintId && (
                        <Link
                          to={`/complaints/${item.complaintId}`}
                          className="text-xs font-semibold"
                          style={{ color: 'var(--color-primary)' }}
                        >
                          View #{item.complaintId}
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
