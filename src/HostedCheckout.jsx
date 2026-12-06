import React, { useEffect, useState } from 'react';

export default function HostedCheckout({ invoices, api, refresh }) {
  const [invoiceId, setInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [reference, setReference] = useState('');
  const [status, setStatus] = useState('');
  const outstanding = (invoices || []).filter((invoice) => ['KES', 'USD'].includes(String(invoice.currency || '').toUpperCase()) && Number(invoice.balanceDue ?? (Number(invoice.amount ?? invoice.total ?? 0) - Number(invoice.amountPaid || 0))) > 0 && !['CANCELLED', 'DRAFT'].includes(String(invoice.status || '').toUpperCase()));
  const selectedInvoice = outstanding.find((invoice) => invoice.id === invoiceId);
  const balanceDue = selectedInvoice ? Number(selectedInvoice.balanceDue ?? (Number(selectedInvoice.amount ?? selectedInvoice.total ?? 0) - Number(selectedInvoice.amountPaid || 0))) : 0;
  const startCheckout = async (event) => {
    event.preventDefault();
    if (!invoiceId) { setMessage('Choose an invoice before continuing.'); return; }
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0 || Number(amount) > balanceDue) { setMessage('Enter an amount greater than zero and no more than the remaining balance.'); return; }
    setBusy(true); setMessage(''); setReference(''); setStatus('');
    try {
      const payment = await api('/payments/checkout', { method: 'POST', body: JSON.stringify({ invoiceId, amount: Number(amount) }) });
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
    {outstanding.length ? <form onSubmit={startCheckout}><label>Invoice<select required value={invoiceId} onChange={(event) => { const id = event.target.value; setInvoiceId(id); const invoice = outstanding.find((item) => item.id === id); setAmount(invoice ? Number(invoice.balanceDue ?? (Number(invoice.amount ?? invoice.total ?? 0) - Number(invoice.amountPaid || 0))).toFixed(2) : ''); }}><option value="">Choose an invoice</option>{outstanding.map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.description || invoice.title || 'Invoice'} — {invoice.currency || 'KES'} {invoice.balanceDue ?? invoice.amount ?? invoice.total ?? ''} due</option>)}</select></label>{selectedInvoice && <><p className="dash-meta">Remaining balance: {selectedInvoice.currency || 'KES'} {balanceDue.toLocaleString()}</p><label>Amount to pay<input type="number" min="0.01" max={balanceDue} step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)}/></label></>}<button className="dash-action" disabled={busy || status === 'pending'}>{busy ? 'Opening Paystack…' : 'Continue to secure checkout'}</button>{message && <p role="status" aria-live="polite">{message}</p>}{reference && <small className="dash-meta">Reference: {reference}</small>}</form> : <p className="dash-empty">There are no outstanding invoices available for payment.</p>}
  </section>;
}
