import React, { useState, useCallback } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const PERIOD_OPTIONS = [
  { value: 'today',          label: 'Today' },
  { value: 'yesterday',      label: 'Yesterday' },
  { value: 'this_week',      label: 'This Week' },
  { value: 'last_week',      label: 'Last Week' },
  { value: 'this_month',     label: 'This Month' },
  { value: 'last_month',     label: 'Last Month' },
  { value: 'financial_year', label: 'Current Financial Year' },
  { value: 'all',            label: 'All Transactions' },
  { value: 'custom',         label: 'Custom Date Range' },
];

/**
 * TreasuryPassbookDialog
 * ======================
 * Shared passbook download dialog used by BOTH:
 *   - TreasuryDashboard.js     (InsightFlow Core)
 *   - SuiteTreasuryDashboard.js (Business Suite)
 *
 * Props:
 *   isOpen          {boolean}  Whether the dialog is visible
 *   onClose         {fn}       Close callback
 *   apiEndpoint     {string}   e.g. '/accounts/treasury/passbook/'
 *   treasuryType    {string}   'inventory' | 'suite'
 *   categoryChoices {Array}    [{ value, label }] optional
 */
export default function TreasuryPassbookDialog({
  isOpen,
  onClose,
  apiEndpoint,
  treasuryType = 'inventory',
  categoryChoices = [],
}) {
  const [period,   setPeriod]   = useState('this_month');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo,   setDateTo]   = useState('');
  const [category, setCategory] = useState('');
  const [txType,   setTxType]   = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [emptyMsg, setEmptyMsg] = useState('');

  const typeLabel = treasuryType === 'suite'
    ? 'Business Suite Treasury'
    : 'Business Treasury — InsightFlow Core';

  const resetState = useCallback(() => {
    setPeriod('this_month');
    setDateFrom('');
    setDateTo('');
    setCategory('');
    setTxType('');
    setError('');
    setEmptyMsg('');
    setLoading(false);
  }, []);

  const handleClose = () => {
    if (loading) return;
    resetState();
    onClose();
  };

  const handleDownload = async () => {
    if (loading) return;

    if (period === 'custom') {
      if (!dateFrom || !dateTo) {
        setError('Please select both Start Date and End Date for a custom range.');
        return;
      }
      if (dateFrom > dateTo) {
        setError('Start Date must be on or before End Date.');
        return;
      }
    }

    setError('');
    setEmptyMsg('');
    setLoading(true);

    try {
      const params = { period };
      if (period === 'custom') {
        params.date_from = dateFrom;
        params.date_to   = dateTo;
      }
      if (category) params.category = category;
      if (txType)   params.type     = txType;

      const response = await axios.get(
        `${API_URL}${apiEndpoint}`,
        {
          params,
          responseType: 'blob',
          headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` },
          validateStatus: (s) => s < 600,
        }
      );

      // Detect JSON responses (empty state / error)
      const contentType = response.headers['content-type'] || '';
      if (contentType.includes('application/json')) {
        const text = await response.data.text();
        let json = {};
        try { json = JSON.parse(text); } catch (_) {}
        if (json.empty) {
          setEmptyMsg(json.message || 'No transactions found for the selected period.');
          setLoading(false);
          return;
        }
        if (json.error) {
          setError(json.error);
          setLoading(false);
          return;
        }
      }

      if (response.status !== 200) {
        setError('Server error. Please try again.');
        setLoading(false);
        return;
      }

      // Extract filename from Content-Disposition header
      const disposition = response.headers['content-disposition'] || '';
      let filename = 'Treasury_Passbook.pdf';
      const filenameMatch = disposition.match(/filename="?([^"\n]+)"?/);
      if (filenameMatch) filename = filenameMatch[1];

      // Trigger browser download
      const blobUrl = window.URL.createObjectURL(
        new Blob([response.data], { type: 'application/pdf' })
      );
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.setAttribute('download', filename);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(blobUrl);

      handleClose();
    } catch (err) {
      console.error('Passbook download error:', err);
      setError('Failed to generate passbook. Please try again.');
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={(e) => e.target === e.currentTarget && handleClose()}>
      <div style={styles.modal} role="dialog" aria-modal="true" aria-label="Download Treasury Passbook">

        {/* ---- Header ---- */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={styles.headerIcon}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                      stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <polyline points="14,2 14,8 20,8" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round"/>
                <line x1="16" y1="13" x2="8" y2="13" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round"/>
                <line x1="16" y1="17" x2="8" y2="17" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <div style={styles.title}>Download Treasury Passbook</div>
              <div style={styles.subtitle}>{typeLabel}</div>
            </div>
          </div>
          <button style={styles.closeBtn} onClick={handleClose} disabled={loading} aria-label="Close dialog">
            &#x2715;
          </button>
        </div>

        {/* ---- Body ---- */}
        <div style={styles.body}>

          {/* Period selector */}
          <div style={styles.fieldGroup}>
            <label htmlFor="passbook-period" style={styles.label}>Statement Period</label>
            <select
              id="passbook-period"
              style={styles.select}
              value={period}
              onChange={(e) => { setPeriod(e.target.value); setError(''); setEmptyMsg(''); }}
              disabled={loading}
            >
              {PERIOD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Custom date range */}
          {period === 'custom' && (
            <div style={styles.dateRow}>
              <div style={{ ...styles.fieldGroup, flex: 1 }}>
                <label htmlFor="passbook-date-from" style={styles.label}>Start Date</label>
                <input
                  id="passbook-date-from"
                  type="date"
                  style={styles.input}
                  value={dateFrom}
                  onChange={(e) => { setDateFrom(e.target.value); setError(''); }}
                  disabled={loading}
                  max={dateTo || undefined}
                />
              </div>
              <div style={{ ...styles.fieldGroup, flex: 1 }}>
                <label htmlFor="passbook-date-to" style={styles.label}>End Date</label>
                <input
                  id="passbook-date-to"
                  type="date"
                  style={styles.input}
                  value={dateTo}
                  onChange={(e) => { setDateTo(e.target.value); setError(''); }}
                  disabled={loading}
                  min={dateFrom || undefined}
                />
              </div>
            </div>
          )}

          {/* Optional filters */}
          <div style={styles.optionalLabel}>Optional Filters</div>
          <div style={styles.filterRow}>
            {categoryChoices.length > 0 && (
              <div style={{ ...styles.fieldGroup, flex: 1 }}>
                <label htmlFor="passbook-category" style={styles.label}>Category</label>
                <select
                  id="passbook-category"
                  style={styles.select}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={loading}
                >
                  <option value="">All Categories</option>
                  {categoryChoices.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
            )}
            <div style={{ ...styles.fieldGroup, flex: 1 }}>
              <label htmlFor="passbook-tx-type" style={styles.label}>Transaction Type</label>
              <select
                id="passbook-tx-type"
                style={styles.select}
                value={txType}
                onChange={(e) => setTxType(e.target.value)}
                disabled={loading}
              >
                <option value="">All Types</option>
                <option value="in">Cash In (Credits)</option>
                <option value="out">Cash Out (Debits)</option>
              </select>
            </div>
          </div>

          {/* Info box */}
          <div style={styles.infoBox}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 2 }}>
              <circle cx="12" cy="12" r="10" stroke="#2563EB" strokeWidth="2"/>
              <line x1="12" y1="8" x2="12" y2="12" stroke="#2563EB" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="12" cy="16" r="1" fill="#2563EB"/>
            </svg>
            <span style={{ fontSize: 12, color: '#1E40AF', lineHeight: 1.55 }}>
              The passbook includes a full transaction statement with running balance,
              financial summary, company branding, and a professional final summary page.
            </span>
          </div>

          {/* Empty state message */}
          {emptyMsg && (
            <div style={styles.emptyBox}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
                <circle cx="12" cy="12" r="10" stroke="#D97706" strokeWidth="2"/>
                <line x1="12" y1="8" x2="12" y2="13" stroke="#D97706" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="12" cy="16" r="1" fill="#D97706"/>
              </svg>
              <span style={{ fontSize: 12.5, color: '#92400E', lineHeight: 1.5 }}>{emptyMsg}</span>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div style={styles.errorBox}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
                <circle cx="12" cy="12" r="10" stroke="#DC2626" strokeWidth="2"/>
                <line x1="12" y1="8" x2="12" y2="13" stroke="#DC2626" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="12" cy="16" r="1" fill="#DC2626"/>
              </svg>
              <span style={{ fontSize: 12.5, color: '#991B1B', lineHeight: 1.5 }}>{error}</span>
            </div>
          )}
        </div>

        {/* ---- Footer ---- */}
        <div style={styles.footer}>
          <button style={styles.cancelBtn} onClick={handleClose} disabled={loading}>
            Cancel
          </button>
          <button
            id="passbook-generate-btn"
            style={{ ...styles.generateBtn, opacity: loading ? 0.78 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
            onClick={handleDownload}
            disabled={loading}
          >
            {loading ? (
              <>
                <span style={styles.spinner} aria-hidden="true" />
                Generating PDF...
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ marginRight: 7 }}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
                        stroke="white" strokeWidth="2.2" strokeLinecap="round"/>
                  <polyline points="7 10 12 15 17 10" stroke="white" strokeWidth="2.2" strokeLinecap="round"/>
                  <line x1="12" y1="15" x2="12" y2="3" stroke="white" strokeWidth="2.2" strokeLinecap="round"/>
                </svg>
                Download Passbook PDF
              </>
            )}
          </button>
        </div>
      </div>

      {/* Keyframe animations injected inline */}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes passbookFadeIn { from { opacity:0; } to { opacity:1; } }
        @keyframes passbookSlideUp { from { opacity:0; transform:translateY(16px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
      `}</style>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 1100,
    background: 'rgba(15,23,42,0.55)',
    backdropFilter: 'blur(4px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 16,
    animation: 'passbookFadeIn 0.18s ease',
  },
  modal: {
    background: '#ffffff',
    borderRadius: 16,
    width: '100%', maxWidth: 520,
    boxShadow: '0 25px 60px rgba(15,23,42,0.2), 0 4px 16px rgba(15,23,42,0.1)',
    overflow: 'hidden',
    animation: 'passbookSlideUp 0.2s ease',
  },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '20px 24px 16px',
    borderBottom: '1px solid #E8F0FE',
    background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 12 },
  headerIcon: {
    width: 44, height: 44, borderRadius: 12,
    background: 'linear-gradient(135deg, #BFDBFE, #93C5FD)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 2px 8px rgba(59,130,246,0.25)',
  },
  title:    { fontSize: 16, fontWeight: 700, color: '#0F172A', lineHeight: 1.3 },
  subtitle: { fontSize: 11.5, color: '#2563EB', fontWeight: 600, marginTop: 2 },
  closeBtn: {
    background: 'transparent', border: 'none', cursor: 'pointer',
    color: '#94A3B8', fontSize: 18, lineHeight: 1, padding: '4px 6px', borderRadius: 6,
    transition: 'color 0.15s',
  },
  body: { padding: '20px 24px' },
  fieldGroup: { marginBottom: 14 },
  label: {
    display: 'block', fontSize: 12.5, fontWeight: 600,
    color: '#374151', marginBottom: 5,
  },
  select: {
    width: '100%', padding: '9px 12px', borderRadius: 8,
    border: '1.5px solid #D1D5DB', fontSize: 13.5, color: '#1E293B',
    background: '#FAFAFA', outline: 'none', cursor: 'pointer',
  },
  input: {
    width: '100%', padding: '9px 12px', borderRadius: 8,
    border: '1.5px solid #D1D5DB', fontSize: 13.5, color: '#1E293B',
    background: '#FAFAFA', outline: 'none', boxSizing: 'border-box',
  },
  dateRow:   { display: 'flex', gap: 12, marginBottom: 14 },
  filterRow: { display: 'flex', gap: 12 },
  optionalLabel: {
    fontSize: 11, fontWeight: 700, color: '#9CA3AF',
    textTransform: 'uppercase', letterSpacing: '0.07em',
    marginBottom: 10, marginTop: 2,
  },
  infoBox: {
    display: 'flex', gap: 8, padding: '10px 14px',
    background: '#EFF6FF', border: '1px solid #BFDBFE',
    borderRadius: 8, marginTop: 12, alignItems: 'flex-start',
  },
  emptyBox: {
    display: 'flex', gap: 8, padding: '10px 14px',
    background: '#FFFBEB', border: '1px solid #FCD34D',
    borderRadius: 8, marginTop: 10, alignItems: 'flex-start',
  },
  errorBox: {
    display: 'flex', gap: 8, padding: '10px 14px',
    background: '#FEF2F2', border: '1px solid #FECACA',
    borderRadius: 8, marginTop: 10, alignItems: 'flex-start',
  },
  footer: {
    display: 'flex', justifyContent: 'flex-end', gap: 10,
    padding: '14px 24px', borderTop: '1px solid #F1F5F9',
    background: '#F8FAFC',
  },
  cancelBtn: {
    padding: '9px 20px', borderRadius: 8,
    border: '1.5px solid #D1D5DB',
    background: 'white', color: '#374151',
    fontSize: 13.5, fontWeight: 600,
    cursor: 'pointer', transition: 'all 0.15s',
  },
  generateBtn: {
    padding: '9px 22px', borderRadius: 8, border: 'none',
    background: 'linear-gradient(135deg, #1D4ED8, #2563EB)',
    color: 'white', fontSize: 13.5, fontWeight: 600,
    display: 'flex', alignItems: 'center',
    boxShadow: '0 4px 12px rgba(29,78,216,0.3)',
    transition: 'all 0.15s',
  },
  spinner: {
    display: 'inline-block', width: 14, height: 14, marginRight: 8,
    border: '2px solid rgba(255,255,255,0.35)',
    borderTopColor: 'white', borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
  },
};

