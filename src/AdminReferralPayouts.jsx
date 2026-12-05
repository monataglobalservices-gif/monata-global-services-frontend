import React, { useState } from 'react';
const money = (amount, currency = 'KES') => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(amount || 0));
const label = (value = '') => String(value).replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function AdminReferralPayouts({ value, api, refresh, onError }) {
  const [busyId, setBusyId] = useState('');
  const [otpById, setOtpById] = useState({});
  const items = value?.items || [];
  const run = async (id, action, body = {}) => {
    setBusyId(id); onError('');
    try { await api(`/admin/referral-payouts/${id}/${action}`, { method: 'POST', body: JSON.stringify(body) }); await refresh(); }
    catch (error) { onError(error.message || 'Could not update payout request.'); }
    finally { setBusyId(''); }
  };
  return <section className="dash-panel referral-payouts-panel"><div className="dash-panel-heading"><div><span className="about-kicker">COMMISSION DISBURSEMENTS</span><h2>Referrer payout requests</h2></div><span className="dash-count">{items.length}</span></div><p>Review the requested amount, payout destination, and referrer message. Approving reserves the commission; use Send payout to start the Paystack transfer.</p>
    {items.length ? items.map((item) => <article className="dash-record payout-record" key={item.id}><span className="dash-record-mark">{item.currency}</span><div className="dash-record-main"><div className="dash-record-line"><h3>{item.referrer?.firstName} {item.referrer?.lastName}</h3><span className="dash-status">{label(item.status)}</span></div><p>{item.referrer?.email} · {money(item.amount, item.currency)} to {item.payoutMethod === 'BANK' ? `USD bank ${item.bankCode}, account ending ${String(item.accountNumber || '').slice(-4)}` : `${item.phone} via M-PESA`}</p><p>{item.message || 'No message from referrer.'}</p>{item.adminNote && <p>Admin note: {item.adminNote}</p>}<small className="dash-meta">Reference: {item.reference}</small><div className="dash-inline-actions">{item.status === 'REQUESTED' && <><button className="dash-action" disabled={busyId === item.id} onClick={() => run(item.id, 'review', { decision: 'approve' })}>Approve</button><button className="dash-action secondary" disabled={busyId === item.id} onClick={() => run(item.id, 'review', { decision: 'reject' })}>Reject</button></>}{item.status === 'APPROVED' && <button className="dash-action" disabled={busyId === item.id} onClick={() => run(item.id, 'send')}>{busyId === item.id ? 'Sending…' : 'Send payout with Paystack'}</button>}{['PROCESSING', 'OTP_REQUIRED'].includes(item.status) && <button className="dash-action secondary" disabled={busyId === item.id} onClick={() => run(item.id, 'refresh')}>Check transfer status</button>}</div>{item.status === 'OTP_REQUIRED' && <form className="dash-ticket-form" onSubmit={(event) => { event.preventDefault(); run(item.id, 'finalize', { otp: otpById[item.id] || '' }); }}><label>Paystack transfer OTP<input required inputMode="numeric" autoComplete="one-time-code" value={otpById[item.id] || ''} onChange={(event) => setOtpById({ ...otpById, [item.id]: event.target.value })}/></label><button className="dash-action" disabled={busyId === item.id}>Confirm Paystack transfer</button></form>}</div></article>) : <div className="dash-empty">No payout requests have been submitted.</div>}
  </section>;
}
