import api from './api';

export const complaintService = {
  async getAll(params = {}) {
    const { data } = await api.get('/complaints', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/complaints/${id}`);
    return data;
  },

  async create(payload) {
    const now = new Date().toISOString();
    const record = {
      id: String(Math.floor(1033 + (Date.now() % 8900))),
      title: payload.title,
      description: payload.description,
      category: payload.category,
      priority: payload.priority || 'Medium',
      status: 'Reported',
      address: payload.address,
      latitude: Number(payload.latitude),
      longitude: Number(payload.longitude),
      imageUrl: payload.imageUrl || '',
      citizenId: payload.citizenId,
      citizenName: payload.citizenName,
      assignedOfficerId: '',
      upvotes: 0,
      upvotedBy: [],
      resolutionNotes: '',
      createdAt: now,
      updatedAt: now,
      history: [
        {
          action: `Complaint submitted by ${payload.citizenName}`,
          status: 'Reported',
          by: payload.citizenName,
          at: now,
        },
      ],
    };
    const { data } = await api.post('/complaints', record);
    return data;
  },

  async update(id, updates) {
    const { data } = await api.patch(`/complaints/${id}`, {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    return data;
  },

  async remove(id) {
    await api.delete(`/complaints/${id}`);
    return id;
  },
};
