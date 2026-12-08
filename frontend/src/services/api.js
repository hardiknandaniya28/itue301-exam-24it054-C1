import axios from 'axios';

const resolveApiBaseUrl = () => {
  const rawUrl =
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:5000';
  const trimmed = rawUrl.replace(/\/+$/, '');

  if (trimmed.endsWith('/api/v1')) return trimmed;
  if (trimmed.endsWith('/api')) return `${trimmed}/v1`;
  return `${trimmed}/api/v1`;
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('swiftparcel_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

// Auth API
export const loginUser = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data;
};

export const registerUser = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

// Hub API
export const fetchHubs = async () => {
  const { data } = await api.get('/hubs');
  return data;
};

export const updateHubOperation = async (hubId, isOperational) => {
  const { data } = await api.patch(`/hubs/${hubId}`, { isOperational });
  return data;
};

// Parcel API
export const createParcel = async (payload) => {
  const { data } = await api.post('/parcels', payload);
  return data;
};

export const fetchMyParcels = async () => {
  const { data } = await api.get('/parcels/my');
  return data;
};

export const fetchAllParcels = async () => {
  const { data } = await api.get('/parcels');
  return data;
};

export const cancelParcelById = async (parcelId) => {
  const { data } = await api.patch(`/parcels/${parcelId}/cancel`);
  return data;
};

export const updateParcelStatusById = async (parcelId, status) => {
  const { data } = await api.patch(`/parcels/${parcelId}/status`, { status });
  return data;
};

export default api;
