const API_BASE = import.meta.env.VITE_API_URL || '/pro-1-api';

export function getToken() {
  return localStorage.getItem('rf_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('rf_token', token);
  else localStorage.removeItem('rf_token');
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Sin conexión con el servidor. Verifica tu internet o intenta más tarde.');
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401) {
      setToken(null);
    }
    const detail = data?.errors?.length
      ? data.errors.map((e) => e.message).join(' • ')
      : data?.message || `Error ${response.status}`;
    const err = new Error(detail);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  login: (body) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: () => apiRequest('/auth/me'),

  // Catalogs
  getZones: (all = false) => apiRequest(`/catalogs/zones${all ? '?all=true' : ''}`),
  createZone: (body) => apiRequest('/catalogs/zones', { method: 'POST', body: JSON.stringify(body) }),
  updateZone: (id, body) => apiRequest(`/catalogs/zones/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteZone: (id) => apiRequest(`/catalogs/zones/${id}`, { method: 'DELETE' }),

  getCategories: (all = false) => apiRequest(`/catalogs/categories${all ? '?all=true' : ''}`),
  createCategory: (body) => apiRequest('/catalogs/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id, body) =>
    apiRequest(`/catalogs/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCategory: (id) => apiRequest(`/catalogs/categories/${id}`, { method: 'DELETE' }),

  getPriorities: (all = false) => apiRequest(`/catalogs/priorities${all ? '?all=true' : ''}`),
  createPriority: (body) => apiRequest('/catalogs/priorities', { method: 'POST', body: JSON.stringify(body) }),
  updatePriority: (id, body) =>
    apiRequest(`/catalogs/priorities/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deletePriority: (id) => apiRequest(`/catalogs/priorities/${id}`, { method: 'DELETE' }),

  getUsers: () => apiRequest('/catalogs/users'),
  createUser: (body) => apiRequest('/catalogs/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUser: (id, body) => apiRequest(`/catalogs/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  getTechnicians: () => apiRequest('/catalogs/technicians'),

  // Incidents
  getStats: (mine = false) => apiRequest(`/incidents/stats${mine ? '?mine=true' : ''}`),
  getIncidents: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    ).toString();
    return apiRequest(`/incidents${qs ? `?${qs}` : ''}`);
  },
  getIncident: (id) => apiRequest(`/incidents/${id}`),
  createIncident: (formData) => apiRequest('/incidents', { method: 'POST', body: formData }),
  assignIncident: (id, assigned_to_id) =>
    apiRequest(`/incidents/${id}/assign`, { method: 'PATCH', body: JSON.stringify({ assigned_to_id }) }),
  updateIncidentStatus: (id, formData) =>
    apiRequest(`/incidents/${id}/status`, { method: 'PATCH', body: formData }),
  addComment: (id, comment) =>
    apiRequest(`/incidents/${id}/comments`, { method: 'POST', body: JSON.stringify({ comment }) }),
  deleteIncident: (id) => apiRequest(`/incidents/${id}`, { method: 'DELETE' }),
};
