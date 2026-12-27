import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import complaintsReducer from '../store/complaintsSlice';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { NotificationProvider } from '../context/NotificationContext';
import { ReportIssuePage } from '../pages/citizen/ReportIssuePage';
import { ComplaintExplorerPage } from '../pages/ComplaintExplorerPage';
import { AUTH_STORAGE_KEY } from '../constants';

const MOCK_COMPLAINTS = [
  {
    id: '1021',
    title: 'Deep pothole near 100 Feet Road',
    description: 'Large road pothole causing traffic issues near signal.',
    category: 'Road Damage',
    priority: 'Critical',
    status: 'In Progress',
    address: 'Indiranagar, Bengaluru',
    latitude: 12.9784,
    longitude: 77.6408,
    citizenId: 'user-1',
    citizenName: 'Aarav Sharma',
    upvotes: 42,
    upvotedBy: [],
    createdAt: '2026-12-18T09:15:00.000Z',
    updatedAt: '2026-12-22T14:20:00.000Z',
    history: [],
  },
  {
    id: '1022',
    title: 'Overflowing garbage bin near metro',
    description: 'Commercial waste pile blocking pedestrian footpath.',
    category: 'Garbage',
    priority: 'High',
    status: 'Reported',
    address: 'CMH Road Metro, Bengaluru',
    latitude: 12.9786,
    longitude: 77.6387,
    citizenId: 'user-1',
    citizenName: 'Aarav Sharma',
    upvotes: 15,
    upvotedBy: [],
    createdAt: '2026-12-23T07:45:00.000Z',
    updatedAt: '2026-12-23T07:45:00.000Z',
    history: [],
  },
];

vi.mock('../services', () => ({
  complaintService: {
    getAll: vi.fn(() => Promise.resolve(MOCK_COMPLAINTS)),
    create: vi.fn((payload) =>
      Promise.resolve({
        ...payload,
        id: '1099',
        status: 'Reported',
        upvotes: 0,
        upvotedBy: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        history: [],
      })
    ),
    update: vi.fn((id, updates) =>
      Promise.resolve({ ...MOCK_COMPLAINTS[0], id, ...updates })
    ),
    remove: vi.fn((id) => Promise.resolve(id)),
  },
  officerService: { getAll: vi.fn(() => Promise.resolve([])) },
  bookmarkService: { getByUser: vi.fn(() => Promise.resolve([])) },
  notificationService: {
    getAll: vi.fn(() => Promise.resolve([])),
    create: vi.fn((p) => Promise.resolve({ ...p, id: 'n-1', read: false, createdAt: new Date().toISOString() })),
    markAsRead: vi.fn(),
    remove: vi.fn(),
  },
  activityService: {
    getAll: vi.fn(() => Promise.resolve([])),
    log: vi.fn(() => Promise.resolve({})),
  },
}));

function renderApp(ui, { initialEntries = ['/'] } = {}) {
  const store = configureStore({
    reducer: { complaints: complaintsReducer },
  });
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({ id: 'user-1', name: 'Aarav Sharma', email: 'citizen@civicpulse.gov', role: 'citizen' })
  );
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={initialEntries}>
          <ToastProvider>
            <AuthProvider>
              <NotificationProvider>{ui}</NotificationProvider>
            </AuthProvider>
          </ToastProvider>
        </MemoryRouter>
      </Provider>
    ),
  };
}

describe('Complaint Submission, Listing, Search & Updates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists complaints and filters them by category and search query', async () => {
    const user = userEvent.setup();
    renderApp(<ComplaintExplorerPage />, { initialEntries: ['/explore'] });

    expect(await screen.findByText(/Deep pothole near 100 Feet Road/i)).toBeInTheDocument();
    expect(screen.getByText(/Overflowing garbage bin near metro/i)).toBeInTheDocument();

    // Filter by category
    await user.selectOptions(screen.getByLabelText(/filter by category/i), 'Garbage');
    await waitFor(() => {
      expect(screen.queryByText(/Deep pothole near 100 Feet Road/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Overflowing garbage bin near metro/i)).toBeInTheDocument();
    });

    // Search query that matches nothing
    await user.type(screen.getByLabelText(/search complaints/i), 'nonexistent-xyz');
    await waitFor(() => {
      expect(screen.getByText(/No matching complaints/i)).toBeInTheDocument();
    });
  });

  it('completes the 4-step issue reporting workflow and submits complaint', async () => {
    const user = userEvent.setup();
    renderApp(
      <Routes>
        <Route path="/report" element={<ReportIssuePage />} />
        <Route path="/complaints/:id" element={<div>Complaint Created View</div>} />
      </Routes>,
      { initialEntries: ['/report'] }
    );

    // Step 1: Select category
    await user.click(screen.getByRole('radio', { name: /road damage/i }));
    await user.click(screen.getByRole('button', { name: /next step/i }));

    // Step 2: Details
    await user.type(screen.getByLabelText(/complaint title/i), 'Severe crack on main flyover');
    await user.type(
      screen.getByLabelText(/detailed description/i),
      'Large structural asphalt crack forming across the middle lane of the flyover.'
    );
    await user.click(screen.getByRole('button', { name: /next step/i }));

    // Step 3: Location
    await user.type(
      screen.getByLabelText(/street address/i),
      'Outer Ring Road Flyover, Bengaluru'
    );
    await user.click(screen.getByRole('button', { name: /next step/i }));

    // Step 4: Review & Confirm
    expect(screen.getByText('Severe crack on main flyover')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /submit complaint/i }));
    await user.click(screen.getByRole('button', { name: /confirm & submit/i }));

    await waitFor(() => {
      expect(screen.getByText('Complaint Created View')).toBeInTheDocument();
    });
  });

  it('updates complaint status in Redux store cleanly', () => {
    const initialState = {
      ids: ['1021'],
      entities: { 1021: MOCK_COMPLAINTS[0] },
      officers: [],
      status: 'succeeded',
      error: null,
      lastFetched: null,
    };

    const nextState = complaintsReducer(initialState, {
      type: 'complaints/complaintOptimisticallyUpdated',
      payload: { id: '1021', changes: { status: 'Resolved' } },
    });

    expect(nextState.entities['1021'].status).toBe('Resolved');
  });
});
