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

export const getEscortsInvoices = () => request('/api/escorts-invoices');
export const getEscortsInvoice = (id) => request(`/api/escorts-invoices/${id}`);
export const saveEscortsInvoice = (data) => request('/api/escorts-invoices', { method: 'POST', body: JSON.stringify(data) });
export const updateEscortsInvoice = (id, data) => request(`/api/escorts-invoices/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteEscortsInvoice = (id) => request(`/api/escorts-invoices/${id}`, { method: 'DELETE' });
export const getNextEscortsInvoiceNumber = () => request('/api/escorts-invoices/next');
