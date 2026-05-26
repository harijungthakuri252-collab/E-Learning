import React, { useState, useEffect, useRef } from 'react';
import './Student.css';

const TYPE_CONFIG = {
  book:     { label: 'Book',     bg: '#dbeafe', color: '#1d4ed8', icon: '📘' },
  pdf:      { label: 'PDF',      bg: '#fee2e2', color: '#dc2626', icon: '📕' },
  notes:    { label: 'Notes',    bg: '#d1fae5', color: '#065f46', icon: '📗' },
  research: { label: 'Research', bg: '#ede9fe', color: '#7c3aed', icon: '🔬' },
};

export default function Store() {
  const [items, setItems]                   = useState([]);
  const [purchases, setPurchases]           = useState([]);
  const [purchasedIds, setPurchasedIds]     = useState(new Set());
  const [schoolStructure, setSchoolStructure] = useState({ classes: [], allSubjects: [] });
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedType, setSelectedType]     = useState('all');
  const [activeTab, setActiveTab]           = useState('store');
  const [userClass, setUserClass]           = useState('');
  const [search, setSearch]                 = useState('');
  const [purchasing, setPurchasing]         = useState(null);
  const [payModal, setPayModal]             = useState(null);
  const esewaFormRef = useRef(null);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setUserClass(user?.class || '');
    fetchSchoolStructure();
  }, []);

  useEffect(() => {
    fetchItems(); fetchPurchases();
  }, [selectedSubject, schoolStructure]);

  const fetchSchoolStructure = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/school-structure', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setSchoolStructure({ classes: data.structure?.classes || [], allSubjects: data.structure?.allSubjects || [] });
    } catch (e) { setSchoolStructure({ classes: [], allSubjects: [] }); }
  };

  const getClassSubjects = () => {
    if (!schoolStructure || !userClass) return [];
    return schoolStructure.classes?.find(c => c.name === userClass)?.subjects || [];
  };

  const fetchItems = async () => {
    try {
      const token = localStorage.getItem('token');
      const url = selectedSubject === 'all'
        ? 'http://localhost:5000/api/store'
        : `http://localhost:5000/api/store?subject=${selectedSubject}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setItems(data.items || []);
    } catch (e) { console.error(e); }
  };

  const fetchPurchases = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/store/my-purchases', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const list = data.purchases || [];
      setPurchases(list);
      setPurchasedIds(new Set(list.map(p => p.itemId?._id)));
    } catch (e) { console.error(e); }
  };

  const handlePurchase = async (item) => {
    // Free item — direct purchase
    if (item.price === 0) {
      setPurchasing(item._id);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:5000/api/store/${item._id}/purchase`, {
          method: 'POST', headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) { fetchPurchases(); fetchItems(); }
        else alert(data.message || 'Purchase failed');
      } catch (e) { alert('Purchase failed'); }
      finally { setPurchasing(null); }
      return;
    }

    // Paid item — initiate eSewa
    setPurchasing(item._id);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/payment/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ itemId: item._id })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(`Payment error: ${data.message || 'Unknown error'}`);
        return;
      }
      setPayModal({ item, esewaUrl: data.esewaUrl, formData: data.formData });
    } catch (e) {
      alert(`Network error: ${e.message}`);
    }
    finally { setPurchasing(null); }
  };

  const submitEsewaForm = () => {
    if (esewaFormRef.current) esewaFormRef.current.submit();
  };

  const filtered = items.filter(item => {
    const matchType   = selectedType === 'all' || item.type === selectedType;
    const matchSearch = !search ||
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase()) ||
      item.author?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  const typeCount = (type) => items.filter(i => i.type === type).length;

  return (
    <div className="dashboard-content">

      {/* eSewa Payment Confirmation Modal */}
      {payModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)',
          zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
        }}>
          <div style={{
            background: 'white', borderRadius: 20, padding: 36, maxWidth: 440, width: '100%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)', textAlign: 'center'
          }}>
            {/* eSewa logo area */}
            <div style={{
              background: 'linear-gradient(135deg,#60bb46,#3d9e2a)',
              borderRadius: 14, padding: '14px 20px', marginBottom: 20,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10
            }}>
              <span style={{ fontSize: 28 }}>💚</span>
              <span style={{ color: 'white', fontSize: 22, fontWeight: 900, letterSpacing: '-0.5px' }}>eSewa</span>
              <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, marginLeft: 4 }}>Nepal</span>
            </div>

            <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
              Confirm Payment
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: 13.5, color: '#64748b' }}>
              You are about to pay via eSewa
            </p>

            {/* Item summary */}
            <div style={{
              background: '#f8fafc', borderRadius: 12, padding: '14px 18px',
              marginBottom: 20, border: '1.5px solid #e2e8f0', textAlign: 'left'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>{payModal.item.title}</div>
                  <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>{payModal.item.subject} · {payModal.item.type}</div>
                </div>
                <div style={{ fontSize: 22, fontWeight: 900, color: '#059669' }}>
                  Rs. {payModal.item.price}
                </div>
              </div>
            </div>

            {/* Demo credentials */}
            <div style={{
              background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 10,
              padding: '12px 16px', marginBottom: 20, textAlign: 'left', fontSize: 13
            }}>
              <div style={{ fontWeight: 700, color: '#92400e', marginBottom: 6 }}>🧪 eSewa Demo Credentials</div>
              <div style={{ color: '#78350f', lineHeight: 1.8 }}>
                <div>📱 <strong>eSewa ID:</strong> 9806800001 – 9806800005</div>
                <div>🔑 <strong>Password:</strong> Nepal@123</div>
                <div>🔢 <strong>OTP:</strong> 123456</div>
              </div>
            </div>

            {/* Hidden eSewa form */}
            <form
              ref={esewaFormRef}
              action={payModal.esewaUrl}
              method="POST"
              style={{ display: 'none' }}
            >
              {Object.entries(payModal.formData).map(([key, value]) => (
                <input key={key} type="hidden" name={key} value={value} />
              ))}
            </form>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setPayModal(null)}
                style={{
                  flex: 1, padding: '12px', background: '#f1f5f9', color: '#475569',
                  border: '1.5px solid #e2e8f0', borderRadius: 12, cursor: 'pointer',
                  fontWeight: 600, fontSize: 14, fontFamily: 'inherit'
                }}>
                Cancel
              </button>
              <button
                onClick={submitEsewaForm}
                style={{
                  flex: 2, padding: '12px', background: 'linear-gradient(135deg,#60bb46,#3d9e2a)',
                  color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer',
                  fontWeight: 700, fontSize: 14, fontFamily: 'inherit',
                  boxShadow: '0 4px 14px rgba(96,187,70,0.35)'
                }}>
                💚 Pay Rs. {payModal.item.price} via eSewa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 20 }}>
        <button className={activeTab === 'store' ? 'active' : ''} onClick={() => setActiveTab('store')}>
          🛒 Browse Store
        </button>
        <button className={activeTab === 'purchases' ? 'active' : ''} onClick={() => setActiveTab('purchases')}>
          📥 My Purchases
          {purchases.length > 0 && (
            <span style={{ background: '#2563eb', color: 'white', borderRadius: 10, padding: '1px 7px', fontSize: 11, marginLeft: 4 }}>
              {purchases.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'store' ? (
        <>
          {/* Filters */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            <input type="text" placeholder="🔍 Search books, notes..."
              value={search} onChange={e => setSearch(e.target.value)}
              style={{ padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none', minWidth: 220, flex: 1 }} />
            <select value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}
              style={{ padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none' }}>
              <option value="all">All Subjects</option>
              {getClassSubjects().map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={selectedType} onChange={e => setSelectedType(e.target.value)}
              style={{ padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none' }}>
              <option value="all">All Types</option>
              <option value="book">📘 Books ({typeCount('book')})</option>
              <option value="pdf">📕 PDFs ({typeCount('pdf')})</option>
              <option value="notes">📗 Notes ({typeCount('notes')})</option>
              <option value="research">🔬 Research ({typeCount('research')})</option>
            </select>
          </div>

          {filtered.length === 0 && <div className="no-data">No items found</div>}

          <div className="store-grid">
            {filtered.map(item => {
              const tc    = TYPE_CONFIG[item.type] || TYPE_CONFIG.pdf;
              const owned = purchasedIds.has(item._id);
              return (
                <div key={item._id} className="store-book-card">
                  <div className="sbc-cover">
                    {item.coverImage
                      ? <img src={item.coverImage} alt={item.title} className="sbc-cover-img" />
                      : <div className="sbc-cover-placeholder">{tc.icon}</div>}
                    <span className="sbc-type-badge" style={{ background: tc.bg, color: tc.color }}>
                      {tc.icon} {tc.label}
                    </span>
                    {owned && <div className="sbc-owned-overlay">✅ Owned</div>}
                  </div>
                  <div className="sbc-body">
                    <div className="sbc-subject">{item.subject}</div>
                    <h4 className="sbc-title">{item.title}</h4>
                    <p className="sbc-desc">{item.description?.substring(0, 90)}{item.description?.length > 90 ? '...' : ''}</p>
                    <div className="sbc-meta">
                      {item.author && <span>✍ {item.author}</span>}
                      {item.pages && <span>📄 {item.pages} pages</span>}
                      <span>⬇ {item.downloads} downloads</span>
                    </div>
                  </div>
                  <div className="sbc-footer">
                    <span className="sbc-price">
                      {item.price === 0 ? 'Free' : `Rs. ${item.price}`}
                    </span>
                    {owned ? (
                      <a href={item.fileUrl} target="_blank" rel="noopener noreferrer" className="sbc-download-btn">
                        ⬇ Download
                      </a>
                    ) : (
                      <button className="sbc-buy-btn" onClick={() => handlePurchase(item)}
                        disabled={purchasing === item._id}>
                        {purchasing === item._id
                          ? '...'
                          : item.price === 0
                            ? 'Get Free'
                            : `💚 Buy Rs. ${item.price}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="purchases-section">
          <h3 style={{ margin: '0 0 20px', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
            📥 My Purchases ({purchases.length})
          </h3>
          {purchases.length === 0 ? (
            <div className="no-data">No purchases yet. Browse the store to get started!</div>
          ) : (
            <div className="store-grid">
              {purchases.map(p => {
                const item = p.itemId;
                if (!item) return null;
                const tc = TYPE_CONFIG[item.type] || TYPE_CONFIG.pdf;
                return (
                  <div key={p._id} className="store-book-card">
                    <div className="sbc-cover">
                      {item.coverImage
                        ? <img src={item.coverImage} alt={item.title} className="sbc-cover-img" />
                        : <div className="sbc-cover-placeholder">{tc.icon}</div>}
                      <span className="sbc-type-badge" style={{ background: tc.bg, color: tc.color }}>{tc.icon} {tc.label}</span>
                      <div className="sbc-owned-overlay">✅ Owned</div>
                    </div>
                    <div className="sbc-body">
                      <div className="sbc-subject">{item.subject}</div>
                      <h4 className="sbc-title">{item.title}</h4>
                      {item.author && <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0' }}>✍ {item.author}</p>}
                      <p style={{ fontSize: 12, color: '#94a3b8' }}>
                        Purchased: {new Date(p.purchasedAt).toLocaleDateString()}
                      </p>
                      {p.transactionId && !p.transactionId.startsWith('PENDING') && (
                        <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                          Txn: {p.transactionId.substring(0, 16)}...
                        </p>
                      )}
                    </div>
                    <div className="sbc-footer">
                      <div>
                        <span className="sbc-price" style={{ color: '#059669' }}>Rs. {p.price}</span>
                        <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                          {p.paymentMethod === 'esewa' ? '💚 eSewa' : '💳 Direct'}
                        </div>
                      </div>
                      <a href={item.fileUrl} target="_blank" rel="noopener noreferrer" className="sbc-download-btn">
                        ⬇ Download
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
