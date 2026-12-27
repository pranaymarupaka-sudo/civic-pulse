import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { ProtectedRoute } from '../routes/ProtectedRoute';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { authService } from '../services';
import { AUTH_STORAGE_KEY } from '../constants';

vi.mock('../services', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    updateProfile: vi.fn(),
  },
}));

function renderWithProviders(ui, { initialEntries = ['/login'] } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Authentication & Protected Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows validation errors on empty login submission', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByText(/email address is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
  });

  it('logs in a citizen and redirects to citizen dashboard', async () => {
    const user = userEvent.setup();
    authService.login.mockResolvedValueOnce({
      id: 'user-1',
      name: 'Aarav Sharma',
      email: 'citizen@civicpulse.gov',
      role: 'citizen',
    });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<div>Citizen Dashboard Home</div>} />
      </Routes>
    );

    await user.type(screen.getByLabelText(/email address/i), 'citizen@civicpulse.gov');
    await user.type(screen.getByLabelText(/^password/i), 'citizen123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Citizen Dashboard Home')).toBeInTheDocument();
    });
    expect(authService.login).toHaveBeenCalledWith('citizen@civicpulse.gov', 'citizen123');
  });

  it('validates registration form password mismatch', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { initialEntries: ['/register'] });

    await user.type(screen.getByLabelText(/full name/i), 'Test Citizen');
    await user.type(screen.getByLabelText(/email address/i), 'new@civicpulse.gov');
    await user.type(screen.getByLabelText(/^password/i), 'secret123');
    await user.type(screen.getByLabelText(/confirm password/i), 'different123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated users away from protected routes', () => {
    renderWithProviders(
      <Routes>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['citizen']}>
              <div>Secret Dashboard</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login Redirect Page</div>} />
      </Routes>,
      { initialEntries: ['/dashboard'] }
    );

    expect(screen.getByText('Login Redirect Page')).toBeInTheDocument();
  });

  it('blocks a citizen from accessing administrator routes', () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ id: 'user-1', name: 'Aarav', email: 'a@b.com', role: 'citizen' })
    );

    renderWithProviders(
      <Routes>
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <div>Admin Only Area</div>
            </ProtectedRoute>
          }
        />
        <Route path="/dashboard" element={<div>Citizen Safe Area</div>} />
      </Routes>,
      { initialEntries: ['/admin/dashboard'] }
    );

    expect(screen.queryByText('Admin Only Area')).not.toBeInTheDocument();
    expect(screen.getByText('Citizen Safe Area')).toBeInTheDocument();
  });
});
