import api from './api';

export const officerService = {
  async getAll() {
    const { data } = await api.get('/officers');
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/officers/${id}`);
    return data;
  },
};
