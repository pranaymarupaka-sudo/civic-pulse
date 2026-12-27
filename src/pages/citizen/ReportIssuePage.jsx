import { useReducer, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Construction,
  Trash2,
  Droplets,
  Lightbulb,
  Waves,
  AlertCircle,
  Upload,
  MapPin,
  Navigation,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Trash,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationContext';
import { createComplaint } from '../../store/complaintsSlice';
import { activityService } from '../../services';
import { Button, Card, CardBody, Modal, PriorityBadge } from '../../components/common';
import {
  CATEGORIES,
  DEFAULT_MAP_CENTER,
  DRAFT_STORAGE_KEY,
  PRIORITY_LIST,
} from '../../constants';
import { validateComplaintStep } from '../../utils/validators';

const CATEGORY_ICONS = {
  Construction,
  Trash2,
  Droplets,
  Lightbulb,
  Waves,
  AlertCircle,
};

const STEPS = [
  { id: 1, label: 'Category' },
  { id: 2, label: 'Details' },
  { id: 3, label: 'Location' },
  { id: 4, label: 'Review' },
];

const INITIAL_DRAFT = {
  category: '',
  priority: 'Medium',
  title: '',
  description: '',
  imageUrl: '',
  imageName: '',
  address: '',
  latitude: String(DEFAULT_MAP_CENTER.lat),
  longitude: String(DEFAULT_MAP_CENTER.lng),
};

function loadSavedDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? { ...INITIAL_DRAFT, ...JSON.parse(raw) } : INITIAL_DRAFT;
  } catch {
    return INITIAL_DRAFT;
  }
}

/**
 * Reducer manages multi-step complaint draft cleanly with immutable updates.
 */
function draftReducer(state, action) {
  switch (action.type) {
    case 'UPDATE_FIELD':
      return { ...state, [action.field]: action.value };
    case 'SET_COORDS':
      return {
        ...state,
        latitude: String(action.lat),
        longitude: String(action.lng),
      };
    case 'RESET':
      return { ...INITIAL_DRAFT };
    default:
      return state;
  }
}

