export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email?.trim()) {
    errors.email = 'Email address is required';
  } else if (!validateEmail(email)) {
    errors.email = 'Enter a valid email address';
  }
  if (!password) {
    errors.password = 'Password is required';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }
  return errors;
}

export function validateRegister({ name, email, password, confirmPassword, role }) {
  const errors = {};
  if (!name?.trim() || name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters';
  }
  if (!email?.trim()) {
    errors.email = 'Email address is required';
  } else if (!validateEmail(email)) {
    errors.email = 'Enter a valid email address';
  }
  if (!password) {
    errors.password = 'Password is required';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }
  if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match';
  }
  if (!role) {
    errors.role = 'Please select a role';
  }
  return errors;
}

export function validateComplaintStep(step, data) {
  const errors = {};
  if (step === 1) {
    if (!data.category) errors.category = 'Please choose a complaint category';
  }
  if (step === 2) {
    if (!data.title?.trim() || data.title.trim().length < 5) {
      errors.title = 'Title must be at least 5 characters';
    }
    if (!data.description?.trim() || data.description.trim().length < 15) {
      errors.description = 'Description must be at least 15 characters';
    }
  }
  if (step === 3) {
    if (!data.address?.trim() || data.address.trim().length < 5) {
      errors.address = 'Please enter a valid street address or landmark';
    }
    const lat = Number(data.latitude);
    const lng = Number(data.longitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90) {
      errors.latitude = 'Latitude must be between -90 and 90';
    }
    if (Number.isNaN(lng) || lng < -180 || lng > 180) {
      errors.longitude = 'Longitude must be between -180 and 180';
    }
  }
  return errors;
}
