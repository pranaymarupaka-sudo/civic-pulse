import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common';
import { validateLogin } from '../../utils/validators';
import { ROLE_HOME } from '../../constants';

const DEMO_ACCOUNTS = [
  { label: 'Citizen', email: 'citizen@civicpulse.gov', password: 'citizen123', icon: Users },
  { label: 'Admin', email: 'admin@civicpulse.gov', password: 'admin123', icon: ShieldCheck },
  { label: 'Officer', email: 'officer@civicpulse.gov', password: 'officer123', icon: Wrench },
];

export function LoginPage() {
  const { login, authLoading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setSubmitError('');
  };

  const handleDemoFill = (account) => {
    setForm((prev) => ({ ...prev, email: account.email, password: account.password }));
    setErrors({});
    setSubmitError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateLogin(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      const user = await login(form.email, form.password, form.remember);
      toast.success(`Welcome back, ${user.name}!`);
      const redirectTo = location.state?.from?.pathname;
      if (redirectTo && redirectTo !== '/login') {
        navigate(redirectTo, { replace: true });
      } else {
        navigate(ROLE_HOME[user.role] || '/dashboard', { replace: true });
      }
    } catch (err) {
      setSubmitError(err.message || 'Sign in failed. Please try again.');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <Link to="/" className="brand-logo">
          <div className="brand-mark">
            <Building2 size={20} />
          </div>
          <span>CivicPulse</span>
        </Link>

        <div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 800, lineHeight: 1.18, marginBottom: 14 }}>
            Stronger cities start with transparent reporting.
          </h1>
          <p style={{ color: 'rgba(226, 232, 240, 0.82)', maxWidth: 420, lineHeight: 1.65 }}>
            Track every pothole, streetlight outage, water leak, and sanitation issue from
            submission to verified resolution.
          </p>
        </div>

        <div
          style={{
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.14)',
            borderRadius: 12,
            padding: 16,
            fontSize: '0.8rem',
            color: 'rgba(226,232,240,0.85)',
          }}
        >
          <strong>Educational Demo Notice:</strong> Authentication is simulated locally using
          JSON Server and browser storage. Do not reuse real passwords.
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Sign in to CivicPulse</h2>
            <p className="text-muted text-sm" style={{ marginTop: 4 }}>
              Access your role-based smart city dashboard
            </p>
          </div>

          {/* Quick Demo Buttons */}
          <div style={{ marginBottom: 20 }}>
            <div className="text-xs font-semibold text-muted" style={{ marginBottom: 8 }}>
              Quick fill demo credentials:
            </div>
            <div className="flex gap-2 flex-wrap">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.label}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDemoFill(acc)}
                  >
                    <Icon size={14} /> {acc.label}
                  </button>
                );
              })}
            </div>
          </div>

          {submitError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex-col gap-4" noValidate>
            <div className="form-group">
              <label htmlFor="login-email" className="form-label">
                Email Address <span className="required">*</span>
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Mail size={16} />
                </span>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@civicpulse.gov"
                  className={`form-input has-left ${errors.email ? 'error' : ''}`}
                />
              </div>
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="login-password" className="form-label">
                Password <span className="required">*</span>
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Lock size={16} />
                </span>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter password"
                  className={`form-input has-left has-right ${errors.password ? 'error' : ''}`}
                />
                <button
                  type="button"
                  className="input-icon-right"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <label
              className="flex items-center gap-2 text-sm text-secondary"
              style={{ cursor: 'pointer' }}
            >
              <input
                type="checkbox"
                name="remember"
                checked={form.remember}
                onChange={handleChange}
              />
              Remember me on this device
            </label>

            <Button type="submit" variant="primary" size="lg" loading={authLoading} className="w-full">
              Sign In
            </Button>
          </form>

          <p className="text-sm text-muted" style={{ marginTop: 22, textAlign: 'center' }}>
            New to CivicPulse?{' '}
            <Link to="/register" className="font-semibold" style={{ color: 'var(--color-primary)' }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