export function ReportIssuePage() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { createNotification } = useNotifications();
  const { location, loading: geoLoading, error: geoError, requestLocation } = useGeolocation();

  const [step, setStep] = useState(1);
  const [formState, formDispatch] = useReducer(draftReducer, undefined, loadSavedDraft);
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Uncontrolled file input ref for image uploads
  const fileInputRef = useRef(null);

  // Automatically persist drafts to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formState));
    } catch {
      // ignore quota errors
    }
  }, [formState]);

  // Apply geolocation result when user detects current position
  useEffect(() => {
    if (location) {
      formDispatch({ type: 'SET_COORDS', lat: location.lat, lng: location.lng });
      if (location.isFallback) {
        toast.warning('Location denied — defaulted to city center coordinates.');
      } else {
        toast.success(`Coordinates detected: ${location.lat}, ${location.lng}`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  const handleField = (field, value) => {
    formDispatch({ type: 'UPDATE_FIELD', field, value });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 1024 * 1024) {
      toast.error('Image must be smaller than 1 MB for local JSON Server storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      handleField('imageUrl', reader.result);
      handleField('imageName', file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    handleField('imageUrl', '');
    handleField('imageName', '');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClearDraft = () => {
    formDispatch({ type: 'RESET' });
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setStep(1);
    setErrors({});
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.info('Draft cleared.');
  };

  const handleNext = () => {
    const stepErrors = validateComplaintStep(step, formState);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((prev) => Math.min(prev + 1, 4));
  };

  const handlePrev = () => {
    setErrors({});
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      const created = await dispatch(
        createComplaint({
          category: formState.category,
          priority: formState.priority,
          title: formState.title.trim(),
          description: formState.description.trim(),
          imageUrl: formState.imageUrl,
          address: formState.address.trim(),
          latitude: Number(formState.latitude),
          longitude: Number(formState.longitude),
          citizenId: user.id,
          citizenName: user.name,
        })
      ).unwrap();

      await Promise.allSettled([
        activityService.log({
          userId: user.id,
          action: `Submitted complaint #${created.id} — ${created.title}`,
          complaintId: created.id,
        }),
        createNotification({
          role: 'admin',
          type: 'status_change',
          title: `New ${created.priority} complaint #${created.id}`,
          message: `${user.name} reported '${created.title}' (${created.category}).`,
          complaintId: created.id,
        }),
      ]);

      localStorage.removeItem(DRAFT_STORAGE_KEY);
      formDispatch({ type: 'RESET' });
      setConfirmOpen(false);
      toast.success(`Complaint #${created.id} submitted successfully!`);
      navigate(`/complaints/${created.id}`);
    } catch (err) {
      toast.error(err || 'Failed to submit complaint. Please verify JSON Server is running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Report an Infrastructure Issue</h1>
          <p className="page-subtitle">
            Complete the 4 steps below. Your draft is saved automatically.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={handleClearDraft}>
          <Trash size={15} /> Clear Draft
        </Button>
      </div>

      {/* Stepper */}
      <div className="stepper" aria-label="Report progress">
        {STEPS.map((s) => {
          const isCompleted = step > s.id;
          const isActive = step === s.id;
          return (
            <div
              key={s.id}
              className={`stepper-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
            >
              <div className="stepper-circle">
                {isCompleted ? <Check size={16} /> : s.id}
              </div>
              <span className="stepper-label">{s.label}</span>
            </div>
          );
        })}
      </div>

      <Card>
        <CardBody>
          {/* STEP 1: CATEGORY */}
          {step === 1 && (
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 6 }}>
                Step 1: Choose Issue Category
              </h2>
              <p className="text-muted text-sm" style={{ marginBottom: 20 }}>
                Select the category that best describes the problem.
              </p>

              <div className="category-grid" role="radiogroup" aria-label="Issue category">
                {CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.icon] || AlertCircle;
                  const selected = formState.category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`category-option ${selected ? 'selected' : ''}`}
                      onClick={() => handleField('category', cat.id)}
                    >
                      <Icon size={28} style={{ color: selected ? 'var(--color-primary)' : cat.color }} />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
              {errors.category && (
                <div className="form-error" style={{ marginTop: 12 }}>
                  {errors.category}
                </div>
              )}

              <div className="form-group" style={{ marginTop: 24, maxWidth: 260 }}>
                <label htmlFor="report-priority" className="form-label">
                  Suggested Urgency / Priority
                </label>
                <select
                  id="report-priority"
                  value={formState.priority}
                  onChange={(e) => handleField('priority', e.target.value)}
                  className="form-select"
                >
                  {PRIORITY_LIST.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* STEP 2: DETAILS */}
          {step === 2 && (
            <div className="flex-col gap-4">
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 4 }}>
                  Step 2: Complaint Details
                </h2>
                <p className="text-muted text-sm">
                  Provide a clear title, description, and optional photo evidence.
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="report-title" className="form-label">
                  Complaint Title <span className="required">*</span>
                </label>
                <input
                  id="report-title"
                  type="text"
                  value={formState.title}
                  onChange={(e) => handleField('title', e.target.value)}
                  placeholder="e.g., Large pothole near Indiranagar Metro signal"
                  className={`form-input ${errors.title ? 'error' : ''}`}
                />
                {errors.title && <span className="form-error">{errors.title}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="report-desc" className="form-label">
                  Detailed Description <span className="required">*</span>
                </label>
                <textarea
                  id="report-desc"
                  value={formState.description}
                  onChange={(e) => handleField('description', e.target.value)}
                  placeholder="Describe the issue severity, how long it has existed, and any safety risks..."
                  className={`form-textarea ${errors.description ? 'error' : ''}`}
                />
                <span className="form-hint">{formState.description.length} characters</span>
                {errors.description && <span className="form-error">{errors.description}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="report-image" className="form-label">
                  Upload Photo Evidence (optional, max 1 MB)
                </label>
                <div
                  style={{
                    border: '2px dashed var(--border-strong)',
                    borderRadius: 'var(--radius-md)',
                    padding: 20,
                    textAlign: 'center',
                    background: 'var(--bg-surface-alt)',
                  }}
                >
                  <input
                    id="report-image"
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    style={{ display: 'none' }}
                  />
                  {formState.imageUrl ? (
                    <div className="flex-col items-center gap-3">
                      <img
                        src={formState.imageUrl}
                        alt="Complaint preview"
                        style={{
                          maxHeight: 220,
                          borderRadius: 'var(--radius-md)',
                          objectFit: 'cover',
                        }}
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted">{formState.imageName}</span>
                        <Button variant="secondary" size="sm" onClick={handleClearImage}>
                          Remove Image
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-col items-center gap-2">
                      <Upload size={28} className="text-muted" />
                      <p className="text-sm text-secondary">Upload a clear photo of the issue</p>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Choose Image File
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: LOCATION */}
          {step === 3 && (
            <div className="flex-col gap-4">
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 4 }}>
                  Step 3: Pin Location
                </h2>
                <p className="text-muted text-sm">
                  Enter the address or detect your GPS coordinates automatically.
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="report-address" className="form-label">
                  Street Address / Landmark <span className="required">*</span>
                </label>
                <div className="input-with-icon">
                  <span className="input-icon-left">
                    <MapPin size={16} />
                  </span>
                  <input
                    id="report-address"
                    type="text"
                    value={formState.address}
                    onChange={(e) => handleField('address', e.target.value)}
                    placeholder="e.g., 100 Feet Road near Metro Pillar 42"
                    className={`form-input has-left ${errors.address ? 'error' : ''}`}
                  />
                </div>
                {errors.address && <span className="form-error">{errors.address}</span>}
              </div>

              <div>
                <Button
                  variant="secondary"
                  loading={geoLoading}
                  onClick={() => requestLocation(true)}
                >
                  <Navigation size={15} /> Detect Current Location
                </Button>
                {geoError && (
                  <p className="text-xs" style={{ color: 'var(--color-warning)', marginTop: 6 }}>
                    {geoError}
                  </p>
                )}
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="report-lat" className="form-label">
                    Latitude <span className="required">*</span>
                  </label>
                  <input
                    id="report-lat"
                    type="number"
                    step="0.0001"
                    value={formState.latitude}
                    onChange={(e) => handleField('latitude', e.target.value)}
                    className={`form-input ${errors.latitude ? 'error' : ''}`}
                  />
                  {errors.latitude && <span className="form-error">{errors.latitude}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="report-lng" className="form-label">
                    Longitude <span className="required">*</span>
                  </label>
                  <input
                    id="report-lng"
                    type="number"
                    step="0.0001"
                    value={formState.longitude}
                    onChange={(e) => handleField('longitude', e.target.value)}
                    className={`form-input ${errors.longitude ? 'error' : ''}`}
                  />
                  {errors.longitude && <span className="form-error">{errors.longitude}</span>}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW */}
          {step === 4 && (
            <div className="flex-col gap-4">
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 4 }}>
                  Step 4: Review & Confirm
                </h2>
                <p className="text-muted text-sm">
                  Verify all details before submitting your complaint to the city desk.
                </p>
              </div>

              <div className="card" style={{ padding: 18, background: 'var(--bg-surface-alt)' }}>
                <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                  <span className="text-xs font-bold text-muted">CATEGORY & PRIORITY</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep(1)}>
                    <Edit3 size={13} /> Edit
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="badge badge-primary">{formState.category}</span>
                  <PriorityBadge priority={formState.priority} />
                </div>
              </div>

              <div className="card" style={{ padding: 18, background: 'var(--bg-surface-alt)' }}>
                <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                  <span className="text-xs font-bold text-muted">ISSUE DETAILS</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep(2)}>
                    <Edit3 size={13} /> Edit
                  </button>
                </div>
                <h3 className="font-bold" style={{ marginBottom: 6 }}>{formState.title}</h3>
                <p className="text-sm text-secondary">{formState.description}</p>
                {formState.imageUrl && (
                  <img
                    src={formState.imageUrl}
                    alt="Attached evidence"
                    style={{
                      marginTop: 12,
                      maxHeight: 180,
                      borderRadius: 'var(--radius-md)',
                      objectFit: 'cover',
                    }}
                  />
                )}
              </div>

              <div className="card" style={{ padding: 18, background: 'var(--bg-surface-alt)' }}>
                <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                  <span className="text-xs font-bold text-muted">LOCATION</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep(3)}>
                    <Edit3 size={13} /> Edit
                  </button>
                </div>
                <p className="text-sm font-medium">{formState.address}</p>
                <p className="text-xs text-muted" style={{ marginTop: 4 }}>
                  GPS: {formState.latitude}, {formState.longitude}
                </p>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div
            className="flex items-center justify-between"
            style={{ marginTop: 28, paddingTop: 18, borderTop: '1px solid var(--border-color)' }}
          >
            <Button variant="secondary" disabled={step === 1} onClick={handlePrev}>
              <ChevronLeft size={16} /> Previous
            </Button>

            {step < 4 ? (
              <Button variant="primary" onClick={handleNext}>
                Next Step <ChevronRight size={16} />
              </Button>
            ) : (
              <Button variant="primary" onClick={() => setConfirmOpen(true)}>
                <Check size={16} /> Submit Complaint
              </Button>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Confirmation Modal */}
      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Complaint Submission"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleConfirmSubmit}>
              Confirm & Submit
            </Button>
          </>
        }
      >
        <p className="text-sm text-secondary">
          Are you sure you want to submit <strong>&ldquo;{formState.title}&rdquo;</strong> under{' '}
          <strong>{formState.category}</strong>? City administrators will review and assign a field
          officer promptly.
        </p>
      </Modal>
    </div>
  );
}
