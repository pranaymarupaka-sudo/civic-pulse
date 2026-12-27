import api from './api';

export const authService = {
  async login(email, password) {
    const normalizedEmail = email.trim().toLowerCase();
    const { data: users } = await api.get('/users', {
      params: { email: normalizedEmail },
    });
    const matched = users.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );
    if (!matched) {
      throw new Error('Invalid email or password. Please check your credentials.');
    }
    const { password: _ignored, ...safeUser } = matched;
    return safeUser;
  },

  async register({ name, email, password, role = 'citizen', phone = '', ward = '' }) {
    const normalizedEmail = email.trim().toLowerCase();
    const { data: existing } = await api.get('/users', {
      params: { email: normalizedEmail },
    });
    if (existing.length > 0) {
      throw new Error('An account with this email already exists.');
    }

    const newUser = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      phone: phone.trim(),
      ward: ward.trim() || (role === 'admin' ? 'City Operations HQ' : 'Unassigned Ward'),
      createdAt: new Date().toISOString(),
    };

    const { data: created } = await api.post('/users', newUser);

    if (role === 'officer') {
      const officerPayload = {
        id: `off-${Date.now()}`,
        userId: created.id,
        name: created.name,
        email: created.email,
        phone: created.phone || '+91 90000 00000',
        zone: created.ward || 'General Zone',
        specialization: 'General Infrastructure',
      };
      const { data: createdOfficer } = await api.post('/officers', officerPayload);
      const { data: patchedUser } = await api.patch(`/users/${created.id}`, {
        officerId: createdOfficer.id,
      });
      const { password: _ignored, ...safeOfficerUser } = patchedUser;
      return safeOfficerUser;
    }

    const { password: _ignored, ...safeUser } = created;
    return safeUser;
  },

  async updateProfile(userId, updates) {
    const { data } = await api.patch(`/users/${userId}`, updates);
    const { password: _ignored, ...safeUser } = data;
    return safeUser;
  },

  async getAllUsers() {
    const { data } = await api.get('/users');
    return data.map(({ password: _ignored, ...u }) => u);
  },
};
