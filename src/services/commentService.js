import api from './api';

export const commentService = {
  async getByComplaint(complaintId) {
    const { data } = await api.get('/comments', {
      params: { complaintId: String(complaintId) },
    });
    return data;
  },

  async create({ complaintId, parentId = null, userId, userName, userRole, text }) {
    const payload = {
      id: `cmt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      complaintId: String(complaintId),
      parentId,
      userId,
      userName,
      userRole,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    const { data } = await api.post('/comments', payload);
    return data;
  },

  async update(id, text) {
    const { data } = await api.patch(`/comments/${id}`, {
      text: text.trim(),
      editedAt: new Date().toISOString(),
    });
    return data;
  },

  async remove(id) {
    await api.delete(`/comments/${id}`);
    return id;
  },
};
