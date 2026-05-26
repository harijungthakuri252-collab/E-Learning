import React, { useState, useEffect } from 'react';

const TYPE_CONFIG = {
  book:     { label: 'Book',     bg: '#dbeafe', color: '#1d4ed8', icon: '📘' },
  pdf:      { label: 'PDF',      bg: '#fee2e2', color: '#dc2626', icon: '📕' },
  notes:    { label: 'Notes',    bg: '#d1fae5', color: '#065f46', icon: '📗' },
  research: { label: 'Research', bg: '#ede9fe', color: '#7c3aed', icon: '🔬' },
};

const token = () => localStorage.getItem('token');
const api = (path, opts = {}) => {
  const headers = { Authorization: `Bearer ${token()}`, ...opts.headers };
  // Only add Content-Type for requests with a body
  if (opts.body) headers['Content-Type'] = 'application/json';
  return fetch(`http://localhost:5000${path}`, { ...opts, headers }).then(r => r.json());
};

// ── Edit item modal ──
function EditItemModal({ item, onSave, onClose }) {
  const [form, setForm] = useState({
    title: item.title || '',
    description: item.description || '',
    type: item.type || 'book',
    subject: item.subject || '',
    price: item.price ?? 0,
    fileUrl: item.fileUrl || '',
    coverImage: item.coverImage || '',
    author: item.author || '',
    pages: item.pages || '',
    isActive: item.isActive !== false,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.title.trim()) { alert('Title is required'); return; }
    if (!form.description.trim()) { alert('Description is required'); return; }
    if (!form.fileUrl.trim()) { alert('File URL is required'); return; }
    setSaving(true);
    try {
      const res = await fetch(`http://localhost:5000/api/store/${item._id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, price: Number(form.price) })
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message || 'Failed to update'); return; }
      onSave();
    } catch (e) { alert('Failed to update item'); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={onClose}>
      <div style={{ background: 'white', borderRadius: 18, padding: 28, maxWidth: 560, width: '100%', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}
        onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>✏️ Edit Store Item</h3>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13 }}>✕</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group" style={{ gridColumn: '1/-1' }}>
            <label>Title</label>
            <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Type</label>
            <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              <option value="book">Book</option>
              <option value="pdf">PDF</option>
              <option value="notes">Notes</option>
              <option value="research">Research</option>
            </select>
          </div>
          <div className="form-group">
            <label>Subject</label>
            <input type="text" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Price (Rs.)</label>
            <input type="number" min="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Author</label>
            <input type="text" value={form.author} onChange={e => setForm({ ...form, author: e.target.value })} />
          </div>
          <div className="form-group" style={{ gridColumn: '1/-1' }}>
            <label>Description</label>
            <textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ resize: 'vertical' }} />
          </div>
          <div className="form-group" style={{ gridColumn: '1/-1' }}>
            <label>File URL</label>
            <input type="url" value={form.fileUrl} onChange={e => setForm({ ...form, fileUrl: e.target.value })} />
          </div>
          <div className="form-group" style={{ gridColumn: '1/-1' }}>
            <label>Cover Image URL (optional)</label>
            <input type="url" value={form.coverImage} onChange={e => setForm({ ...form, coverImage: e.target.value })} />
          </div>
          <div className="form-group" style={{ gridColumn: '1/-1' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />
              Active (visible to students)
            </label>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 11, background: '#f1f5f9', border: '1.5px solid #e2e8f0', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit' }}>Cancel</button>
          <button onClick={handleSave} disabled={saving}
            style={{ flex: 2, padding: 11, background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontFamily: 'inherit' }}>
            {saving ? 'Saving...' : '💾 Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ManageStore() {
  const [activeTab, setActiveTab] = useState('items');
  const [items, setItems] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [summary, setSummary] = useState({ totalRevenue: 0, totalSold: 0 });
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({ title: '', description: '', type: 'book', subject: '', price: '', fileUrl: '', author: '', pages: '', coverImage: '' });
  const [filterItem, setFilterItem] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchItems(); fetchAnalytics(); fetchPurchases(); }, []);

  const fetchItems = async () => {
    const data = await api('/api/store');
    setItems(data.items || []);
  };

  const fetchAnalytics = async () => {
    const data = await api('/api/admin/store-analytics');
    setAnalytics(data.analytics || []);
    setSummary({ totalRevenue: data.totalRevenue || 0, totalSold: data.totalSold || 0 });
  };

  const fetchPurchases = async () => {
    const data = await api('/api/admin/purchases');
    setPurchases(data.purchases || []);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) { alert('Title is required'); return; }
    if (!formData.description.trim()) { alert('Description is required'); return; }
    if (formData.price === '' || Number(formData.price) < 0) { alert('Price must be 0 or greater'); return; }
    if (!formData.fileUrl.trim()) { alert('File URL is required'); return; }
    try { new URL(formData.fileUrl.trim()); } catch { alert('File URL must be a valid URL'); return; }

    const res = await fetch('http://localhost:5000/api/store', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData, price: Number(formData.price) })
    });
    const data = await res.json();
    if (!res.ok) { alert(data.message || 'Failed'); return; }
    setShowForm(false);
    setFormData({ title: '', description: '', type: 'book', subject: '', price: '', fileUrl: '', author: '', pages: '', coverImage: '' });
    fetchItems(); fetchAnalytics();
  };

  const deleteItem = async (itemId) => {
    if (!window.confirm('Delete this item? All purchase records will remain.')) return;
    await fetch(`http://localhost:5000/api/store/${itemId}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${token()}` }
    });
    fetchItems(); fetchAnalytics();
  };

  const filteredPurchases = purchases.filter(p => {
    const matchItem = filterItem === 'all' || p.itemId?._id === filterItem;
    const matchSearch = !search ||
      p.studentId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.studentId?.email?.toLowerCase().includes(search.toLowerCase()) ||
      p.itemId?.title?.toLowerCase().includes(search.toLowerCase());
    return matchItem && matchSearch;
  });

  const totalFilteredRevenue = filteredPurchases.reduce((s, p) => s + (p.price || 0), 0);

  return (
    <div className="dashboard-content">
      {editingItem && (
        <EditItemModal
          item={editingItem}
          onSave={() => { setEditingItem(null); fetchItems(); fetchAnalytics(); }}
          onClose={() => setEditingItem(null)}
        />
      )}
      {/* Summary cards */}
      <div className="store-summary-row">
        <div className="store-summary-card blue">
          <div className="ssc-icon">📚</div>
          <div className="ssc-value">{items.length}</div>
          <div className="ssc-label">Total Items</div>
        </div>
        <div className="store-summary-card green">
          <div className="ssc-icon">🛒</div>
          <div className="ssc-value">{summary.totalSold}</div>
          <div className="ssc-label">Total Sold</div>
        </div>
        <div className="store-summary-card purple">
          <div className="ssc-icon">💰</div>
          <div className="ssc-value">Rs. {summary.totalRevenue.toLocaleString()}</div>
          <div className="ssc-label">Total Revenue</div>
        </div>
        <div className="store-summary-card orange">
          <div className="ssc-icon">📥</div>
          <div className="ssc-value">{items.reduce((s, i) => s + (i.downloads || 0), 0)}</div>
          <div className="ssc-label">Total Downloads</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 20 }}>
        <button className={activeTab === 'items' ? 'active' : ''} onClick={() => setActiveTab('items')}>📚 Items</button>
        <button className={activeTab === 'analytics' ? 'active' : ''} onClick={() => setActiveTab('analytics')}>📊 Sales Analytics</button>
        <button className={activeTab === 'purchases' ? 'active' : ''} onClick={() => setActiveTab('purchases')}>
          🧾 Purchase Records
          {purchases.length > 0 && <span style={{ background: '#2563eb', color: 'white', borderRadius: 10, padding: '1px 7px', fontSize: 11, marginLeft: 4 }}>{purchases.length}</span>}
        </button>
      </div>

      {/* ── ITEMS TAB ── */}
      {activeTab === 'items' && (
        <>
          <div className="section-header">
            <h3>Store Items</h3>
            <button onClick={() => setShowForm(!showForm)} className="create-btn">
              {showForm ? '✕ Cancel' : '+ Add Item'}
            </button>
          </div>

          {showForm && (
            <form onSubmit={handleSubmit} className="create-form">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label htmlFor="s-title">Title</label>
                  <input id="s-title" type="text" placeholder="Book title" value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label htmlFor="s-type">Type</label>
                  <select id="s-type" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                    <option value="book">Book</option>
                    <option value="pdf">PDF</option>
                    <option value="notes">Notes</option>
                    <option value="research">Research</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="s-subject">Subject</label>
                  <input id="s-subject" type="text" placeholder="e.g. Mathematics" value={formData.subject}
                    onChange={e => setFormData({ ...formData, subject: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="s-price">Price (Rs.)</label>
                  <input id="s-price" type="number" min="0" placeholder="e.g. 299" value={formData.price}
                    onChange={e => setFormData({ ...formData, price: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label htmlFor="s-author">Author</label>
                  <input id="s-author" type="text" placeholder="Author name" value={formData.author}
                    onChange={e => setFormData({ ...formData, author: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="s-pages">Pages</label>
                  <input id="s-pages" type="number" min="1" placeholder="Number of pages" value={formData.pages}
                    onChange={e => setFormData({ ...formData, pages: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="s-desc">Description</label>
                <textarea id="s-desc" rows={3} placeholder="Describe this item..." value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })} required />
              </div>
              <div className="form-group">
                <label htmlFor="s-fileurl">File URL (PDF/Download link)</label>
                <input id="s-fileurl" type="url" placeholder="https://..." value={formData.fileUrl}
                  onChange={e => setFormData({ ...formData, fileUrl: e.target.value })} required />
              </div>
              <div className="form-group">
                <label htmlFor="s-cover">Cover Image URL (optional)</label>
                <input id="s-cover" type="url" placeholder="https://..." value={formData.coverImage}
                  onChange={e => setFormData({ ...formData, coverImage: e.target.value })} />
              </div>
              <button type="submit" className="create-btn" style={{ width: '100%', padding: 12 }}>Add Item to Store</button>
            </form>
          )}

          <div className="items-grid">
            {items.length === 0 && <p className="no-data">No items in store</p>}
            {items.map(item => {
              const tc = TYPE_CONFIG[item.type] || TYPE_CONFIG.pdf;
              const itemAnalytics = analytics.find(a => a._id === item._id);
              return (
                <div key={item._id} className="store-admin-card">
                  <div className="sac-header">
                    <span className="sac-type" style={{ background: tc.bg, color: tc.color }}>{tc.icon} {tc.label}</span>
                    <span className="sac-subject">{item.subject}</span>
                  </div>
                  <h4 className="sac-title">{item.title}</h4>
                  {item.author && <p className="sac-author">✍ {item.author}</p>}
                  <div className="sac-stats">
                    <div className="sac-stat">
                      <span className="sac-stat-val">Rs. {item.price}</span>
                      <span className="sac-stat-lbl">Price</span>
                    </div>
                    <div className="sac-stat">
                      <span className="sac-stat-val">{itemAnalytics?.totalSold || 0}</span>
                      <span className="sac-stat-lbl">Sold</span>
                    </div>
                    <div className="sac-stat">
                      <span className="sac-stat-val">Rs. {itemAnalytics?.totalRevenue || 0}</span>
                      <span className="sac-stat-lbl">Revenue</span>
                    </div>
                    <div className="sac-stat">
                      <span className="sac-stat-val">{item.downloads}</span>
                      <span className="sac-stat-lbl">Downloads</span>
                    </div>
                  </div>
                  <button onClick={() => deleteItem(item._id)} className="delete-btn" style={{ width: '100%', marginTop: 8 }}>🗑 Delete</button>
                  <button onClick={() => setEditingItem(item)} className="review-btn" style={{ width: '100%', marginTop: 6 }}>✏️ Edit</button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ── ANALYTICS TAB ── */}
      {activeTab === 'analytics' && (
        <>
          <h3 style={{ margin: '0 0 20px', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>📊 Sales Analytics</h3>
          <div className="analytics-table-wrap">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Subject</th>
                  <th>Price</th>
                  <th>Units Sold</th>
                  <th>Revenue</th>
                  <th>Downloads</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {analytics.sort((a, b) => b.totalSold - a.totalSold).map(a => {
                  const tc = TYPE_CONFIG[a.type] || TYPE_CONFIG.pdf;
                  return (
                    <tr key={a._id}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>{a.title}</div>
                        {a.author && <div style={{ fontSize: 11, color: '#94a3b8' }}>✍ {a.author}</div>}
                      </td>
                      <td><span style={{ background: tc.bg, color: tc.color, padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>{tc.icon} {tc.label}</span></td>
                      <td style={{ fontSize: 13, color: '#64748b' }}>{a.subject || '—'}</td>
                      <td style={{ fontWeight: 700, color: '#2563eb' }}>Rs. {a.price}</td>
                      <td>
                        <span style={{ background: a.totalSold > 0 ? '#d1fae5' : '#f1f5f9', color: a.totalSold > 0 ? '#065f46' : '#94a3b8', padding: '4px 10px', borderRadius: 8, fontWeight: 700, fontSize: 13 }}>
                          {a.totalSold}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: '#059669' }}>Rs. {a.totalRevenue.toLocaleString()}</td>
                      <td style={{ fontSize: 13, color: '#64748b' }}>{a.downloads}</td>
                      <td>
                        <span style={{ background: a.isActive ? '#d1fae5' : '#fee2e2', color: a.isActive ? '#065f46' : '#dc2626', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
                          {a.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                  <td colSpan={4} style={{ padding: '12px 16px', color: '#0f172a' }}>TOTAL</td>
                  <td style={{ padding: '12px 16px', color: '#059669', fontSize: 15 }}>{summary.totalSold}</td>
                  <td style={{ padding: '12px 16px', color: '#059669', fontSize: 15 }}>Rs. {summary.totalRevenue.toLocaleString()}</td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      {/* ── PURCHASE RECORDS TAB ── */}
      {activeTab === 'purchases' && (
        <>
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0f172a', flex: 1 }}>🧾 Purchase Records</h3>
            <input type="text" placeholder="🔍 Search student or item..."
              value={search} onChange={e => setSearch(e.target.value)}
              style={{ padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, outline: 'none', minWidth: 220 }} />
            <select value={filterItem} onChange={e => setFilterItem(e.target.value)}
              style={{ padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, outline: 'none' }}>
              <option value="all">All Items</option>
              {items.map(i => <option key={i._id} value={i._id}>{i.title}</option>)}
            </select>
          </div>

          {filteredPurchases.length > 0 && (
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '10px 16px', marginBottom: 16, fontSize: 13, color: '#065f46', fontWeight: 600 }}>
              Showing {filteredPurchases.length} records · Total Revenue: Rs. {totalFilteredRevenue.toLocaleString()}
            </div>
          )}

          <div className="analytics-table-wrap">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Item Purchased</th>
                  <th>Type</th>
                  <th>Amount Paid</th>
                  <th>Payment</th>
                  <th>Transaction ID</th>
                  <th>Date & Time</th>
                </tr>
              </thead>
              <tbody>
                {filteredPurchases.length === 0 && (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>No purchase records found</td></tr>
                )}
                {filteredPurchases.map((p, i) => {
                  const tc = TYPE_CONFIG[p.itemId?.type] || TYPE_CONFIG.pdf;
                  return (
                    <tr key={p._id}>
                      <td style={{ color: '#94a3b8', fontSize: 12 }}>{i + 1}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>{p.studentId?.name || '—'}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{p.studentId?.email}</div>
                      </td>
                      <td style={{ fontSize: 13, color: '#64748b' }}>{p.studentId?.class || '—'}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 13 }}>{p.itemId?.title || '—'}</div>
                        {p.itemId?.author && <div style={{ fontSize: 11, color: '#94a3b8' }}>✍ {p.itemId.author}</div>}
                      </td>
                      <td>
                        {p.itemId?.type && (
                          <span style={{ background: tc.bg, color: tc.color, padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
                            {tc.icon} {tc.label}
                          </span>
                        )}
                      </td>
                      <td style={{ fontWeight: 700, color: '#059669', fontSize: 14 }}>Rs. {p.price?.toLocaleString()}</td>
                      <td>
                        <span style={{ background: p.paymentMethod === 'esewa' ? '#d1fae5' : '#ede9fe', color: p.paymentMethod === 'esewa' ? '#065f46' : '#7c3aed', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
                          {p.paymentMethod === 'esewa' ? '💚 eSewa' : p.paymentMethod === 'direct' ? '🆓 Free' : p.paymentMethod || 'direct'}
                        </span>
                      </td>
                      <td style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
                        {p.transactionId ? p.transactionId.substring(0, 16) + '...' : '—'}
                      </td>
                      <td style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
                        {new Date(p.purchasedAt).toLocaleDateString('en-NP', { year: 'numeric', month: 'short', day: 'numeric' })}
                        <br />
                        <span style={{ fontSize: 11 }}>{new Date(p.purchasedAt).toLocaleTimeString('en-NP', { hour: '2-digit', minute: '2-digit' })}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
