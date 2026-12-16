const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const request = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.message || 'Request failed');
  }
  return res.json();
};

export const getEscortsProducts = (q = '') => request(`/api/escorts-products${q ? `?q=${encodeURIComponent(q)}` : ''}`);
export const createEscortsProduct = (data) => request('/api/escorts-products', { method: 'POST', body: JSON.stringify(data) });
export const updateEscortsProduct = (id, data) => request(`/api/escorts-products/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteEscortsProduct = (id) => request(`/api/escorts-products/${id}`, { method: 'DELETE' });
export const bulkImportEscortsProducts = (rows) => request('/api/escorts-products/bulk-import', { method: 'POST', body: JSON.stringify(rows) });
