import api from './api';

export const bookmarkService = {
  async getByUser(userId) {
    const { data } = await api.get('/bookmarks', { params: { userId } });
    return data;
  },

  async add(userId, complaintId) {
    const payload = {
      id: `bmk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId,
      complaintId: String(complaintId),
      createdAt: new Date().toISOString(),
    };
    const { data } = await api.post('/bookmarks', payload);
    return data;
  },

  async remove(bookmarkId) {
    await api.delete(`/bookmarks/${bookmarkId}`);
    return bookmarkId;
  },
};
