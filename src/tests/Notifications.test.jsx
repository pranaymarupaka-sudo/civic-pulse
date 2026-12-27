import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { NotificationProvider } from '../context/NotificationContext';
import { NotificationsPage } from '../pages/NotificationsPage';
import { notificationService } from '../services';
import { AUTH_STORAGE_KEY } from '../constants';

const MOCK_NOTIFS = [
  {
    id: 'n-1',
    userId: 'user-1',
    role: 'citizen',
    type: 'resolved',
    title: 'Complaint #1024 Resolved',
    message: 'Streetlight repair has been completed.',
    complaintId: '1024',
    read: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'n-2',
    userId: 'user-1',
    role: 'citizen',
    type: 'comment',
    title: 'New comment on #1021',
    message: 'Officer posted an inspection update.',
    complaintId: '1021',
    read: true,
    createdAt: new Date().toISOString(),
  },
];

vi.mock('../services', () => ({
  notificationService: {
    getAll: vi.fn(() => Promise.resolve(MOCK_NOTIFS)),
    markAsRead: vi.fn((id) => Promise.resolve({ id, read: true })),
    remove: vi.fn((id) => Promise.resolve(id)),
    create: vi.fn(),
  },
}));

describe('Notifications Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ id: 'user-1', name: 'Aarav Sharma', email: 'citizen@civicpulse.gov', role: 'citizen' })
    );
  });

  it('displays notifications, filters unread, and marks one as read', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <NotificationProvider>
              <NotificationsPage />
            </NotificationProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Complaint #1024 Resolved')).toBeInTheDocument();
    expect(screen.getByText('New comment on #1021')).toBeInTheDocument();

    // Filter to unread only
    await user.click(screen.getByRole('button', { name: /unread \(1\)/i }));
    expect(screen.getByText('Complaint #1024 Resolved')).toBeInTheDocument();
    expect(screen.queryByText('New comment on #1021')).not.toBeInTheDocument();

    // Mark as read
    await user.click(screen.getByRole('button', { name: /mark as read/i }));
    await waitFor(() => {
      expect(notificationService.markAsRead).toHaveBeenCalledWith('n-1');
      expect(screen.getByText(/all caught up/i)).toBeInTheDocument();
    });
  });
});
