import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Phone,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common';
import { validateRegister } from '../../utils/validators';
import { ROLE_HOME } from '../../constants';

export function RegisterPage() {
  const { register, authLoading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    ward: '',
    role: 'citizen',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setSubmitError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateRegister(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      const user = await register(form);
      toast.success(`Account created! Welcome to CivicPulse, ${user.name}.`);
      navigate(ROLE_HOME[user.role] || '/dashboard', { replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Registration failed.');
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
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, lineHeight: 1.18, marginBottom: 14 }}>
            Join your city&apos;s civic improvement network.
          </h1>
          <p style={{ color: 'rgba(226, 232, 240, 0.82)', maxWidth: 420, lineHeight: 1.65 }}>
            Register as a citizen to report issues, or explore field officer and administrator
            workflows for capstone demonstration.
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
          <strong>Note:</strong> Role selection is enabled here solely to demonstrate role-based
          access control in this simulated academic environment.
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card" style={{ maxWidth: 490 }}>
          <div style={{ marginBottom: 22 }}>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Create an account</h2>
            <p className="text-muted text-sm" style={{ marginTop: 4 }}>
              Get started with CivicPulse in seconds
            </p>
          </div>

          {submitError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex-col gap-3" noValidate>
            <div className="form-group">
              <label htmlFor="reg-name" className="form-label">
                Full Name <span className="required">*</span>
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <User size={16} />
                </span>
                <input
                  id="reg-name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Aarav Sharma"
                  className={`form-input has-left ${errors.name ? 'error' : ''}`}
                />
              </div>
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="reg-email" className="form-label">
                Email Address <span className="required">*</span>
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Mail size={16} />
                </span>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className={`form-input has-left ${errors.email ? 'error' : ''}`}
                />
              </div>
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label htmlFor="reg-phone" className="form-label">Phone</label>
                <div className="input-with-icon">
                  <span className="input-icon-left">
                    <Phone size={15} />
                  </span>
                  <input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 00000"
                    className="form-input has-left"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="reg-role" className="form-label">
                  Account Role <span className="required">*</span>
                </label>
                <select
                  id="reg-role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className={`form-select ${errors.role ? 'error' : ''}`}
                >
                  <option value="citizen">Citizen</option>
                  <option value="officer">Field Officer (Demo)</option>
                  <option value="admin">Administrator (Demo)</option>
                </select>
                {errors.role && <span className="form-error">{errors.role}</span>}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-ward" className="form-label">Ward / Zone</label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <MapPin size={15} />
                </span>
                <input
                  id="reg-ward"
                  name="ward"
                  type="text"
                  value={form.ward}
                  onChange={handleChange}
                  placeholder="e.g., Ward 42 - Indiranagar"
                  className="form-input has-left"
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label htmlFor="reg-password" className="form-label">
                  Password <span className="required">*</span>
                </label>
                <div className="input-with-icon">
                  <span className="input-icon-left">
                    <Lock size={15} />
                  </span>
                  <input
                    id="reg-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Min 6 chars"
                    className={`form-input has-left has-right ${errors.password ? 'error' : ''}`}
                  />
                  <button
                    type="button"
                    className="input-icon-right"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password && <span className="form-error">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="reg-confirm" className="form-label">
                  Confirm Password <span className="required">*</span>
                </label>
                <input
                  id="reg-confirm"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                />
                {errors.confirmPassword && (
                  <span className="form-error">{errors.confirmPassword}</span>
                )}
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={authLoading}
              className="w-full"
              style={{ marginTop: 6 }}
            >
              Create Account
            </Button>
          </form>

          <p className="text-sm text-muted" style={{ marginTop: 18, textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold" style={{ color: 'var(--color-primary)' }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
