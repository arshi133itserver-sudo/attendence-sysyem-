const isLocalDev = typeof window !== 'undefined' && 
  window.location.protocol === 'http:' && 
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && 
  window.location.port !== '';

const API_BASE = isLocalDev
  ? '/api'
  : (import.meta.env.VITE_API_BASE_URL || 
     (typeof window !== 'undefined' && window.location.origin.includes('vercel.app') 
       ? '/api' 
       : 'https://attendence-sysyem.vercel.app/api'));

function getAuthHeader() {
  const token = localStorage.getItem('arshi_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Persistent in-memory GET cache across route navigation (cleared on mutations or manual refresh)
const GET_CACHE = new Map();
const DEFAULT_CACHE_TTL_MS = 2 * 60 * 1000;

export function clearApiCache(prefix = '') {
  if (!prefix) {
    GET_CACHE.clear();
    return;
  }
  for (const key of GET_CACHE.keys()) {
    if (key.startsWith(prefix)) {
      GET_CACHE.delete(key);
    }
  }
}

export function getCachedData(endpoint) {
  const entry = GET_CACHE.get(endpoint);
  if (!entry) return null;
  if (Date.now() - entry.ts > DEFAULT_CACHE_TTL_MS) {
    GET_CACHE.delete(endpoint);
    return null;
  }
  return entry.data;
}

export async function apiRequest(endpoint, options = {}) {
  const { forceRefresh = false, noCache = false, ...fetchOptions } = options;
  const method = (fetchOptions.method || 'GET').toUpperCase();

  if (method === 'GET' && !noCache && !forceRefresh) {
    const cached = getCachedData(endpoint);
    if (cached) {
      return cached;
    }
  }

  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...fetchOptions.headers
  };

  const response = await fetch(url, {
    ...fetchOptions,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !endpoint.includes('/auth/login')) {
      clearApiCache();
      localStorage.removeItem('arshi_token');
      localStorage.removeItem('arshi_user');
      window.location.href = '/login';
    }
    throw new Error(data.message || 'Request failed');
  }

  if (method === 'GET') {
    if (!noCache) {
      GET_CACHE.set(endpoint, { data, ts: Date.now() });
    }
  } else {
    // Clear cached GET responses on any write mutation so subsequent views stay accurate
    clearApiCache();
  }

  return data;
}

function buildQueryString(params = {}) {
  const cleanParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '' && value !== 'All' && value !== 'undefined') {
      cleanParams[key] = value;
    }
  }
  const q = new URLSearchParams(cleanParams).toString();
  return q ? `?${q}` : '';
}

export const authApi = {
  login: (credentials) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    }),
  getMe: () => apiRequest('/auth/me', { noCache: true })
};

export const employeeApi = {
  getAll: (params = {}) => {
    return apiRequest(`/employees${buildQueryString(params)}`);
  },
  getNextId: () => apiRequest('/employees/next-id'),
  getById: (id) => apiRequest(`/employees/${id}`),
  create: (data) =>
    apiRequest('/employees', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  update: (id, data) =>
    apiRequest(`/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  setAccount: (id, data) =>
    apiRequest(`/employees/${id}/account`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  fetchPhotoFromUrl: (url) =>
    apiRequest('/employees/fetch-photo-url', {
      method: 'POST',
      body: JSON.stringify({ url })
    }),
  delete: (id) =>
    apiRequest(`/employees/${id}`, {
      method: 'DELETE'
    })
};

export const rfidApi = {
  simulateScan: (cardUid, deviceId = 'TABLET_KIOSK_READER', timestamp = null) =>
    apiRequest('/rfid/simulate-scan', {
      method: 'POST',
      body: JSON.stringify({ cardUid, deviceId, timestamp: timestamp || new Date().toISOString() })
    }),
  getRawLogs: (params = {}) => {
    return apiRequest(`/rfid/raw-logs${buildQueryString(params)}`);
  }
};

export const attendanceApi = {
  getToday: (opts = {}) => apiRequest('/attendance/today', opts),
  getByDate: (date, department, search) => {
    return apiRequest(`/attendance/date${buildQueryString({ date, department, search })}`);
  },
  manualEntry: (payload) =>
    apiRequest('/attendance/manual', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  correctAttendance: (payload) =>
    apiRequest('/attendance/correct', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};

export const dashboardApi = {
  getStats: (opts = {}) => apiRequest('/dashboard/stats', opts)
};

export const reportApi = {
  getDateWise: (date, department, search) => {
    return apiRequest(`/reports/date-wise${buildQueryString({ date, department, search })}`);
  },
  getMonthly: (employeeId, month, opts = {}) =>
    apiRequest(`/reports/monthly?employeeId=${employeeId}&month=${month}`, opts),
  getAllMonthlySummary: (month, department, search) =>
    apiRequest(`/reports/all-monthly-summary${buildQueryString({ month, department, search })}`)
};

export const settingsApi = {
  getSettings: () => apiRequest('/settings'),
  updateSettings: (data) =>
    apiRequest('/settings', {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  addHoliday: (data) =>
    apiRequest('/settings/holidays', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  deleteHoliday: (id) =>
    apiRequest(`/settings/holidays/${id}`, {
      method: 'DELETE'
    }),
  addDepartment: (data) =>
    apiRequest('/settings/departments', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  deleteDepartment: (id) =>
    apiRequest(`/settings/departments/${id}`, {
      method: 'DELETE'
    })
};

export const attendanceRequestApi = {
  submitSelfie: (data) =>
    apiRequest('/attendance-requests/selfie', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getMyRequests: () => apiRequest('/attendance-requests/my-requests'),
  getPending: (opts = {}) => apiRequest('/attendance-requests/pending', opts),
  getAll: (params = {}) => apiRequest(`/attendance-requests${buildQueryString(params)}`),
  approve: (id) =>
    apiRequest(`/attendance-requests/${id}/approve`, {
      method: 'POST'
    }),
  reject: (id, reason) =>
    apiRequest(`/attendance-requests/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    })
};

export const zktecoApi = {
  getConfig: () => apiRequest('/zkteco/config'),
  updateConfig: (data) =>
    apiRequest('/zkteco/config', {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  testConnection: (data = {}) =>
    apiRequest('/zkteco/test', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  syncLogs: (data = {}) =>
    apiRequest('/zkteco/sync', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  uploadLogFile: (content) =>
    apiRequest('/zkteco/upload-log', {
      method: 'POST',
      body: JSON.stringify({ content })
    })
};

export const whatsappApi = {
  getStatus: () => apiRequest('/whatsapp/status', { noCache: true }),
  getGroups: () => apiRequest('/whatsapp/groups'),
  updateConfig: (data) =>
    apiRequest('/whatsapp/config', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  sendTest: (targetJid) =>
    apiRequest('/whatsapp/test', {
      method: 'POST',
      body: JSON.stringify({ targetJid })
    }),
  logout: () =>
    apiRequest('/whatsapp/logout', {
      method: 'POST'
    }),
  restart: () =>
    apiRequest('/whatsapp/restart', {
      method: 'POST'
    })
};
