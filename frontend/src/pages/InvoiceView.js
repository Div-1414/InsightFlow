import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { calculateFinancials, isLegacyCalculation } from '../utils/financials';

const InvoiceView = () => {
  const { id } = useParams();
  const { API_URL, user , getCurrencySymbol } = useAuth();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoice();
  // eslint-disable-next-line
  }, [id]);

  const fetchInvoice = async () => {
    try {
      const res = await axios.get(`${API_URL}/sales/sales/${id}/invoice/`);
      setInvoice(res.data);
    } catch (err) {
      toast.error('Failed to load invoice details');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <div className="text-center py-5">Loading Invoice...</div>;
  }

  if (!invoice) {
    return <div className="text-center py-5 text-danger">Invoice not found.</div>;
  }

  const isLegacy = isLegacyCalculation(invoice.subtotal, invoice.discount, invoice.tax, invoice.grand_total);
  const { taxAmount, discountAmount } = calculateFinancials(invoice.subtotal, invoice.discount, invoice.tax);

  return (
    <div className="pb-4">
      {/* Hide controls during print using a custom CSS class .d-print-none in App.css usually standard in Bootstrap */}
      <div className="d-flex justify-content-between align-items-center mb-4 d-print-none">
        <Link to="/company/sales" className="btn btn-light shadow-sm">
          <i className="fa-solid fa-arrow-left me-2"></i> Back to Sales
        </Link>
        <button onClick={handlePrint} className="btn btn-primary shadow-sm">
          <i className="fa-solid fa-print me-2"></i> Print / Save PDF
        </button>
      </div>

      <div className="card border-0 shadow invoice-container p-5 bg-white" style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div className="row mb-5">
          <div className="col-sm-6">
            {invoice.company?.logo_url ? (
              <img src={`${invoice.company.logo_url}`} alt="Company Logo" style={{ maxHeight: '80px', objectFit: 'contain' }} className="mb-3" />
            ) : (
              <h2 className="fw-bold text-primary mb-3">{invoice.company?.name || 'Your Company'}</h2>
            )}
            
            <div className="text-muted small">
              <div className="fw-bold text-dark">{invoice.company?.name || user?.company_name}</div>
              {invoice.company?.address && <div style={{ whiteSpace: 'pre-wrap' }}>{invoice.company.address}</div>}
              {invoice.company?.email && <div>{invoice.company.email}</div>}
              {invoice.company?.phone && <div>{invoice.company.phone}</div>}
            </div>
          </div>
          
          <div className="col-sm-6 text-sm-end">
            <h1 className="fw-bold text-uppercase" style={{ letterSpacing: '2px', color: '#cbd5e1' }}>INVOICE</h1>
            <div className="mt-3">
              <table className="table table-sm table-borderless ms-auto" style={{ width: 'auto' }}>
                <tbody>
                  <tr>
                    <td className="text-muted text-end pe-3 fw-medium">Invoice No:</td>
                    <td className="fw-bold text-end">{invoice.invoice_number}</td>
                  </tr>
                  <tr>
                    <td className="text-muted text-end pe-3 fw-medium">Date:</td>
                    <td className="text-end">{new Date(invoice.sale_date).toLocaleDateString()}</td>
                  </tr>
                  <tr>
                    <td className="text-muted text-end pe-3 fw-medium">Status:</td>
                    <td className="text-end text-capitalize text-success fw-bold">{invoice.status}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="row mb-5">
          <div className="col-sm-6">
            <h6 className="text-muted text-uppercase fw-bold mb-2" style={{ fontSize: '12px', letterSpacing: '1px' }}>Bill To:</h6>
            {/* Business Name */}
            <div className="fw-bold fs-5 text-dark">{invoice.customer?.name}</div>
            {/* Contact Person */}
            {invoice.customer?.contact_person && (
              <div className="text-muted mt-1">
                <i className="fa-regular fa-user me-1 small"></i>
                {invoice.customer.contact_person}
              </div>
            )}
            <div className="text-muted mt-1 small">
              {invoice.customer?.address && <div style={{ whiteSpace: 'pre-wrap' }}>{invoice.customer.address}</div>}
              {invoice.customer?.email && <div>{invoice.customer.email}</div>}
              {invoice.customer?.phone && <div>{invoice.customer.phone}</div>}
              {/* GST Number */}
              {invoice.customer?.gst_number && (
                <div className="mt-1">
                  <span className="fw-medium text-dark">GSTIN:</span>{' '}
                  <code className="small">{invoice.customer.gst_number}</code>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="table-responsive mb-5">
          <table className="table table-borderless border-bottom align-middle">
            <thead className="border-bottom border-dark border-2">
              <tr>
                <th className="py-3 text-uppercase text-muted" style={{ fontSize: '12px', letterSpacing: '1px' }}>Description</th>
                <th className="py-3 text-center text-uppercase text-muted" style={{ fontSize: '12px', letterSpacing: '1px' }}>Qty</th>
                <th className="py-3 text-end text-uppercase text-muted" style={{ fontSize: '12px', letterSpacing: '1px' }}>Price</th>
                <th className="py-3 text-end text-uppercase text-muted" style={{ fontSize: '12px', letterSpacing: '1px' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr key={index} className="border-bottom">
                  <td className="py-3 fw-medium text-dark">{item.product_name}</td>
                  <td className="py-3 text-center text-muted">{item.quantity}</td>
                  <td className="py-3 text-end text-muted">{getCurrencySymbol()}{parseFloat(item.unit_price).toFixed(2)}</td>
                  <td className="py-3 text-end fw-medium text-dark">{getCurrencySymbol()}{parseFloat(item.total_price).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="row">
          <div className="col-sm-7">
            {invoice.notes && (
              <div className="bg-light p-3 rounded text-muted small">
                <h6 className="fw-bold text-dark mb-1">Notes</h6>
                <div style={{ whiteSpace: 'pre-wrap' }}>{invoice.notes}</div>
              </div>
            )}
          </div>
          <div className="col-sm-5">
            <table className="table table-borderless table-sm">
              <tbody>
                <tr>
                  <td className="text-muted fw-medium pb-2">Subtotal</td>
                  <td className="text-end fw-medium text-dark pb-2">{getCurrencySymbol()}{parseFloat(invoice.subtotal).toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="text-muted fw-medium pb-2">Tax {isLegacy || parseFloat(invoice.tax) === 0 ? '' : `(${parseFloat(invoice.tax)}%)`}</td>
                  <td className="text-end fw-medium text-dark pb-2">{getCurrencySymbol()}{isLegacy ? parseFloat(invoice.tax).toFixed(2) : taxAmount.toFixed(2)}</td>
                </tr>
                {parseFloat(invoice.discount) > 0 && (
                  <tr>
                    <td className="text-muted fw-medium pb-2 border-bottom">Discount {isLegacy ? '' : `(${parseFloat(invoice.discount)}%)`}</td>
                    <td className="text-end fw-medium text-danger pb-2 border-bottom">-{getCurrencySymbol()}{isLegacy ? parseFloat(invoice.discount).toFixed(2) : discountAmount.toFixed(2)}</td>
                  </tr>
                )}
                <tr>
                  <td className="text-dark fw-bold fs-5 pt-3">Total Due</td>
                  <td className="text-end fw-bold text-primary fs-5 pt-3">{getCurrencySymbol()}{parseFloat(invoice.grand_total).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="text-center mt-5 pt-5 text-muted small" style={{ borderTop: '1px solid #eee' }}>
          Thank you for your business!
        </div>
      </div>
    </div>
  );
};

export default InvoiceView;
