import { Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  ShieldCheck,
  BarChart3,
  Wrench,
  Users,
  ArrowRight,
  CheckCircle2,
  Bell,
  KanbanSquare,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLE_HOME } from '../constants';

const FEATURES = [
  {
    icon: MapPin,
    title: 'Interactive Issue Map',
    desc: 'Pin exact road, water, lighting, and drainage issues using live geolocation and OpenStreetMap markers.',
  },
  {
    icon: KanbanSquare,
    title: 'Admin Kanban Dispatch',
    desc: 'Drag-and-drop complaints across Reported, In Progress, and Resolved columns with instant officer assignment.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics',
    desc: 'Monitor monthly complaint volume, category breakdowns, resolution rates, and field officer performance.',
  },
  {
    icon: Bell,
    title: 'Smart Notifications',
    desc: 'Automated alerts notify citizens and officers whenever statuses change, comments arrive, or work concludes.',
  },
];

const WORKFLOW = [
  { step: '01', title: 'Citizens Report', desc: '4-step guided form captures category, photo, description, and GPS coordinates.' },
  { step: '02', title: 'Admins Triage', desc: 'Administrators set priority, review history, and assign the right field officer.' },
  { step: '03', title: 'Officers Resolve', desc: 'Field teams inspect sites, log progress notes, and mark issues resolved.' },
  { step: '04', title: 'City Tracks Impact', desc: 'Citizens verify updates and leadership monitors live resolution analytics.' },
];

export function LandingPage() {
  const { isAuthenticated, role } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app)' }}>
      {/* Hero */}
      <section className="landing-hero">
        <div className="container">
          <nav
            className="flex items-center justify-between flex-wrap gap-4"
            style={{ marginBottom: 64 }}
            aria-label="Landing navigation"
          >
            <div className="brand-logo">
              <div className="brand-mark">
                <Building2 size={20} />
              </div>
              <span>CivicPulse</span>
            </div>

            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <Link to={ROLE_HOME[role] || '/dashboard'} className="btn btn-primary">
                  Go to Dashboard <ArrowRight size={16} />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="btn"
                    style={{
                      background: 'rgba(255,255,255,0.1)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.22)',
                    }}
                  >
                    Sign In
                  </Link>
                  <Link to="/register" className="btn btn-primary">
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </nav>

          <div className="grid-2" style={{ alignItems: 'center', gap: 48 }}>
            <div>
              <span
                className="badge"
                style={{
                  background: 'rgba(20, 184, 166, 0.2)',
                  color: '#5eead4',
                  marginBottom: 18,
                  padding: '5px 12px',
                }}
              >
                Smart City Infrastructure Platform
              </span>
              <h1
                style={{
                  fontSize: 'clamp(2.1rem, 4.5vw, 3.35rem)',
                  fontWeight: 800,
                  lineHeight: 1.12,
                  letterSpacing: '-0.03em',
                  marginBottom: 18,
                }}
              >
                Report civic issues. Coordinate faster resolutions.
              </h1>
              <p
                style={{
                  fontSize: '1.08rem',
                  color: 'rgba(226, 232, 240, 0.88)',
                  maxWidth: 520,
                  marginBottom: 30,
                  lineHeight: 1.65,
                }}
              >
                CivicPulse connects residents, city administrators, and field officers in one
                transparent workspace for smarter, more responsive urban maintenance.
              </p>

              <div className="flex items-center gap-3 flex-wrap">
                <Link
                  to={isAuthenticated ? '/report' : '/register'}
                  className="btn btn-primary btn-lg"
                >
                  Report an Issue <ArrowRight size={18} />
                </Link>
                <Link
                  to="/login"
                  className="btn btn-lg"
                  style={{
                    background: 'rgba(255,255,255,0.1)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.22)',
                  }}
                >
                  Try Demo Roles
                </Link>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                borderRadius: 20,
                padding: 28,
                backdropFilter: 'blur(8px)',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: '#5eead4', marginBottom: 14, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Three Dedicated Role Workspaces
              </div>
              <div className="flex-col gap-3">
                {[
                  { icon: Users, title: 'Citizen Portal', desc: 'Report issues, upload photos, upvote, comment, and track status live.' },
                  { icon: ShieldCheck, title: 'Administrator Console', desc: 'Triage via Kanban board, assign officers, and inspect city analytics.' },
                  { icon: Wrench, title: 'Field Officer Workspace', desc: 'View assigned repairs, update progress notes, and mark resolutions.' },
                ].map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    style={{
                      display: 'flex',
                      gap: 14,
                      padding: 14,
                      borderRadius: 12,
                      background: 'rgba(9, 19, 38, 0.45)',
                    }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: 'rgba(20, 184, 166, 0.2)',
                        color: '#5eead4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <div>
                      <div className="font-bold" style={{ fontSize: '0.95rem' }}>{title}</div>
                      <div style={{ fontSize: '0.82rem', color: 'rgba(226,232,240,0.78)' }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container" style={{ padding: '72px 24px 48px' }}>
        <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 44px' }}>
          <h2 style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Built for Modern Urban Operations
          </h2>
          <p className="text-muted" style={{ marginTop: 10 }}>
            Every workflow runs on simulated REST APIs with Redux Toolkit state management,
            Context API, custom React hooks, interactive maps, and live charts.
          </p>
        </div>

        <div className="grid-2" style={{ gap: 20 }}>
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card card-hover" style={{ padding: 26 }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 12,
                  background: 'var(--color-primary-soft)',
                  color: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16,
                }}
              >
                <Icon size={22} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 8 }}>{title}</h3>
              <p className="text-secondary text-sm" style={{ lineHeight: 1.6 }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section className="container" style={{ padding: '32px 24px 72px' }}>
        <div className="card" style={{ padding: 32 }}>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: 24 }}>
            End-to-End Resolution Workflow
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 20,
            }}
          >
            {WORKFLOW.map((item) => (
              <div key={item.step}>
                <div
                  className="font-bold"
                  style={{ color: 'var(--color-primary)', fontSize: '0.85rem', marginBottom: 6 }}
                >
                  STEP {item.step}
                </div>
                <div className="flex items-center gap-2 font-bold" style={{ marginBottom: 6 }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--color-emerald)' }} />
                  {item.title}
                </div>
                <p className="text-sm text-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid var(--border-color)',
          background: 'var(--bg-surface)',
          padding: '22px 0',
        }}
      >
        <div className="container flex items-center justify-between flex-wrap gap-3 text-sm text-muted">
          <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
            <Building2 size={17} style={{ color: 'var(--color-primary)' }} /> CivicPulse Platform
          </div>
          <span>React.js Capstone Project · Simulated backend via JSON Server</span>
        </div>
      </footer>
    </div>
  );
}
