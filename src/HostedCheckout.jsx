import React, { useEffect, useState } from 'react';

export default function HostedCheckout({ invoices, api, refresh }) {
  const [invoiceId, setInvoiceId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [reference, setReference] = useState('');
  const [status, setStatus] = useState('');
  const outstanding = (invoices || []).filter((invoice) => ['KES', 'USD'].includes(String(invoice.currency || '').toUpperCase()) && !['PAID', 'CANCELLED', 'DRAFT'].includes(String(invoice.status || '').toUpperCase()));
  const startCheckout = async (event) => {
    event.preventDefault();
    if (!invoiceId) { setMessage('Choose an invoice before continuing.'); return; }
    setBusy(true); setMessage(''); setReference(''); setStatus('');
    try {
      const payment = await api('/payments/checkout', { method: 'POST', body: JSON.stringify({ invoiceId }) });
      if (payment?.authorizationUrl) window.location.assign(payment.authorizationUrl);
      else { setReference(payment?.reference || ''); setStatus(payment?.status || 'pending'); setMessage('Payment is pending. We are checking for a verified result.'); }
    } catch (error) { setMessage(error.message || 'Could not open Paystack Checkout. Please try again.'); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    if (!reference || status !== 'pending') return undefined;
    let active = true;
    let timer;
    const check = async () => {
      try {
        const payment = await api(`/payments/verify/${encodeURIComponent(reference)}`);
        if (!active) return;
        const current = String(payment?.status || 'pending').toLowerCase();
        setStatus(current);
        if (current === 'successful') { setMessage('Payment confirmed. Your invoice is being refreshed.'); await refresh?.(); }
        else if (current === 'failed') setMessage('Payment failed. You can retry checkout.');
        else if (current === 'abandoned') setMessage('Payment was cancelled or not completed. You can retry checkout.');
        else if (current === 'expired') setMessage('The payment session expired. You can retry checkout.');
        else { setMessage('Payment is still pending. Waiting for Paystack to confirm the result…'); timer = window.setTimeout(check, 10000); }
      } catch (error) { if (active) setMessage(error.message || 'Could not check payment status. Retrying shortly.'); if (active) timer = window.setTimeout(check, 10000); }
    };
    timer = window.setTimeout(check, 10000);
    return () => { active = false; window.clearTimeout(timer); };
  }, [reference, status]);

  return <section className="dash-ticket-form hosted-checkout" aria-label="Pay with card or other methods">
    <h3>Pay by card or other methods</h3>
    <p>Paystack Checkout shows methods enabled for your invoice, including eligible cards for international customers. Enter card details on Paystack.</p>
    {outstanding.length ? <form onSubmit={startCheckout}><label>Invoice<select required value={invoiceId} onChange={(event) => setInvoiceId(event.target.value)}><option value="">Choose an invoice</option>{outstanding.map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.description || invoice.title || 'Invoice'} — {invoice.currency || 'KES'} {invoice.amount ?? invoice.total ?? ''}</option>)}</select></label><button className="dash-action" disabled={busy || status === 'pending'}>{busy ? 'Opening Paystack…' : 'Continue to secure checkout'}</button>{message && <p role="status" aria-live="polite">{message}</p>}{reference && <small className="dash-meta">Reference: {reference}</small>}</form> : <p className="dash-empty">There are no outstanding invoices available for payment.</p>}
  </section>;
}
