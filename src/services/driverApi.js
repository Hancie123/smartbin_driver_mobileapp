import { api, upload } from '@/lib/api';

/**
 * Every Smart Bin driver endpoint the app calls, in one place. Screens use these instead of
 * building URLs themselves.
 */
const position = (here) => (here ? { latitude: here.latitude, longitude: here.longitude } : undefined);

export const driverApi = {
    login: (email, password, deviceName) => api('/auth/login', { method: 'POST', body: { email, password, device_name: deviceName } }),
    logout: () => api('/auth/logout', { method: 'POST' }),

    me: () => api('/me'),
    updateProfile: (fields) => api('/me', { method: 'PATCH', body: fields }),
    changePassword: (fields) => api('/me/password', { method: 'PUT', body: fields }),

    dashboard: () => api('/dashboard'),

    startShift: (here) => api('/shift/start', { method: 'POST', body: position(here) }),
    endShift: () => api('/shift/end', { method: 'POST' }),
    sendPositions: (positions) => api('/shift/positions', { method: 'POST', body: { positions } }),

    round: (here) => api('/round', { query: position(here) }),
    bins: (filters) => api('/bins', { query: filters }),
    bin: (id) => api(`/bins/${id}`),
    directions: (id, here) => api(`/bins/${id}/directions`, { query: position(here) }),
    collect: (id) => api(`/bins/${id}/collect`, { method: 'POST' }),
    report: (id, fields) => upload(`/bins/${id}/reports`, fields),

    shifts: (page = 1) => api('/shifts', { query: { page } }),
    collections: (page = 1) => api('/collections', { query: { page } }),
    reports: (page = 1) => api('/reports', { query: { page } }),

    registerPushToken: (token, platform) => api('/devices/push-token', { method: 'POST', body: { token, platform } }),
    removePushToken: (token) => api('/devices/push-token', { method: 'DELETE', body: { token } }),
};
