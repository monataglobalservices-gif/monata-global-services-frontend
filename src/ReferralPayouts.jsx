import React, { useEffect, useState } from 'react';
const money = (amount, currency = 'KES') => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(amount || 0));
const label = (value = '') => String(value).replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function ReferralPayouts({ data, api, refresh, onNotice, onError, busy, setBusy, user }) {
  const [currency, setCurrency] = useState('KES');
  const [banks, setBanks] = useState([]);
  const [bankCode, setBankCode] = useState('');
  const payouts = data?.payouts || [];
  const available = Number(currency === 'USD' ? data?.availableUsd || 0 : data?.availableKes || 0);
  useEffect(() => {
    let active = true;
    if (currency === 'USD') api('/referrals/payout-banks').then((items) => { if (active) { setBanks(items || []); setBankCode((items || [])[0]?.code || ''); } }).catch((error) => { if (active) onError(error.message); });
    return () => { active = false; };
  }, [currency]);
  const submit = async (event) => {
    event.preventDefault(); const formElement = event.currentTarget; const form = new FormData(formElement); setBusy(true); onError('');
    try { await api('/referrals/payouts', { method: 'POST', body: JSON.stringify({ currency, amount: Number(form.get('amount')), phone: currency === 'KES' ? form.get('phone') : undefined, bankCode: currency === 'USD' ? bankCode : undefined, accountNumber: currency === 'USD' ? form.get('accountNumber') : undefined, message: form.get('message') }) }); onNotice('Payout request submitted for admin review.'); formElement.reset(); await refresh(); }
    catch (error) { onError(error.message || 'Could not submit payout request.'); }
    finally { setBusy(false); }
  };
  return <div className="referral-payouts-page"><section className="dash-panel"><div className="dash-panel-heading"><div><span className="about-kicker">EARNED COMMISSION</span><h2>Request a payout</h2></div><span className="dash-status">M-PESA or USD bank transfer</span></div><p>Only earned commission from fully paid contracts is available. M-PESA payouts use KES commissions; bank payouts use USD commissions to Kenyan USD accounts.</p>
    <form className="dash-ticket-form" onSubmit={submit}><label>Payout currency and method<select value={currency} onChange={(event) => setCurrency(event.target.value)}><option value="KES">KES — M-PESA</option><option value="USD">USD — Kenyan USD bank account</option></select></label><p>Available: <strong>{money(available, currency)}</strong></p><label>Amount ({currency})<input name="amount" type="number" min="0.01" max={available} step="0.01" required disabled={available <= 0}/></label>{currency === 'KES' ? <label>M-PESA phone number<input name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={user.phone || ''} placeholder="0712345678 or +254712345678" required/></label> : <><label>Kenyan USD bank<select required value={bankCode} onChange={(event) => setBankCode(event.target.value)}><option value="">Choose a bank</option>{banks.map((bank) => <option key={bank.code} value={bank.code}>{bank.name}</option>)}</select></label><label>USD bank account number<input name="accountNumber" inputMode="numeric" autoComplete="off" minLength="4" maxLength="34" required/></label></>}<label>Message for Monata (optional)<textarea name="message" rows="3" maxLength="1000" placeholder="Add a note for the administrator"/></label><button className="dash-action" disabled={busy || available <= 0 || (currency === 'USD' && !bankCode)}>{busy ? 'Submitting…' : 'Submit payout request'}</button>{available <= 0 && <p>You do not have an available {currency} commission balance yet.</p>}</form>
  </section><section className="dash-panel"><div className="dash-panel-heading"><div><span className="about-kicker">REQUEST TRACKING</span><h2>Your payout requests</h2></div><span className="dash-count">{payouts.length}</span></div>{payouts.length ? payouts.map((item) => <article className="dash-record" key={item.id}><span className="dash-record-mark">{item.currency}</span><div className="dash-record-main"><div className="dash-record-line"><h3>{money(item.amount, item.currency)}</h3><span className="dash-status">{label(item.status)}</span></div><p>To {item.payoutMethod === 'BANK' ? `USD bank account ending ${String(item.accountNumber || '').slice(-4)}` : item.phone} · Requested {new Date(item.requestedAt || item.createdAt).toLocaleDateString()}</p>{item.message && <p>Your message: {item.message}</p>}{item.adminNote && <p>Admin note: {item.adminNote}</p>}{item.status === 'PROCESSING' && <p>Paystack is processing the transfer.</p>}</div></article>) : <div className="dash-empty">Your payout requests will appear here.</div>}</section></div>;
}
