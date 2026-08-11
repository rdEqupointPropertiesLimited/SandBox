import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000',
});

export const machineApi = {
  list: () => api.get('/admin/machines'),
  get: (id: string) => api.get(`/admin/machines/${id}`),
  create: (data: any) => api.post('/admin/machines', data),
  update: (id: string, data: any) => api.patch(`/admin/machines/${id}`, data),
  refreshToken: (id: string) => api.post(`/admin/machines/${id}/token`),
  downloadPfx: (id: string) => `http://localhost:8000/admin/machines/${id}/pfx`,
  downloadCredentials: (id: string) => `http://localhost:8000/admin/machines/${id}/credentials`,
  getStats: () => api.get('/admin/stats'),
  getRecentActivity: () => api.get('/admin/recent-activity'),
  getReceipts: () => api.get('/admin/receipts'),
  delete: (id: string) => api.delete(`/admin/machines/${id}`),
};

export const fiscalApi = {
  getReceipts: () => api.get('/admin/receipts'),
  getZReports: () => api.get('/admin/zreports'),
  verifyReceipt: (code: string) => api.get(`/efdmsRctVerify/${code}`),
};

export const vfdApi = {
  login: (credentials: any) => api.post('/api/login', credentials),
  issueReceipt: (payload: any, token: string) => api.post('/api/receipts', payload, {
    headers: { Authorization: `Bearer ${token}` }
  }),
  getStressTestConfig: () => api.get('/api/stress-test-config'),
  saveStressTestConfig: (config: any) => api.post('/api/stress-test-config', config),
  getMultiMachineConfig: () => api.get('/api/stress-test-multi-machine'),
};

export default api;
