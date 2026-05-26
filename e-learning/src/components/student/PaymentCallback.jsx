import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export default function PaymentCallback() {
  const [searchParams] = useSearchParams();
  const [status, setStatus]   = useState('verifying');
  const [detail, setDetail]   = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [amount, setAmount]   = useState('');
  const [itemTitle, setItemTitle] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // eSewa returns: ?data=<base64encodedJSON>
    const encodedData   = searchParams.get('data');
    const failureStatus = searchParams.get('status');

    if (failureStatus === 'failed' || (!encodedData && failureStatus)) {
      setStatus('failed');
      setDetail('Payment was not completed or was cancelled.');
      return;
    }

    if (!encodedData) {
      setStatus('failed');
      setDetail('No payment data received from eSewa.');
      return;
    }

    // Decode to check status before calling backend
    let decoded;
    try {
      decoded = JSON.parse(atob(encodedData));
    } catch (e) {
      setStatus('failed');
      setDetail('Invalid payment response from eSewa.');
      return;
    }

    if (decoded.status !== 'COMPLETE') {
      setStatus('cancelled');
      setDetail(`Payment status: ${decoded.status}. No charge was made.`);
      return;
    }

    // Verify with backend
    const verify = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ encodedData })
        });
        const data = await res.json();
        if (res.ok) {
          setStatus('success');
          setFileUrl(data.fileUrl || '');
          setAmount(data.amount || '');
          setItemTitle(data.itemTitle || '');
          setDetail(`Transaction ID: ${data.transactionId}`);
        } else {
          setStatus('failed');
          setDetail(data.message || 'Verification failed');
        }
      } catch (e) {
        setStatus('failed');
        setDetail('Could not connect to server for verification.');
      }
    };

    verify();
  }, []);

  const CONFIG = {
    verifying: { icon: '⏳', title: 'Verifying Payment...', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
    success:   { icon: '🎉', title: 'Payment Successful!',  color: '#059669', bg: '#f0fdf4', border: '#bbf7d0' },
    failed:    { icon: '❌', title: 'Payment Failed',       color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
    cancelled: { icon: '↩', title: 'Payment Cancelled',    color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
  };

  const c = CONFIG[status];

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4f8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{
        background: 'white', borderRadius: 20, padding: 48, maxWidth: 500, width: '100%',
        textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.08)', border: `1.5px solid ${c.border}`
      }}>

        {/* eSewa branding */}
        <div style={{
          background: 'linear-gradient(135deg,#60bb46,#3d9e2a)',
          borderRadius: 12, padding: '10px 20px', marginBottom: 24,
          display: 'inline-flex', alignItems: 'center', gap: 8
        }}>
          <span style={{ fontSize: 20 }}>💚</span>
          <span style={{ color: 'white', fontSize: 18, fontWeight: 900 }}>eSewa</span>
          <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>Nepal</span>
        </div>

        <div style={{ fontSize: 56, marginBottom: 12 }}>{c.icon}</div>
        <h2 style={{ margin: '0 0 10px', fontSize: 24, fontWeight: 800, color: c.color }}>{c.title}</h2>

        {status === 'verifying' && (
          <p style={{ color: '#64748b', fontSize: 15 }}>Please wait while we verify your payment with eSewa...</p>
        )}

        {status === 'success' && (
          <>
            {itemTitle && (
              <div style={{ background: '#f0fdf4', borderRadius: 10, padding: '12px 16px', marginBottom: 16, border: '1px solid #bbf7d0' }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#065f46' }}>{itemTitle}</div>
                {amount && <div style={{ fontSize: 22, fontWeight: 900, color: '#059669', marginTop: 4 }}>Rs. {amount}</div>}
              </div>
            )}
            <p style={{ color: '#374151', fontSize: 14, marginBottom: 8 }}>
              Your purchase is complete. You can now download the item.
            </p>
            <p style={{ color: '#94a3b8', fontSize: 12, marginBottom: 24 }}>{detail}</p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              {fileUrl && (
                <a href={fileUrl} target="_blank" rel="noopener noreferrer"
                  style={{ padding: '12px 24px', background: 'linear-gradient(135deg,#059669,#047857)', color: 'white', borderRadius: 12, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
                  ⬇ Download Now
                </a>
              )}
              <button onClick={() => navigate('/student/store')}
                style={{ padding: '12px 24px', background: '#eff6ff', color: '#2563eb', border: '1.5px solid #bfdbfe', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 14, fontFamily: 'inherit' }}>
                ← Back to Store
              </button>
            </div>
          </>
        )}

        {(status === 'failed' || status === 'cancelled') && (
          <>
            <p style={{ color: '#64748b', fontSize: 14, background: c.bg, padding: '10px 16px', borderRadius: 10, marginBottom: 24, border: `1px solid ${c.border}` }}>
              {detail}
            </p>
            <button onClick={() => navigate('/student/store')}
              style={{ padding: '12px 28px', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 14, fontFamily: 'inherit' }}>
              ← Back to Store
            </button>
          </>
        )}
      </div>
    </div>
  );
}
