import api from './api';

export const notificationService = {
  async getAll(params = {}) {
    const { data } = await api.get('/notifications', { params });
    return [...data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async create(payload) {
    const record = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: payload.userId || null,
      role: payload.role || null,
      type: payload.type || 'info',
      title: payload.title,
      message: payload.message,
      complaintId: payload.complaintId ? String(payload.complaintId) : null,
      read: false,
      createdAt: new Date().toISOString(),
    };
    const { data } = await api.post('/notifications', record);
    return data;
  },

  async markAsRead(id) {
    const { data } = await api.patch(`/notifications/${id}`, { read: true });
    return data;
  },

  async remove(id) {
    await api.delete(`/notifications/${id}`);
    return id;
  },
};
