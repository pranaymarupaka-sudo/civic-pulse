import { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { notificationService } from '../services';
import { useAuth } from '../hooks/useAuth';
import { usePolling } from '../hooks/usePolling';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { PREFS_STORAGE_KEY } from '../constants';

export const NotificationContext = createContext(null);

const DEFAULT_PREFS = {
  statusUpdates: true,
  assignments: true,
  comments: true,
  resolutions: true,
  pollingEnabled: true,
};

export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [prefs, setPrefs] = useLocalStorage(PREFS_STORAGE_KEY, DEFAULT_PREFS);

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    try {
      setError(null);
      const all = await notificationService.getAll();
      const filtered = all.filter((n) => {
        if (n.userId && n.userId === user.id) return true;
        if (!n.userId && n.role === user.role) return true;
        if (user.role === 'admin' && n.role === 'admin') return true;
        return false;
      });
      setNotifications(filtered);
    } catch (err) {
      setError(err?.message || 'Could not load notifications');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isAuthenticated) {
      setLoading(true);
      fetchNotifications();
    } else {
      setNotifications([]);
    }
  }, [isAuthenticated, fetchNotifications]);

  // Periodically poll JSON Server for fresh notifications (with automatic cleanup)
  usePolling(fetchNotifications, 15000, isAuthenticated && prefs.pollingEnabled);

  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await notificationService.markAsRead(id);
    } catch {
      // revert if request fails
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)));
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await Promise.allSettled(unread.map((n) => notificationService.markAsRead(n.id)));
  }, [notifications]);

  const deleteNotification = useCallback(async (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    try {
      await notificationService.remove(id);
    } catch {
      fetchNotifications();
    }
  }, [fetchNotifications]);

  const createNotification = useCallback(
    async (payload) => {
      try {
        const created = await notificationService.create(payload);
        if (
          user &&
          (created.userId === user.id || (!created.userId && created.role === user.role))
        ) {
          setNotifications((prev) => [created, ...prev]);
        }
        return created;
      } catch {
        return null;
      }
    },
    [user]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      prefs,
      setPrefs,
      refresh: fetchNotifications,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      createNotification,
    }),
    [
      notifications,
      unreadCount,
      loading,
      error,
      prefs,
      setPrefs,
      fetchNotifications,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      createNotification,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return ctx;
}
