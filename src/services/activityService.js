import api from './api';

export const activityService = {
  async getAll() {
    const { data } = await api.get('/activityLogs');
    return [...data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async log({ userId, action, complaintId = null }) {
    const payload = {
      id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId,
      action,
      complaintId: complaintId ? String(complaintId) : null,
      createdAt: new Date().toISOString(),
    };
    const { data } = await api.post('/activityLogs', payload);
    return data;
  },
};
