import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLE_HOME } from '../constants';

export function NotFoundPage() {
  const { isAuthenticated, role } = useAuth();

  return (
    <div
      style={{
        minHeight: '75vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: 24,
        gap: 14,
      }}
    >
      <div className="state-icon" style={{ width: 68, height: 68 }}>
        <Compass size={32} />
      </div>
      <h1 style={{ fontSize: '2.2rem', fontWeight: 800 }}>404 — Page Not Found</h1>
      <p className="text-muted" style={{ maxWidth: 420 }}>
        The page you are looking for does not exist or you may not have permission to view it.
      </p>
      <Link
        to={isAuthenticated ? ROLE_HOME[role] || '/dashboard' : '/'}
        className="btn btn-primary"
      >
        Return Home
      </Link>
    </div>
  );
}
