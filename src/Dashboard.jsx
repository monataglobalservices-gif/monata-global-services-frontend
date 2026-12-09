import React, { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Activity, ArrowRight, BadgeCheck, Bell, BriefcaseBusiness, CalendarDays, Check, ChevronDown, CircleDollarSign, ClipboardCheck, ClipboardList, Download, FileText, FolderKanban, Handshake, Headphones, LayoutDashboard, LifeBuoy, LogOut, MessageCircle, Paperclip, PhoneCall, RefreshCw, Search, Send, Settings, Trash2, Users, Wallet, X } from 'lucide-react';
import { DEFAULT_REFERRAL_AGREEMENT } from './referralAgreement';
import HostedCheckout from './HostedCheckout';
import AdminReferralPayouts from './AdminReferralPayouts';
const API = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : 'https://monata-global-services-backend.onrender.com/api')).replace(/\/$/, '');
const SOCKET_URL = API.replace(/\/api\/?$/, '');
const CALL_ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];

const waitForIceGathering = (peer) => peer.iceGatheringState === 'complete' ? Promise.resolve() : new Promise((resolve) => {
  const finish = () => { window.clearTimeout(timeout); peer.removeEventListener('icegatheringstatechange', onChange); resolve(); };
  const onChange = () => { if (peer.iceGatheringState === 'complete') finish(); };
  const timeout = window.setTimeout(finish, 12000);
  peer.addEventListener('icegatheringstatechange', onChange);
});
const acquireCallMedia = async () => {
  try { return await navigator.mediaDevices.getUserMedia({ audio: true, video: true }); }
  catch (videoFailure) {
    try { return await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { throw videoFailure; }
  }
};

const DEPARTMENTS = ['VIRTUAL_ASSISTANCE', 'DEVELOPMENT', 'SOCIAL_MEDIA', 'DIGITAL_MARKETING', 'CUSTOMER_SUPPORT', 'GRAPHIC_DESIGN'];
const pretty = (value = '') => String(value).replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
const isoDate = (value) => value ? new Date(value).toISOString() : undefined;

function AdminReferralWorkspace({ value, page = 'Overview', onNavigate }) {
  const partners = value?.referrers || value?.data?.referrers || [];
  const contracts = value?.contracts || value?.data?.contracts || [];
  const clientCount = partners.reduce((total, partner) => total + (partner.referrals?.length || 0), 0);
  const fullyPaidCount = contracts.filter((contract) => contract.fullyPaidAt).length;
  const initials = (person) => `${person?.firstName?.[0] || ''}${person?.lastName?.[0] || ''}`.toUpperCase() || 'R';
  return <section className="dash-panel referral-admin-overview">
    <header className="ref-admin-heading"><div><span className="about-kicker">PARTNER PROGRAM</span><h2>Referral overview</h2><p>Manage partner relationships, attributed clients, and contract progress.</p></div><span className="ref-admin-heading-icon"><Handshake size={21}/></span></header>
    <div className="ref-admin-stats">
      <article><span><Users size={15}/> Active partners</span><b>{partners.filter((partner) => partner.isActive !== false).length}</b><small>Referral accounts</small></article>
      <article><span><Users size={15}/> Referred clients</span><b>{clientCount}</b><small>Accounts attributed to partners</small></article>
      <article><span><FileText size={15}/> Contracts</span><b>{contracts.length}</b><small>Created from referrals</small></article>
      <article><span><BadgeCheck size={15}/> Fully paid</span><b>{fullyPaidCount}</b><small>Eligible for commission</small></article>
    </div>
    {page === 'Overview' && <div className="ref-admin-shortcuts"><button onClick={() => onNavigate('Referrers')}><span className="ref-shortcut-icon"><Users size={17}/></span><span><b>Referrers</b><small>Review partner accounts and attributed clients</small></span><strong>{partners.length}</strong><ArrowRight size={16}/></button><button onClick={() => onNavigate('Contracts')}><span className="ref-shortcut-icon"><FileText size={17}/></span><span><b>Contracts</b><small>Review status and commission eligibility</small></span><strong>{contracts.length}</strong><ArrowRight size={16}/></button><button onClick={() => onNavigate('Agreements')}><span className="ref-shortcut-icon"><BadgeCheck size={17}/></span><span><b>Agreements</b><small>Manage versions, signatures, and receipts</small></span><ArrowRight size={16}/></button><button onClick={() => onNavigate('Program settings')}><span className="ref-shortcut-icon"><CircleDollarSign size={17}/></span><span><b>Program settings</b><small>Set the partner commission rate</small></span><ArrowRight size={16}/></button></div>}
    {page === 'Referrers' && <><div className="ref-admin-section-head"><div><span className="about-kicker">PARTNER DIRECTORY</span><h3>Referrers</h3></div><span className="ref-admin-count">{partners.length} {partners.length === 1 ? 'partner' : 'partners'}</span></div>
    {partners.length ? <div className="ref-partner-list">{partners.map((partner) => <article className="ref-partner-card" key={partner.id}>
      <span className="ref-partner-avatar">{initials(partner)}</span><div className="ref-partner-info"><div className="ref-partner-title"><h4>{partner.firstName} {partner.lastName}</h4><span className={`ref-active-pill ${partner.isActive === false ? 'inactive' : ''}`}><i/>{partner.isActive === false ? 'Inactive' : 'Active'}</span></div><p>{partner.email}</p><div className="ref-partner-meta"><span>Referral code <b>{partner.referralCode || '—'}</b></span><span><Users size={13}/>{partner.referrals?.length || 0} clients</span><span>Joined {partner.createdAt ? new Date(partner.createdAt).toLocaleDateString() : '—'}</span></div></div>
    </article>)}</div> : <div className="ref-admin-empty"><Users size={22}/><b>No referral partners yet</b><span>Referrer accounts will appear here when they are created.</span></div>}</>}
    {page === 'Contracts' && <><div className="ref-admin-section-head ref-contract-heading"><div><span className="about-kicker">ATTRIBUTED BUSINESS</span><h3>Referral contracts</h3></div><span className="ref-admin-count">{contracts.length} {contracts.length === 1 ? 'contract' : 'contracts'}</span></div>
    {contracts.length ? <div className="ref-contract-list">{contracts.map((contract) => {
      const state = contract.fullyPaidAt ? 'Fully paid' : contract.clientSignedAt ? 'Awaiting payment' : 'Awaiting signature';
      return <article className="ref-contract-card" key={contract.id}><span className={`ref-contract-icon ${contract.fullyPaidAt ? 'complete' : ''}`}><CircleDollarSign size={19}/></span><div className="ref-contract-main"><div className="ref-contract-title"><div><h4>{contract.title || `${contract.client?.firstName || 'Client'} contract`}</h4><p>{contract.client?.firstName} {contract.client?.lastName} <span>·</span> referred by {contract.referrer?.firstName} {contract.referrer?.lastName}</p></div><span className={`ref-contract-state ${contract.fullyPaidAt ? 'complete' : ''}`}>{state}</span></div><div className="ref-contract-meta"><span>Contract value <b>{contract.currency || 'USD'} {Number(contract.amount || 0).toLocaleString()}</b></span><span>Commission <b>{contract.commissionAmount == null ? 'Pending' : `${contract.currency || 'USD'} ${Number(contract.commissionAmount).toLocaleString()}`}</b></span><span>{contract.fullyPaidAt ? `Paid ${new Date(contract.fullyPaidAt).toLocaleDateString()}` : contract.clientSignedAt ? `Signed ${new Date(contract.clientSignedAt).toLocaleDateString()}` : 'Not signed yet'}</span></div></div></article>;
    })}</div> : <div className="ref-admin-empty compact"><FileText size={20}/><b>No attributed contracts yet</b><span>Contracts connected to referral partners will be listed here.</span></div>}</>}
  </section>;
}

function AdminReferralsPages({ data, api, refresh, onError, working, setWorking }) {
  const [page, setPage] = useState('Overview');
  const pages = [
    { name: 'Overview', icon: Handshake },
    { name: 'Referrers', icon: Users, count: (data.referrals?.referrers || []).length },
    { name: 'Contracts', icon: FileText, count: (data.referrals?.contracts || []).length },
    { name: 'Agreements', icon: BadgeCheck },
    { name: 'Program settings', icon: CircleDollarSign },
    { name: 'Payouts', icon: Wallet, count: (data.referralPayouts?.items || []).filter((item) => item.status === 'REQUESTED').length },
  ];
  const settings = data.referralSettings || {};
  const terms = settings.agreementTerms || settings.terms || DEFAULT_REFERRAL_AGREEMENT;
  const saveSettings = async (event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    setWorking('referral-settings'); onError('');
    try { await api('/admin/referral-settings', { method: 'PUT', body: JSON.stringify({ commissionRate: Number(form.get('commissionRate')), agreementTerms: terms }) }); await refresh(); }
    catch (failure) { onError(failure.message); }
    finally { setWorking(''); }
  };
  const pageDescription = {
    Overview: 'A quick view of your partner program and direct access to each area.',
    Referrers: 'Review each partner account, referral code, and attributed client count.',
    Contracts: 'Follow referred customer contracts and payment milestones.',
    Agreements: 'Publish agreement versions and review their signatures and evidence receipts.',
    'Program settings': 'Set the commission rate used to calculate earned partner commission.',
    Payouts: 'Review referrer payout requests and send approved commissions through Paystack.',
  };
  return <div className="admin-referral-workspace">
    <nav className="ref-admin-subnav" aria-label="Referral administration pages">{pages.map(({ name, icon: Icon, count }) => <button key={name} className={page === name ? 'active' : ''} onClick={() => setPage(name)}><Icon size={15}/><span>{name}</span>{count != null && <small>{count}</small>}</button>)}</nav>
    <div className="ref-admin-page-heading"><div><span className="about-kicker">REFERRAL PROGRAM / {page.toUpperCase()}</span><h2>{page}</h2><p>{pageDescription[page]}</p></div>{page !== 'Overview' && <button className="dash-action secondary" onClick={() => setPage('Overview')}><ArrowRight className="ref-back-arrow" size={14}/> Overview</button>}</div>
    {page === 'Agreements' ? data.agreementHistory?._error ? <section className="dash-panel"><div className="dash-error">{data.agreementHistory._error}</div></section> : <AdminAgreementHistory value={data.agreementHistory} api={api} refresh={refresh} onError={onError} working={working} setWorking={setWorking}/> : null}
    {page === 'Overview' || page === 'Referrers' || page === 'Contracts' ? data.referrals?._error ? <section className="dash-panel"><div className="dash-error">{data.referrals._error}</div></section> : <AdminReferralWorkspace value={data.referrals} page={page} onNavigate={setPage}/> : null}
    {page === 'Payouts' && (data.referralPayouts?._error ? <section className="dash-panel"><div className="dash-error">{data.referralPayouts._error}</div></section> : <AdminReferralPayouts value={data.referralPayouts} api={api} refresh={refresh} onError={onError}/>)}
    {page === 'Program settings' && <section className="dash-panel referral-settings-page"><header className="ref-admin-heading"><div><span className="about-kicker">COMMISSION POLICY</span><h2>Partner commission rate</h2><p>Commission is earned after the referred customer signs and fully pays their contract.</p></div><span className="ref-admin-heading-icon"><CircleDollarSign size={21}/></span></header><form className="referral-settings-form" onSubmit={saveSettings}><label htmlFor="admin-referral-rate">Commission rate</label><div className="ref-rate-input"><input id="admin-referral-rate" name="commissionRate" type="number" min="0" max="100" step="0.1" defaultValue={settings.commissionRate ?? settings.rate ?? 10}/><span>%</span></div><p>This rate is applied to each qualifying contract when an administrator confirms full payment.</p><button className="dash-action" disabled={working === 'referral-settings'}>{working === 'referral-settings' ? 'Saving…' : 'Save commission rate'}</button></form><div className="ref-settings-note"><BadgeCheck size={16}/><span>Agreement wording is managed separately on the Agreements page. Published agreement versions remain preserved for the signing record.</span></div></section>}
  </div>;
}

function AdminAgreementHistory({ value, api, refresh, onError, working, setWorking }) {
  const versions = Array.isArray(value) ? value : [];
  const latestPublished = versions.find((item) => item.status === 'PUBLISHED');
  const draft = versions.find((item) => item.status === 'DRAFT');
  const [draftText, setDraftText] = useState('');
  useEffect(() => { setDraftText(draft?.fullText || ''); }, [draft?.id, draft?.fullText]);
  const createDraft = async () => {
    setWorking('agreement-draft'); onError('');
    try {
      await api('/admin/referral-agreements', { method: 'POST', body: JSON.stringify({ text: latestPublished?.fullText || DEFAULT_REFERRAL_AGREEMENT }) });
      await refresh();
    } catch (failure) { onError(failure.message); }
    finally { setWorking(''); }
  };
  const saveDraft = async (event) => {
    event.preventDefault(); if (!draft) return;
    setWorking(draft.id); onError('');
    try { await api(`/admin/referral-agreements/${draft.id}`, { method: 'PUT', body: JSON.stringify({ text: draftText }) }); await refresh(); }
    catch (failure) { onError(failure.message); }
    finally { setWorking(''); }
  };
  const publishDraft = async () => {
    if (!draft || !window.confirm(`Publish agreement version ${draft.version}? Referrers will need to sign this new version.`)) return;
    setWorking(draft.id); onError('');
    try { await api(`/admin/referral-agreements/${draft.id}`, { method: 'PUT', body: JSON.stringify({ text: draftText }) }); await api(`/admin/referral-agreements/${draft.id}/publish`, { method: 'POST' }); await refresh(); }
    catch (failure) { onError(failure.message); }
    finally { setWorking(''); }
  };
  const downloadReceipt = async (signature, version) => {
    try {
      const token = localStorage.getItem('monata-token');
      const response = await fetch(`${API}${signature.evidenceUrl.replace(/^\/api/, '')}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!response.ok) throw new Error('Could not download the agreement receipt. Please sign in again.');
      const url = URL.createObjectURL(await response.blob()); const anchor = document.createElement('a');
      anchor.href = url; anchor.download = `referral-agreement-v${version.version}-${signature.id}-receipt.txt`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) { onError(failure.message); }
  };
  return <section className="dash-panel referral-agreement-admin">
    <header className="ref-admin-heading"><div><span className="about-kicker">AGREEMENT CONTROL</span><h2>Versions and signatures</h2><p>Each published version is preserved with its signers and evidence receipts.</p></div><span className="ref-admin-heading-icon"><FileText size={20}/></span></header>
    <div className="ref-agreement-callout"><span><BadgeCheck size={17}/></span><p>Publishing new terms creates a new version. Referrers must accept the current version before they can participate in commission-bearing contracts.</p></div>
    {draft ? <form className="ref-agreement-editor" onSubmit={saveDraft}><div className="ref-draft-head"><div><span className="about-kicker">UNPUBLISHED DRAFT</span><h3>Version {draft.version}</h3></div><span className="ref-version-badge draft">Draft</span></div><label htmlFor={`ref-agreement-draft-${draft.id}`}>Agreement wording</label><textarea id={`ref-agreement-draft-${draft.id}`} required minLength="20" rows="12" value={draftText} onChange={(event) => setDraftText(event.target.value)}/><div className="ref-draft-actions"><span>Review the full wording before publishing. Published terms cannot be edited.</span><div><button type="submit" className="dash-action secondary" disabled={working === draft.id}>{working === draft.id ? 'Saving…' : 'Save draft'}</button><button type="button" className="dash-action" disabled={working === draft.id || draftText.trim().length < 20} onClick={publishDraft}>{working === draft.id ? 'Publishing…' : 'Publish version'}</button></div></div></form> : <div className="ref-new-version"><span><b>{latestPublished ? `Current version: ${latestPublished.version}` : 'No version published yet'}</b><small>{latestPublished?.publishedAt ? `Published ${new Date(latestPublished.publishedAt).toLocaleString()}` : 'Create and publish a version before referrers can sign.'}</small></span><button className="dash-action" disabled={working === 'agreement-draft'} onClick={createDraft}>{working === 'agreement-draft' ? 'Preparing…' : 'Create a new version'}</button></div>}
    <div className="ref-admin-section-head"><div><span className="about-kicker">RECORD OF AGREEMENT</span><h3>Version history</h3></div><span className="ref-admin-count">{versions.length} {versions.length === 1 ? 'version' : 'versions'}</span></div>
    {versions.length ? <div className="ref-version-list">{versions.map((version) => <article className="ref-version-card" key={version.id}><div className="ref-version-top"><span className="ref-version-number">v{version.version}</span><div className="ref-version-label"><h4>Partnership agreement · Version {version.version}</h4><p>{version.status === 'PUBLISHED' ? `Published ${version.publishedAt ? new Date(version.publishedAt).toLocaleString() : ''}${version.publishedBy ? ` by ${version.publishedBy.firstName} ${version.publishedBy.lastName}` : ''}` : `Created ${new Date(version.createdAt).toLocaleDateString()}`}</p></div><span className={`ref-version-badge ${version.status.toLowerCase()}`}>{version.status}</span></div><details className="ref-version-details"><summary><FileText size={14}/> View exact agreement text <span>SHA-256 {version.textSha256}</span></summary><pre>{version.fullText}</pre></details><div className="ref-signatures-heading"><b>Signatures</b><span>{version.signatures?.length || 0}</span></div>{version.signatures?.length ? version.signatures.map((signature) => <div className="ref-signature-row" key={signature.id}><span className="ref-signer-avatar">{`${signature.referrer?.firstName?.[0] || ''}${signature.referrer?.lastName?.[0] || ''}`.toUpperCase() || 'R'}</span><div className="ref-signer-info"><b>{signature.referrer?.firstName} {signature.referrer?.lastName}</b><small>{signature.referrer?.email} · Signed as {signature.typedLegalName}</small><small>{new Date(signature.signedAt).toLocaleString()} · Evidence SHA-256 {signature.evidenceSha256}</small></div><button className="dash-action secondary ref-download-button" onClick={() => downloadReceipt(signature, version)}><Download size={14}/> Receipt</button></div>) : <p className="ref-no-signatures">No referrers have signed this version yet.</p>}</article>)}</div> : <div className="ref-admin-empty"><FileText size={22}/><b>No agreement versions saved</b><span>Create a version to make partnership terms available for signature.</span></div>}
  </section>;
}

function AdminPaymentsPage({ invoices = [], payments = [], api, refresh, onError, onUpdateStatus, onApplicationFilter }) {
  invoices = Array.isArray(invoices) ? invoices : [];
  payments = Array.isArray(payments) ? payments : [];
  const [reminding, setReminding] = useState('');
  const [reminderHistory, setReminderHistory] = useState({});
  const [historyLoading, setHistoryLoading] = useState('');
  const [historyOpen, setHistoryOpen] = useState({});
  const [filter, setFilter] = useState('Outstanding');
  const [applicationFilter, setApplicationFilter] = useState('');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const normalized = invoices.map((invoice) => {
    const status = String(invoice.paymentStatus || invoice.status || 'DRAFT').toUpperCase();
    const dueDate = invoice.dueDate || invoice.dueAt;
    const outstanding = !['PAID', 'CANCELLED', 'DRAFT'].includes(status);
    const overdue = outstanding && (status === 'OVERDUE' || (dueDate && new Date(dueDate) < today));
    return { ...invoice, _status: status, _outstanding: outstanding, _overdue: overdue };
  });
  const outstanding = normalized.filter((invoice) => invoice._outstanding);
  const paid = normalized.filter((invoice) => invoice._status === 'PAID');
  const overdue = outstanding.filter((invoice) => invoice._overdue);
  const amount = (items, valueOf = (item) => item.amount ?? item.total ?? 0) => {
    const totals = items.reduce((result, item) => { const currency = item.currency || 'USD'; result[currency] = (result[currency] || 0) + Number(valueOf(item) || 0); return result; }, {});
    return Object.entries(totals).map(([currency, total]) => `${currency} ${total.toLocaleString()}`).join(' · ') || '—';
  };
  const sendReminder = async (invoice) => {
    setReminding(invoice.id); onError('');
    try { await api(`/admin/invoices/${invoice.id}/reminders`, { method: 'POST' }); await refresh(); }
    catch (failure) { onError(failure.message); }
    finally { setReminding(''); }
  };
  const loadReminderHistory = async (invoice) => {
    if (reminderHistory[invoice.id] || historyLoading === invoice.id) return;
    setHistoryLoading(invoice.id);
    try { const result = await api(`/admin/invoices/${invoice.id}/reminders`); setReminderHistory((current) => ({ ...current, [invoice.id]: result?.reminders || [] })); }
    catch (failure) { onError(failure.message); }
    finally { setHistoryLoading(''); }
  };
  const filtered = normalized.filter((invoice) => filter === 'All' || (filter === 'Paid' ? invoice._status === 'PAID' : filter === 'Overdue' ? invoice._overdue : invoice._outstanding));
  const applicationName = (record) => record.application?.name || (record.applicationId === 'gasipi' ? 'GASIP Teacher' : 'Monata Global');
  return <section className="dash-panel admin-payments-page">
    <div className="dash-panel-heading"><div><span className="about-kicker">ACCOUNTS RECEIVABLE</span><h2>Payments</h2><p>Track invoice balances, due dates, and client follow-ups.</p></div></div>
    <label className="admin-application-filter">Application<select aria-label="Filter by application" value={applicationFilter} onChange={async (event) => { const value = event.target.value; setApplicationFilter(value); await onApplicationFilter(value); }}><option value="">All applications</option><option value="monata">Monata Global</option><option value="gasipi">GASIP Teacher</option></select></label>
    <div className="dash-stat-grid admin-payment-stats">
      <article className="dash-stat"><span><CircleDollarSign size={15}/> Outstanding</span><b>{amount(outstanding, (invoice) => invoice.balanceDue ?? (Number(invoice.amount ?? invoice.total ?? 0) - Number(invoice.amountPaid || 0)))}</b><small>{outstanding.length} unpaid invoices</small></article>
      <article className="dash-stat"><span><Check size={15}/> Paid</span><b>{amount(paid, (invoice) => invoice.amountPaid ?? invoice.amount ?? invoice.total ?? 0)}</b><small>{paid.length} paid invoices</small></article>
      <article className="dash-stat"><span><CalendarDays size={15}/> Overdue</span><b>{amount(overdue, (invoice) => invoice.balanceDue ?? (Number(invoice.amount ?? invoice.total ?? 0) - Number(invoice.amountPaid || 0)))}</b><small>{overdue.length} need follow-up</small></article>
    </div>
    <div className="admin-project-filter-tabs" aria-label="Filter invoices">{['Outstanding', 'Overdue', 'Paid', 'All'].map((item) => <button type="button" key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div>
    <div className="admin-payment-list">{filtered.length ? filtered.map((invoice) => {
      const clientName = [invoice.client?.firstName, invoice.client?.lastName].filter(Boolean).join(' ') || invoice.client?.name || 'Client';
      const email = invoice.client?.email || invoice.clientEmail || invoice.email;
      const due = invoice.dueDate || invoice.dueAt;
      const paidRecord = payments.find((payment) => (payment.invoiceId === invoice.id || payment.invoice?.id === invoice.id) && ['SUCCESSFUL', 'COMPLETED', 'PAID'].includes(String(payment.status || '').toUpperCase()));
      const history = reminderHistory[invoice.id] || invoice.reminders || [];
      const balanceDue = invoice.balanceDue ?? (Number(invoice.amount ?? invoice.total ?? 0) - Number(invoice.amountPaid || 0));
      const lastReminder = history[0];
      return <article className="admin-payment-row" key={invoice.id}><span className={`admin-payment-mark ${invoice._status === 'PAID' ? 'paid' : invoice._overdue ? 'late' : ''}`}><CircleDollarSign size={18}/></span><div className="admin-payment-main"><div className="admin-payment-title"><div><h3>{invoice.number ? `${invoice.number} · ` : ''}{invoice.title || invoice.description || 'Invoice'}</h3><p>{clientName}{email ? ` · ${email}` : ''}</p></div><span className={`dash-status admin-payment-status ${invoice._overdue ? 'overdue' : ''}`}>{invoice._overdue ? 'Overdue' : pretty(invoice._status)}</span></div><div className="admin-payment-meta"><span>Application <b>{applicationName(invoice)}</b></span><span>Invoice <b>{invoice.currency || 'USD'} {Number(invoice.amount ?? invoice.total ?? 0).toLocaleString()}</b></span><span>Paid <b>{invoice.currency || 'USD'} {Number(invoice.amountPaid || 0).toLocaleString()}</b></span><span>Balance <b>{invoice.currency || 'USD'} {Number(balanceDue).toLocaleString()}</b></span><span>{due ? `Due ${new Date(due).toLocaleDateString()}` : 'No due date'}</span>{paidRecord && <span>Paid via {pretty(paidRecord.method || paidRecord.provider || 'payment')}</span>}</div><div className="admin-payment-actions">{invoice._outstanding && email && <button className="dash-action secondary" disabled={reminding === invoice.id} onClick={() => sendReminder(invoice)}><Send size={13}/>{reminding === invoice.id ? 'Sending…' : 'Send reminder'}</button>}{invoice._outstanding && <select aria-label={`Update ${invoice.title || invoice.number || 'invoice'} status`} value={invoice.status} onChange={(event) => onUpdateStatus(invoice, event.target.value)}><option>SENT</option><option>PAID</option><option>OVERDUE</option><option>CANCELLED</option></select>}</div><details className="admin-invoice-reminders" open={historyOpen[invoice.id] || undefined} onToggle={(event) => { const isOpen = event.currentTarget.open; setHistoryOpen((current) => ({ ...current, [invoice.id]: isOpen })); if (isOpen) loadReminderHistory(invoice); }}><summary>{lastReminder ? `Last reminder ${new Date(lastReminder.sentAt).toLocaleString()} · ${lastReminder.sender?.firstName || lastReminder.senderEmail || 'Admin'}` : 'Reminder history'}</summary>{historyLoading === invoice.id ? <p>Loading reminder history…</p> : history.length ? history.map((reminder) => <p key={reminder.id}>{new Date(reminder.sentAt).toLocaleString()} · Sent by {reminder.sender ? `${reminder.sender.firstName} ${reminder.sender.lastName}` : reminder.senderEmail || 'Admin'}</p>) : <p>No reminders sent yet.</p>}</details></div></article>;
    }) : <div className="dash-empty">No {filter.toLowerCase()} invoices.</div>}</div>
    {payments.length > 0 && <details className="admin-payment-history"><summary>Payment transactions ({payments.length})</summary>{payments.map((payment) => <p key={payment.id || payment.reference}>{payment.reference || payment.id} · {applicationName(payment)} · {pretty(payment.status || 'pending')} · {payment.currency || 'KES'} {payment.amount ?? '—'}</p>)}</details>}
  </section>;
}

export default function Dashboard({ user, api, logout, onRequest }) {
  const admin = user.role === 'ADMIN';
  const agent = user.role === 'AGENT';
  const adminMetricIcons = [Users, Handshake, Headphones, FolderKanban, MessageCircle, ClipboardList];
  const adminNavIcons = { Overview: LayoutDashboard, Requests: ClipboardList, Projects: FolderKanban, Tasks: ClipboardCheck, Support: LifeBuoy, Messages: MessageCircle, Calls: PhoneCall, Files: FileText, 'Clients & team': Users, Referrals: Handshake, Contracts: FileText, Payments: Wallet, 'Site analytics': BriefcaseBusiness, Trash: Trash2, Catalog: BriefcaseBusiness, 'Quotes & invoices': CircleDollarSign, 'Monata Agent report': Headphones, Reports: ClipboardList, Activity, Notifications: Bell, Settings };
  const tabs = admin
    ? ['Overview', 'Requests', 'Projects', 'Tasks', 'Support', 'Messages', 'Calls', 'Files', 'Clients & team', 'Referrals', 'Contracts', 'Payments', 'Site analytics', 'Trash', 'Catalog', 'Quotes & invoices', 'Monata Agent report', 'Reports', 'Activity', 'Notifications']
    : agent
      ? ['Overview', 'My work', 'Requests', 'Support', 'Files', 'Messages', 'Calls', 'Quotes', 'Availability', 'Notifications']
      : ['Overview', 'Projects', 'Tasks', 'Requests', 'Support', 'Files', 'Messages', 'Calls', 'Quotes', 'Invoices', 'Notifications'];
  const specs = admin
    ? { stats: '/admin/stats', services: '/services', files: '/files', messages: '/messages', calls: '/calls', agentReports: '/admin/agent-reports', requests: '/service-requests', projects: '/projects', tasks: '/tasks', tickets: '/tickets', users: '/users?pageSize=100', trash: '/users/trash', agents: '/assistants?pageSize=100', quotes: '/quotes', invoices: '/admin/invoices', payments: '/admin/payments', reports: '/admin/reports/performance', audit: '/admin/audit-logs?pageSize=100', notifications: '/notifications', referrals: '/admin/referrals', referralPayouts: '/admin/referral-payouts', agreementHistory: '/admin/referral-agreements', siteAnalytics: '/admin/site-analytics', referralSettings: '/admin/referral-settings' }
    : agent
      ? { projects: '/projects', tasks: '/tasks', requests: '/service-requests', tickets: '/tickets', files: '/files', quotes: '/quotes', messages: '/messages', calls: '/calls', notifications: '/notifications', agents: '/assistants', admins: '/messages/admins' }
      : { projects: '/projects', tasks: '/tasks', requests: '/service-requests', tickets: '/tickets', files: '/files', messages: '/messages', calls: '/calls', agents: '/assistants?pageSize=100', quotes: '/quotes', invoices: '/invoices', payments: '/payments', contracts: '/contracts', notifications: '/notifications' };
  const [tab, setTab] = useState('Overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [projectListFilter, setProjectListFilter] = useState('all');
  const searchInput = useRef(null);
  useEffect(() => {
    const handleShortcut = (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); searchInput.current?.focus(); } };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [working, setWorking] = useState('');
  const [positionDrafts, setPositionDrafts] = useState({});
  const [formKind, setFormKind] = useState('');
  const [createUserRole, setCreateUserRole] = useState('CLIENT');
  const [createUserDepartment, setCreateUserDepartment] = useState(DEPARTMENTS[0]);
  const [createUserDepartments, setCreateUserDepartments] = useState([DEPARTMENTS[0]]);
  const [incomingCall, setIncomingCall] = useState(null);
  const [acceptedCallRequest, setAcceptedCallRequest] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [localMedia, setLocalMedia] = useState(null);
  const [remoteMedia, setRemoteMedia] = useState(null);
  const [callBusy, setCallBusy] = useState(false);
  const [callConnected, setCallConnected] = useState(false);
  const [callError, setCallError] = useState('');
  const [microphoneMuted, setMicrophoneMuted] = useState(false);
  const [cameraDisabled, setCameraDisabled] = useState(false);
  const [selectedCallAgent, setSelectedCallAgent] = useState('');
  const socketRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const currentCallRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [ticketForm, setTicketForm] = useState({ title: '', category: 'General', description: '' });
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [thread, setThread] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [newPartnerId, setNewPartnerId] = useState('');
  const [selectedService, setSelectedService] = useState(null);
  const [servicePackages, setServicePackages] = useState([]);
  const [uploadTaskId, setUploadTaskId] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [availability, setAvailability] = useState('AVAILABLE');
  const [profileBio, setProfileBio] = useState('');
  const [agentReportFilter, setAgentReportFilter] = useState('OPEN');
  const [agentAnswers, setAgentAnswers] = useState({});
  const [agentAliases, setAgentAliases] = useState({});
  const [contractFormOpen, setContractFormOpen] = useState(false);
  const [agreementDraftText, setAgreementDraftText] = useState('');
  const [mpesaInvoiceId, setMpesaInvoiceId] = useState('');
  const [mpesaAmount, setMpesaAmount] = useState('');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [mpesaReference, setMpesaReference] = useState('');
  const [mpesaStatus, setMpesaStatus] = useState('');
  const [mpesaMessage, setMpesaMessage] = useState('');
  const [mpesaBusy, setMpesaBusy] = useState(false);

  const startMpesaPayment = async (event) => {
    event.preventDefault();
    if (!mpesaInvoiceId) { setMpesaMessage('Choose an invoice before continuing.'); return; }
    if (!mpesaPhone.trim()) { setMpesaMessage('Enter the phone number to receive the M-PESA prompt.'); return; }
    const chosenInvoice = list('invoices').find((invoice) => invoice.id === mpesaInvoiceId);
    const due = Number(chosenInvoice?.balanceDue ?? (Number(chosenInvoice?.amount ?? chosenInvoice?.total ?? 0) - Number(chosenInvoice?.amountPaid || 0)));
    if (!Number.isFinite(Number(mpesaAmount)) || Number(mpesaAmount) <= 0 || Number(mpesaAmount) > due) { setMpesaMessage('Enter an amount greater than zero and no more than the remaining balance.'); return; }
    setMpesaBusy(true); setMpesaMessage(''); setMpesaReference(''); setMpesaStatus('');
    try {
      const result = await api('/payments/mpesa', { method: 'POST', body: JSON.stringify({ invoiceId: mpesaInvoiceId, phone: mpesaPhone.trim(), amount: Number(mpesaAmount) }) });
      setMpesaReference(result?.reference || '');
      setMpesaStatus(result?.status || 'pending');
      setMpesaMessage('Payment request sent. Please check your phone and complete payment.');
    } catch (failure) { setMpesaMessage(failure.message || 'Could not start the payment. Please try again.'); }
    finally { setMpesaBusy(false); }
  };

  useEffect(() => {
    if (!mpesaReference || mpesaStatus !== 'pending' || tab !== 'Invoices') return undefined;
    let active = true;
    const checkStatus = async () => {
      try {
        const result = await api(`/payments/verify/${encodeURIComponent(mpesaReference)}`);
        if (!active) return;
        const status = String(result?.status || 'pending').toLowerCase();
        setMpesaStatus(status);
        if (status === 'pending') setMpesaMessage('Check your phone and complete the payment.');
        if (status === 'successful') {
          const refreshed = await refresh();
          const invoice = refreshed?.invoices?.find((item) => item.id === mpesaInvoiceId);
          const payment = refreshed?.payments?.find((item) => item.reference === mpesaReference);
          setMpesaMessage(`Payment confirmed. Invoice status: ${pretty(invoice?.status || 'updated')}; payment status: ${pretty(payment?.status || status)}.`);
        }
        if (status === 'failed') setMpesaMessage('Payment failed. You can try again.');
        if (status === 'abandoned') setMpesaMessage('The payment request was cancelled or not completed. You can try again.');
        if (status === 'expired') setMpesaMessage('The 180-second payment window ended. You can try again.');
      } catch (failure) { if (active) setMpesaMessage(failure.message || 'Could not check payment status. Retrying shortly.'); }
    };
    const timer = window.setInterval(checkStatus, 10000);
    return () => { active = false; window.clearInterval(timer); };
  }, [mpesaReference, mpesaStatus, tab]);

  const refresh = async () => {
    setLoading(true);
    setError('');
    const entries = await Promise.all(Object.entries(specs).map(async ([key, path]) => {
      try { return [key, await api(path)]; }
      catch (failure) { return [key, { _error: failure.message }]; }
    }));
    const refreshed = Object.fromEntries(entries);
    setData(refreshed);
    setLoading(false);
    return refreshed;
  };

  const loadApplicationFilter = async (applicationId) => {
    const query = applicationId ? `?applicationId=${encodeURIComponent(applicationId)}` : '';
    const [invoices, payments] = await Promise.all([
      api(`/admin/invoices${query}`).catch((failure) => ({ _error: failure.message })),
      api(`/admin/payments${query}`).catch((failure) => ({ _error: failure.message })),
    ]);
    setData((current) => ({ ...current, invoices, payments }));
  };

  const closeCall = () => {
    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;
    localMediaRef.current?.getTracks().forEach((track) => track.stop());
    localMediaRef.current = null;
    currentCallRef.current = null;
    setLocalMedia(null);
    setRemoteMedia(null);
    setIncomingCall(null);
    setActiveCall(null);
    setMicrophoneMuted(false);
    setCameraDisabled(false);
  };

  const makePeerConnection = () => {
    const peer = new RTCPeerConnection({ iceServers: CALL_ICE_SERVERS });
    peer.ontrack = (event) => setRemoteMedia(event.streams[0]);
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === 'connected') setActiveCall((call) => call ? { ...call, status: 'CONNECTED' } : call);
      if (peer.connectionState === 'failed') setCallError('The call connection failed. Check your network and try again.');
    };
    peerConnectionRef.current = peer;
    return peer;
  };

  const startCall = async () => {
    if (!['CLIENT', 'AGENT'].includes(user.role) || (user.role === 'AGENT' && !acceptedCallRequest)) return;
    setCallBusy(true);
    setCallError('');
    let callRecord;
    try {
      if (!socketRef.current?.connected) throw new Error('Call service is connecting. Please try again in a moment.');
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Calls need a secure browser connection and microphone access.');
      const stream = await acquireCallMedia();
      localMediaRef.current = stream;
      setLocalMedia(stream);
      const peer = makePeerConnection();
      stream.getTracks().forEach((track) => peer.addTrack(track, stream));
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await waitForIceGathering(peer);
      if (user.role === 'CLIENT') callRecord = await api('/calls', { method: 'POST', body: JSON.stringify({ agentId: selectedCallAgent || undefined }) });
      else callRecord = acceptedCallRequest;
      currentCallRef.current = { id: callRecord.id, peerId: callRecord.agentId, role: 'caller' };
      setActiveCall({ id: callRecord.id, peerId: callRecord.agentId, status: 'RINGING' });
      setAcceptedCallRequest(null);
      socketRef.current.emit('call:initiate', { callId: callRecord.id, receiverId: callRecord.agentId, offer: { type: peer.localDescription.type, sdp: peer.localDescription.sdp } });
      await refresh();
    } catch (failure) {
      if (callRecord?.id) api(`/calls/${callRecord.id}/end`, { method: 'PUT' }).catch(() => undefined);
      closeCall();
      setCallError(failure.message || 'Could not start the call.');
    } finally { setCallBusy(false); }
  };

  const answerCall = async () => {
    if (!incomingCall?.offer || !['AGENT', 'ADMIN'].includes(user.role)) return;
    setCallBusy(true);
    setCallError('');
    try {
      if (!socketRef.current?.connected) throw new Error('Call service is disconnected. Refresh and try again.');
      const stream = await acquireCallMedia();
      localMediaRef.current = stream;
      setLocalMedia(stream);
      const peer = makePeerConnection();
      stream.getTracks().forEach((track) => peer.addTrack(track, stream));
      await peer.setRemoteDescription(new RTCSessionDescription(incomingCall.offer));
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      await waitForIceGathering(peer);
      await api(`/calls/${incomingCall.callId}/answer`, { method: 'POST' });
      currentCallRef.current = { id: incomingCall.callId, peerId: incomingCall.callerId, role: user.role.toLowerCase() };
      setActiveCall({ id: incomingCall.callId, peerId: incomingCall.callerId, status: 'CONNECTED' });
      socketRef.current.emit('call:answer', { callId: incomingCall.callId, callerId: incomingCall.callerId, answer: { type: peer.localDescription.type, sdp: peer.localDescription.sdp } });
      setIncomingCall(null);
      await refresh();
    } catch (failure) {
      closeCall();
      setCallError(failure.message || 'Could not answer the call.');
    } finally { setCallBusy(false); }
  };

  const declineCall = async () => {
    if (!incomingCall?.callId) return;
    setCallBusy(true);
    try { await api(`/calls/${incomingCall.callId}/decline`, { method: 'POST' }); await refresh(); }
    catch (failure) { setCallError(failure.message); }
    finally { setIncomingCall(null); setCallBusy(false); }
  };

  const endCall = async () => {
    const call = currentCallRef.current;
    if (!call) return closeCall();
    if (socketRef.current?.connected) socketRef.current.emit('call:end', { callId: call.id, peerId: call.peerId });
    else await api(`/calls/${call.id}/end`, { method: 'PUT' }).catch((failure) => setCallError(failure.message));
    closeCall();
    await refresh();
  };

  const toggleMicrophone = () => {
    const next = !microphoneMuted;
    localMediaRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMicrophoneMuted(next);
  };
  const toggleCamera = () => {
    const next = !cameraDisabled;
    localMediaRef.current?.getVideoTracks().forEach((track) => { track.enabled = !next; });
    setCameraDisabled(next);
  };

  useEffect(() => {
    if (!['CLIENT', 'AGENT', 'ADMIN'].includes(user.role)) return undefined;
    const token = localStorage.getItem('monata-token');
    if (!token) return undefined;
    const socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    socket.on('connect', () => setCallConnected(true));
    socket.on('disconnect', () => setCallConnected(false));
    socket.on('connect_error', () => { setCallConnected(false); setCallError('Could not connect to the live call service.'); });
    socket.on('call:incoming', (payload) => setIncomingCall((current) => ({ ...(current || {}), ...payload, offer: payload.offer || current?.offer })));
    socket.on('call:request:new', () => { void refresh(); });
    socket.on('call:request:accepted', (payload) => { setAcceptedCallRequest({ id: payload.callId, agentId: payload.adminId, status: 'RINGING' }); setCallError('An administrator accepted your request. Start the call when you are ready.'); void refresh(); });
    socket.on('call:request:declined', () => { setAcceptedCallRequest(null); setCallError('The administrator declined your call request.'); void refresh(); });
    socket.on('call:answered', async (payload) => {
      try {
        await peerConnectionRef.current?.setRemoteDescription(new RTCSessionDescription(payload.answer));
        setActiveCall((current) => current ? { ...current, status: 'CONNECTED' } : current);
        await refresh();
      } catch (failure) { setCallError(failure.message || 'Could not connect the call.'); }
    });
    socket.on('call:rejected', () => { setCallError('The receiver declined the call.'); closeCall(); setAcceptedCallRequest(null); void refresh(); });
    socket.on('call:missed', () => { setCallError('The call was not answered.'); closeCall(); void refresh(); });
    socket.on('call:unavailable', () => { setCallError('The selected agent is offline. Please try another agent.'); const call = currentCallRef.current; if (call?.id) api(`/calls/${call.id}/end`, { method: 'PUT' }).catch(() => undefined); closeCall(); void refresh(); });
    socket.on('call:ended', () => { closeCall(); void refresh(); });
    socket.on('call:error', (payload) => setCallError(payload.error || 'The call could not be completed.'));
    return () => {
      const currentCall = currentCallRef.current;
      if (currentCall?.id) api(`/calls/${currentCall.id}/end`, { method: 'PUT' }).catch(() => undefined);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      closeCall();
      setCallConnected(false);
    };
  }, [user.id, user.role]);

  useEffect(() => { if (localVideoRef.current && localMedia) localVideoRef.current.srcObject = localMedia; }, [localMedia, tab]);
  useEffect(() => { if (remoteVideoRef.current && remoteMedia) remoteVideoRef.current.srcObject = remoteMedia; }, [remoteMedia, tab]);

  useEffect(() => { refresh(); }, [user.id]);

  useEffect(() => {
    if (tab !== 'Messages') return undefined;
    let active = true;
    const syncMessages = async () => {
      try {
        const result = await api('/messages');
        if (active) setData((current) => ({ ...current, messages: result }));
        if (active && conversation) {
          const updated = await api(`/messages/${conversation.id}`);
          if (active) setThread(updated || []);
        }
      } catch { /* Keep the current conversation visible during brief network interruptions. */ }
    };
    const timer = window.setInterval(syncMessages, 2500);
    return () => { active = false; window.clearInterval(timer); };
  }, [tab, conversation?.id, user.id]);

  const list = (key) => {
    const value = data[key];
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.data)) return value.data;
    if (Array.isArray(value?.data?.data)) return value.data.data;
    if (key === 'notifications' && Array.isArray(value?.notifications)) return value.notifications;
    return [];
  };
  const users = list('users');
  const clients = users.filter((item) => item.role === 'CLIENT' && item.isActive !== false);
  const agentProfiles = list('agents');
  const agents = agentProfiles.map((profile) => profile.user || profile).filter((item) => item.id && item.role === 'AGENT');
  const ownProfile = agentProfiles.find((profile) => profile.userId === user.id) || {};
  const knownClients = [...new Map([...clients, ...list('requests').map((item) => item.client), ...list('projects').map((item) => item.client), ...list('tasks').map((item) => item.client)].filter((item) => item?.id).map((item) => [item.id, item])).values()];
  const messagePartners = admin ? users.filter((item) => item.id !== user.id && item.isActive !== false) : agent ? [...new Map([...knownClients, ...list('admins')].filter((item) => item?.id).map((item) => [item.id, item])).values()] : agents;
  const stats = data.stats || {};
  const notifications = data.notifications || {};

  useEffect(() => {
    if (ownProfile.availability) setAvailability(ownProfile.availability);
    if (ownProfile.bio) setProfileBio(ownProfile.bio);
  }, [ownProfile.id, ownProfile.availability, ownProfile.bio]);

  const mutate = async (id, path, body, method) => {
    setWorking(String(id));
    setError('');
    try {
      const verb = method || (path.endsWith('/respond') || path.endsWith('/assign') || path.endsWith('/send') || path.endsWith('/review') ? 'POST' : 'PUT');
      await api(path, { method: verb, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      await refresh();
      return true;
    } catch (failure) { setError(failure.message); return false; }
    finally { setWorking(''); }
  };

  const createTicket = async (event) => {
    event.preventDefault();
    setWorking('new-ticket');
    setError('');
    try {
      await api('/tickets', { method: 'POST', body: JSON.stringify({ ...ticketForm, priority: 'MEDIUM' }) });
      setTicketForm({ title: '', category: 'General', description: '' });
      setShowTicketForm(false);
      await refresh();
    } catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };

  const submitCreate = async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget).entries());
    setWorking('create');
    setError('');
    try {
      let path;
      let body;
      if (formKind === 'user') {
        path = '/users';
        const departments = event.currentTarget.querySelectorAll('[name="departments"]:checked');
        const allocations = [...new Set([fields.department, ...Array.from(departments, (input) => input.value)].filter(Boolean))];
        body = { ...fields, role: fields.role, ...(fields.role === 'AGENT' || fields.role === 'REFERRER' ? { departments: allocations } : {}), phone: fields.phone || undefined };
      } else if (formKind === 'project') {
        path = '/projects';
        body = { ...fields, coordinatorId: agent ? user.id : (fields.coordinatorId || undefined), budget: fields.budget ? Number(fields.budget) : undefined, deadline: fields.deadline ? isoDate(fields.deadline) : undefined, tags: [] };
      } else if (formKind === 'task') {
        path = '/tasks';
        body = { ...fields, clientId: fields.clientId || undefined, projectId: fields.projectId || undefined, assigneeId: agent ? user.id : (fields.assigneeId || undefined), priority: fields.priority || 'MEDIUM', deadline: fields.deadline ? isoDate(fields.deadline) : undefined };
      } else if (formKind === 'quote') {
        const request = list('requests').find((item) => item.id === fields.serviceRequestId);
        if (!request) throw new Error('Choose a service request for this quote.');
        path = '/quotes';
        body = { clientId: request.clientId, serviceRequestId: request.id, title: fields.title, scope: fields.scope, deliverables: fields.deliverables.split('\n').map((item) => item.trim()).filter(Boolean), exclusions: [], amount: Number(fields.amount), currency: fields.currency || 'USD', validUntil: isoDate(fields.validUntil), terms: fields.terms || undefined };
      } else {
        path = '/invoices';
        body = { clientId: fields.clientId, description: fields.description, amount: Number(fields.amount), currency: fields.currency || 'USD', dueDate: fields.dueDate ? isoDate(fields.dueDate) : undefined, applicationId: fields.applicationId || 'monata' };
      }
      await api(path, { method: 'POST', body: JSON.stringify(body) });
      setFormKind('');
      await refresh();
    } catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setWorking('profile');
    setError('');
    try {
      await api('/assistants/profile/me', { method: 'PUT', body: JSON.stringify({ availability, bio: profileBio }) });
      await refresh();
    } catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };

  const saveAgentAnswer = async (event, report) => {
    event.preventDefault();
    setWorking(report.id);
    setError('');
    try {
      await api(`/admin/agent-reports/${report.id}`, { method: 'PUT', body: JSON.stringify({ answer: agentAnswers[report.id] ?? report.answer ?? '', aliases: agentAliases[report.id] ?? (report.aliases || []).join(', ') }) });
      await refresh();
    } catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };

  const openThread = async (partner) => {
    setConversation(partner);
    setThread([]);
    try { setThread(await api(`/messages/${partner.id}`) || []); }
    catch (failure) { setError(failure.message); }
  };
  const startConversation = async (event) => {
    event.preventDefault();
    const partner = [...agents, ...users, ...knownClients, ...list('admins')].find((item) => String(item.id) === String(newPartnerId));
    if (!partner) return;
    await openThread(partner);
    setNewPartnerId('');
  };
  const sendMessage = async (event) => {
    event.preventDefault();
    if (!conversation || !messageText.trim()) return;
    setWorking('message');
    try {
      await api('/messages', { method: 'POST', body: JSON.stringify({ receiverId: conversation.id, content: messageText.trim() }) });
      setMessageText('');
      setThread(await api(`/messages/${conversation.id}`) || []);
      await refresh();
    } catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };
  const sendAdminCallRequest = async () => {
    if (!conversation || user.role !== 'AGENT' || conversation.role !== 'ADMIN' || !messageText.trim()) return;
    setWorking('message');
    try {
      await api('/calls', { method: 'POST', body: JSON.stringify({ message: messageText.trim() }) });
      setMessageText('');
      await refresh();
    } catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };

  const handleAgentCallRequest = async (callId, action) => {
    setWorking(callId);
    setError('');
    try { await api(`/calls/${callId}/${action}`, { method: 'POST' }); await refresh(); }
    catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };

  const addService = async () => {
    const name = window.prompt('Service name');
    if (!name?.trim()) return;
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const department = window.prompt(`Department key (${DEPARTMENTS.join(', ')})`, DEPARTMENTS[0]);
    if (!DEPARTMENTS.includes(department)) { setError('Choose a valid department key.'); return; }
    const shortDescription = window.prompt('Short service description (at least 5 characters)');
    if (!shortDescription?.trim()) return;
    setWorking('catalog');
    try {
      await api('/services', { method: 'POST', body: JSON.stringify({ name: name.trim(), slug, department, shortDescription: shortDescription.trim(), description: shortDescription.trim(), benefits: [], iconName: 'sparkles', category: pretty(department), sortOrder: list('services').length + 1 }) });
      await refresh();
    } catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };

  const managePackages = async (service) => {
    if (selectedService?.id === service.id) { setSelectedService(null); return; }
    setSelectedService(service);
    try { setServicePackages(await api(`/services/${service.id}/packages`) || []); }
    catch (failure) { setError(failure.message); }
  };

  const addPackage = async (service) => {
    const name = window.prompt(`Package name for ${service.name}`);
    if (!name?.trim()) return;
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const summary = window.prompt('Package summary (at least 5 characters)');
    if (!summary?.trim()) return;
    setWorking('catalog');
    try {
      await api(`/services/${service.id}/packages`, { method: 'POST', body: JSON.stringify({ name: name.trim(), slug, summary: summary.trim(), pricingModel: 'CUSTOM' }) });
      setSelectedService(service);
      setServicePackages(await api(`/services/${service.id}/packages`) || []);
    } catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };

  const downloadFile = async (file) => {
    try {
      const response = await fetch(`${API}/files/${file.id}/download`, { headers: { Authorization: `Bearer ${localStorage.getItem('monata-token')}` } });
      if (!response.ok) throw new Error('Could not download this file. Check that you still have access.');
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = file.originalName || 'download';
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (failure) { setError(failure.message); }
  };

  const editPackageSummary = async (item) => {
    const summary = window.prompt('Package summary', item.summary);
    if (!summary?.trim() || summary === item.summary) return;
    await mutate(item.id, `/services/packages/${item.id}`, { summary: summary.trim() }, 'PUT');
    if (selectedService) setServicePackages(await api(`/services/${selectedService.id}/packages`).catch(() => []));
  };

  const upload = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!uploadFile) return;
    setWorking('upload');
    setError('');
    try {
      const body = new FormData();
      body.append('file', uploadFile);
      if (uploadTaskId) body.append('taskId', uploadTaskId);
      await api('/files', { method: 'POST', body });
      await refresh();
      setUploadFile(null);
      form.reset();
    } catch (failure) { setError(failure.message); }
    finally { setWorking(''); }
  };

  const addMilestone = async (project) => {
    const title = window.prompt(`Milestone title for ${project.title}`);
    if (!title?.trim()) return;
    try {
      await api(`/projects/${project.id}/milestones`, { method: 'POST', body: JSON.stringify({ title: title.trim(), description: '', sortOrder: project.milestones?.length || 0 }) });
      await refresh();
    } catch (failure) { setError(failure.message); }
  };

  const request = list('requests');
  const projects = list('projects');
  const tasks = list('tasks');
  const tickets = list('tickets');
  const quotes = list('quotes');
  const invoices = list('invoices');
  const messages = list('messages');
  const calls = list('calls');
  const cards = admin
    ? [['Active users', stats.totalUsers], ['Clients', stats.totalClients], ['Agents', stats.totalAgents], ['Projects', stats.totalProjects], ['Open tickets', stats.openTickets], ['Requests to review', stats.pendingRequests]]
    : agent
      ? [['My projects', projects.length], ['Assigned tasks', tasks.length], ['Open requests', request.filter((item) => !['COMPLETED', 'REJECTED'].includes(item.status)).length], ['Support tickets', tickets.length], ['Unread alerts', notifications.unreadCount || 0]]
      : [['Classroom access', 'Owner Access'], ['Verified payments', (Array.isArray(data.payments) ? data.payments : []).filter((payment) => ['SUCCESSFUL', 'COMPLETED', 'PAID'].includes(String(payment.status || '').toUpperCase())).length], ['Total paid (KES)', (Array.isArray(data.payments) ? data.payments : []).filter((payment) => ['SUCCESSFUL', 'COMPLETED', 'PAID'].includes(String(payment.status || '').toUpperCase())).reduce((sum, payment) => sum + Number(payment.amount || 0), 0).toLocaleString()], ['Open messages', messages.length]];
  const clientOpenProjects = projects.filter((item) => !['COMPLETED', 'CANCELLED'].includes(item.status));
  const clientOpenTasks = tasks.filter((item) => !['DONE', 'COMPLETED', 'CANCELLED'].includes(item.status));
  const clientUpcomingTasks = [...clientOpenTasks]
    .filter((item) => item.deadline && new Date(item.deadline) >= new Date())
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 4);
  const clientNeedsAttention = [
    ...quotes.filter((item) => item.status === 'SENT').map((item) => ({ ...item, title: item.title || 'Quote awaiting your review', _kind: 'quote' })),
    ...projects.flatMap((project) => (project.milestones || [])
      .filter((milestone) => milestone.status === 'CLIENT_REVIEW')
      .map((milestone) => ({ ...milestone, title: milestone.title || 'Milestone ready for review', projectTitle: project.title, _kind: 'milestone' }))),
    ...list('invoices').filter((item) => item.status === 'OVERDUE').map((item) => ({ ...item, _kind: 'invoice' })),
  ].slice(0, 3);
  const clientRecentUpdates = [
    ...list('notifications').map((item) => ({ ...item, _kind: 'notification' })),
    ...request.map((item) => ({ ...item, _kind: 'request' })),
  ].sort((a, b) => new Date(b.createdAt || b.updatedAt || 0) - new Date(a.createdAt || a.updatedAt || 0)).slice(0, 4);
  const goTo = (nextTab) => setTab(nextTab);
  const sectionMap = admin
    ? { Requests: ['requests'], Projects: ['projects'], Tasks: ['tasks'], Support: ['tickets'], Messages: ['messages'], Calls: ['calls'], 'Clients & team': ['users', 'agents'], Referrals: ['referrals', 'referralSettings', 'agreementHistory'], Contracts: ['contracts'], Payments: ['invoices', 'payments'], 'Site analytics': ['siteAnalytics'], Trash: ['trash'], Catalog: ['services'], 'Quotes & invoices': ['quotes', 'invoices'], 'Monata Agent report': ['agentReports'], Reports: ['reports'], Activity: ['audit'] }
    : agent
      ? { 'My work': ['tasks', 'projects'], Requests: ['requests'], Support: ['tickets'], Messages: ['messages'], Calls: ['calls'], Quotes: ['quotes'], Availability: ['profile'] }
      : { Projects: ['projects'], Tasks: ['tasks'], Requests: ['requests'], Support: ['tickets'], Messages: ['messages'], Calls: ['calls'], Quotes: ['quotes'], Invoices: ['invoices'], Contracts: ['contracts'] };
  const visibleKeys = tab === 'Payments' && admin ? [] : tab === 'Overview'
    ? (admin ? ['requests', 'projects', 'tasks', 'tickets', 'notifications'] : agent ? ['tasks', 'requests', 'projects', 'notifications'] : [])
    : tab === 'Messages' ? []
    : tab === 'Notifications' ? ['notifications'] : sectionMap[tab] || [];
  const titleFor = (key) => ({ requests: 'Service requests', tickets: 'Support tickets', audit: 'Recent activity', agents: 'Agents', users: 'Clients and team', trash: 'Trashed users', calls: 'Call history', agentReports: 'Monata Agent report', referrals: 'Referral activity', referralSettings: 'Referral program terms', siteAnalytics: 'Website activity' }[key] || pretty(key));
  const getItems = (key) => {
    if (key === 'messages' || key === 'calls') return list(key);
    if (key === 'notifications') return notifications.notifications || [];
    if (key === 'reports') return list('reports');
    if (key === 'audit') return list('audit');
    if (key === 'contracts' && admin) return data.referrals?.contracts || data.referrals?.data?.contracts || [];
    return list(key);
  };
  const action = (key, item) => {
    if (key === 'contracts' && user.role === 'CLIENT' && !item.signedAt) return <button className="dash-action" onClick={async () => { const signature = window.prompt('Type your full legal name to sign this contract.'); if (signature?.trim()) await mutate(item.id, `/contracts/${item.id}/sign`, { signature: signature.trim() }, 'POST'); }}>Review and sign contract</button>;
    if (key === 'contracts' && admin && !item.fullyPaidAt && item.commissionStatus !== 'EARNED') return <button className="dash-action" disabled={working === item.id} onClick={() => { if (window.confirm('Confirm that the full contract amount has been collected? This records the referral commission.')) mutate(item.id, `/admin/referral-contracts/${item.id}/paid`, {}, 'POST'); }}>Confirm full payment</button>;
    if (key === 'notifications' && !item.isRead) return <button className="dash-action" disabled={working === item.id} onClick={() => mutate(item.id, `/notifications/${item.id}/read`, {}, 'PUT')}>Mark read</button>;
    if (key === 'quotes' && user.role === 'CLIENT' && item.status === 'SENT') return <span className="dash-buttons"><button className="dash-action" disabled={working === item.id} onClick={() => mutate(item.id, `/quotes/${item.id}/respond`, { status: 'ACCEPTED' })}>Accept</button><button className="dash-action secondary" disabled={working === item.id} onClick={() => mutate(item.id, `/quotes/${item.id}/respond`, { status: 'DECLINED' })}>Decline</button></span>;
    if (key === 'quotes' && (admin || agent) && item.status === 'DRAFT') return <button className="dash-action" disabled={working === item.id} onClick={() => mutate(item.id, `/quotes/${item.id}/send`, {})}>Send quote</button>;
    if (key === 'tasks' && (agent || admin)) return <span>{item.status !== 'DONE' && <button className="dash-action" disabled={working === item.id} onClick={() => mutate(item.id, `/tasks/${item.id}`, { status: item.status === 'TODO' ? 'IN_PROGRESS' : 'DONE' }, 'PUT')}>{item.status === 'TODO' ? 'Start task' : 'Complete task'}</button>}{admin && <button className="dash-action secondary" disabled={working === item.id} onClick={() => mutate(item.id, `/tasks/${item.id}`, undefined, 'DELETE')}>Delete task</button>}</span>;
    if (key === 'requests' && admin) return <div className="dash-inline-actions">{item.status === 'PENDING' && <button className="dash-action" disabled={working === item.id} onClick={async () => { if (await mutate(item.id, `/service-requests/${item.id}`, { status: 'REVIEWING' }, 'PUT')) setSelectedRequest((current) => current?.id === item.id ? { ...current, status: 'REVIEWING' } : current); }}>Review</button>}{item.status === 'REVIEWING' && <><button className="dash-action" disabled={working === item.id} onClick={async () => { if (await mutate(item.id, `/service-requests/${item.id}`, { status: 'COMPLETED' }, 'PUT')) setSelectedRequest((current) => current?.id === item.id ? { ...current, status: 'COMPLETED' } : current); }}>Complete</button><button className="dash-action secondary" disabled={working === item.id} onClick={async () => { if (await mutate(item.id, `/service-requests/${item.id}`, { status: 'REJECTED' }, 'PUT')) setSelectedRequest((current) => current?.id === item.id ? { ...current, status: 'REJECTED' } : current); }}>Reject</button></>}{!['COMPLETED', 'REJECTED'].includes(item.status) && <select aria-label="Assign agent" defaultValue="" onChange={(event) => event.target.value && mutate(item.id, `/service-requests/${item.id}/assign`, { agentId: event.target.value })}><option value="">Assign agent</option>{agents.map((person) => <option key={person.id} value={person.id}>{person.firstName} {person.lastName}</option>)}</select>}</div>;
    if (key === 'tickets' && admin && !['RESOLVED', 'CLOSED'].includes(item.status)) return <select aria-label="Assign ticket" defaultValue={item.assigneeId || ''} onChange={(event) => event.target.value && mutate(item.id, `/tickets/${item.id}/assign`, { agentId: event.target.value })}><option value="">Assign agent</option>{agents.map((person) => <option key={person.id} value={person.id}>{person.firstName} {person.lastName}</option>)}</select>;
    if (key === 'tickets' && agent && !['RESOLVED', 'CLOSED'].includes(item.status)) return <button className="dash-action" disabled={working === item.id} onClick={() => mutate(item.id, `/tickets/${item.id}`, { status: item.status === 'OPEN' ? 'IN_PROGRESS' : 'RESOLVED' }, 'PUT')}>{item.status === 'OPEN' ? 'Start responding' : 'Resolve ticket'}</button>;
    if (key === 'invoices' && admin) return <select aria-label="Update invoice status" value={item.status} onChange={(event) => mutate(item.id, `/invoices/${item.id}`, { status: event.target.value }, 'PUT')}><option>DRAFT</option><option>SENT</option><option>PAID</option><option>OVERDUE</option><option>CANCELLED</option></select>;
    if (key === 'projects' && (admin || agent)) return <span className="dash-buttons">{admin && <select aria-label="Update project status" value={item.status} onChange={(event) => mutate(item.id, `/projects/${item.id}`, { status: event.target.value }, 'PUT')}><option>PLANNING</option><option>ACTIVE</option><option>ON_HOLD</option><option>COMPLETED</option><option>CANCELLED</option></select>}<button className="dash-action secondary" onClick={() => addMilestone(item)}>Add milestone</button>{admin && <button className="dash-action secondary" disabled={working === item.id} onClick={() => mutate(item.id, `/projects/${item.id}`, undefined, 'DELETE')}>Delete project</button>}</span>;
    if (key === 'users' && admin && item.id !== user.id && item.role !== 'ADMIN') {
      const draft = positionDrafts[item.id] || { role: item.role, department: item.department || DEPARTMENTS[0], departments: Array.isArray(item.departments) && item.departments.length ? [...new Set([item.department, ...item.departments].filter(Boolean))] : [item.department || DEPARTMENTS[0]] };
      const updateDraft = (next) => setPositionDrafts((items) => ({ ...items, [item.id]: next }));
      const isTeamRole = draft.role === 'AGENT' || draft.role === 'REFERRER';
      return <div className="dash-inline-actions dash-user-position"><select aria-label={`Role for ${item.email}`} value={draft.role} onChange={(event) => updateDraft({ ...draft, role: event.target.value })}><option value="CLIENT">Client</option><option value="AGENT">Agent</option><option value="REFERRER">Referrer</option></select><select aria-label={`Primary department for ${item.email}`} value={draft.department} onChange={(event) => updateDraft({ ...draft, department: event.target.value, departments: [...new Set([event.target.value, ...(draft.departments || [])])] })}>{DEPARTMENTS.map((value) => <option key={value} value={value}>{pretty(value)}</option>)}</select>{isTeamRole && <fieldset className="dash-department-allocations"><legend>Department allocations</legend><small>Primary department is always included.</small>{DEPARTMENTS.map((value) => <label key={value}><input type="checkbox" checked={(draft.departments || []).includes(value)} onChange={(event) => updateDraft({ ...draft, departments: event.target.checked ? [...new Set([...(draft.departments || []), value])] : (draft.departments || []).filter((department) => department !== value) })}/>{pretty(value)}</label>)}</fieldset>}<button className="dash-action" disabled={working === item.id} onClick={() => { const payload = { role: draft.role, department: draft.department, ...(isTeamRole ? { departments: [...new Set([draft.department, ...(draft.departments || [])])] } : {}) }; mutate(item.id, `/users/${item.id}/position`, payload, 'PATCH'); }}>Save position</button><button className="dash-action secondary" disabled={working === item.id} onClick={() => { if (window.confirm(`Move ${item.firstName} ${item.lastName} to Trash?`)) mutate(item.id, `/users/${item.id}`, undefined, 'DELETE'); }}>Move to Trash</button></div>;
    }
    if (key === 'trash' && admin) return <div className="dash-inline-actions"><button className="dash-action" disabled={working === item.id} onClick={() => mutate(item.id, `/users/${item.id}/restore`, {}, 'POST')}>Restore</button><button className="dash-action secondary" disabled={working === item.id} onClick={() => { if (window.confirm(`Permanently delete ${item.firstName} ${item.lastName}? This cannot be undone.`)) mutate(item.id, `/users/${item.id}/permanent`, undefined, 'DELETE'); }}>Delete permanently</button></div>;
    return null;
  };

  const renderRecord = (key, item, index) => {
    const callParticipants = key === 'calls' ? `${item.caller?.firstName || 'Client'} ${item.caller?.lastName || ''}${item.agent ? ` · ${item.agent.firstName} ${item.agent.lastName}` : ' · Agent pending'}` : '';
    const title = (key === 'calls' ? callParticipants : '') || item.title || item.service?.name || item.name || (item.firstName ? `${item.firstName} ${item.lastName || ''}`.trim() : '') || item.number || item.originalName || (key === 'reports' && item.agent ? `${item.agent.firstName} ${item.agent.lastName}` : '') || item.action || item.type || item.eventType || item.page || item.path || item.id || 'Record';
    const description = (key === 'calls' ? `Call ${pretty(item.status || 'RECORDED').toLowerCase()}${item.duration != null ? ` · ${Math.floor(item.duration / 60)}m ${item.duration % 60}s` : ''}` : '') || item.description || item.notes || item.content || item.scope || item.summary || item.email || item.service?.name || (item.client ? `${item.client.firstName} ${item.client.lastName}` : '') || (item.referrer ? `${item.referrer.firstName} ${item.referrer.lastName}` : '') || (item.region || item.country || item.source || item.channel ? [item.region,item.country,item.source,item.channel].filter(Boolean).join(' · ') : '') || (item.agent ? item.agent.email : '') || item.project?.title || (key === 'audit' ? `${item.entityType || 'Record'} ${item.entityId || ''} · ${item.actor ? `${item.actor.firstName} ${item.actor.lastName}` : ''}` : '') || item.department?.replaceAll('_', ' ') || '';
    const status = item.status || item.availability || item.role || item.priority;
    const compactAdminRecord = admin && !['Overview', 'Requests', 'Projects', 'Messages', 'Files', 'Referrals'].includes(tab);
    return <article className={`dash-record ${key === 'requests' ? 'dash-request-record' : ''} ${compactAdminRecord ? 'dash-summary-record' : ''}`} key={item.id || `${key}-${index}`}><span className="dash-record-mark">{String(index + 1).padStart(2, '0')}</span><div className="dash-record-main"><div className="dash-record-line"><h3>{title}</h3>{status && <span className={`dash-status status-${String(status).toLowerCase().replaceAll('_', '-')}`}>{pretty(status)}</span>}</div>{key === 'requests' ? <><p className="dash-request-preview">{description || 'No additional details provided.'}</p><button type="button" className="dash-request-open" onClick={() => setSelectedRequest(item)}>View Request <ArrowRight size={13}/></button></> : <p className={compactAdminRecord ? 'dash-project-summary-copy' : admin && key === 'projects' && tab === 'Projects' ? 'dash-project-summary-copy' : undefined}>{description || (item.agent ? `${item.agent.firstName} ${item.agent.lastName}` : 'No additional details provided.')}</p>}{admin && key === 'projects' && tab === 'Projects' && <button type="button" className="dash-project-view" onClick={() => setSelectedProject(item)}>View it <ArrowRight size={13}/></button>}{compactAdminRecord && <button type="button" className="dash-project-view" onClick={() => setSelectedDetail({ key, item })}>View it <ArrowRight size={13}/></button>}{!compactAdminRecord && key === 'contracts' && <><small className="dash-meta">Contract amount: {item.currency || 'USD'} {item.amount ?? '—'} · {item.signedAt ? `Signed ${new Date(item.signedAt).toLocaleString()}` : 'Awaiting your signature'}{item.fullyPaidAt ? ` · Fully paid ${new Date(item.fullyPaidAt).toLocaleDateString()}` : ''}</small>{item.terms && <div className="agreement-copy">{item.terms}</div>}</>}{item.createdAt || item.visitedAt || item.sharedAt ? <small className="dash-meta">{new Date(item.createdAt || item.visitedAt || item.sharedAt).toLocaleString()}</small> : null}{!compactAdminRecord && key === 'siteAnalytics' && admin && item.id && <button className="dash-action secondary dash-analytics-delete" disabled={working === item.id} onClick={() => { if (window.confirm('Delete this analytics record? This cannot be undone.')) mutate(item.id, `/admin/site-analytics/${item.id}`, undefined, 'DELETE'); }}><Trash2 size={13}/>{working === item.id ? 'Deleting…' : 'Delete record'}</button>}{!compactAdminRecord && key === 'reports' && item.taskStats ? <small className="dash-meta">{item.taskStats.completed} completed · {item.taskStats.inProgress} in progress · {item.taskStats.todo} to do</small> : null}{!compactAdminRecord && item.milestones?.length ? <div className="dash-milestones"><small className="dash-meta">{item.progress || 0}% complete · {item.milestones.length} milestones</small>{item.milestones.map((milestone) => <div className="dash-milestone" key={milestone.id}><span><b>{milestone.title}</b><small>{pretty(milestone.status)}{milestone.dueDate ? ` · Due ${new Date(milestone.dueDate).toLocaleDateString()}` : ''}</small>{milestone.description && <small>{milestone.description}</small>}</span>{user.role === 'CLIENT' && milestone.status === 'CLIENT_REVIEW' && <span><button className="dash-action" onClick={() => mutate(milestone.id, `/projects/milestones/${milestone.id}/review`, { status: 'APPROVED' })}>Approve</button><button className="dash-action secondary" onClick={() => { const reviewNotes = window.prompt('What changes are needed?'); if (reviewNotes !== null) mutate(milestone.id, `/projects/milestones/${milestone.id}/review`, { status: 'CHANGE_REQUESTED', reviewNotes }); }}>Request changes</button></span>}</div>)}</div> : null}{admin && (key === 'projects' && tab === 'Projects' || compactAdminRecord) ? null : action(key, item)}</div></article>;
  };

  const filesPanel = <section className="dash-panel"><div className="dash-panel-heading"><div><span className="about-kicker">FILES</span><h2>Shared files</h2></div><span className="dash-count">{list('files').length}</span></div><p>Upload, download, and manage files you own or can access through your tasks.</p><form className="dash-ticket-form" onSubmit={upload}><label>Task (optional)<select value={uploadTaskId} onChange={(event) => setUploadTaskId(event.target.value)}><option value="">Not attached to a task</option>{tasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}</select></label><label>Choose file<input type="file" required onChange={(event) => setUploadFile(event.target.files?.[0] || null)}/></label><button className="dash-action" disabled={working === 'upload' || !uploadFile}><Paperclip size={14}/> {working === 'upload' ? 'Uploading…' : 'Upload file'}</button></form>{list('files').length ? list('files').map((file) => <article className="dash-record" key={file.id}><Paperclip size={16}/><div className="dash-record-main"><div className="dash-record-line"><h3>{file.originalName}</h3><small className="dash-meta">{new Date(file.createdAt).toLocaleString()}</small></div><p>{Math.ceil(file.size / 1024)} KB{file.task?.title ? ` · ${file.task.title}` : ''} · Uploaded by {file.uploadedBy?.firstName || 'you'} {file.uploadedBy?.lastName || ''}</p><button className="dash-action" onClick={() => downloadFile(file)}>Download</button>{(admin || file.uploadedById === user.id) && <button className="dash-action secondary" onClick={() => mutate(file.id, `/files/${file.id}`, undefined, 'DELETE')}>Delete</button>}</div></article>) : <div className="dash-empty">No files have been shared yet.</div>}</section>;

  const toolbar = admin ? ({ 'Clients & team': ['user', 'Add account'], Projects: ['project', 'New project'], Tasks: ['task', 'New task'], 'Quotes & invoices': ['quote', 'Create quote'] }[tab]) : agent ? ({ 'My work': ['project', 'New project'], Quotes: ['quote', 'Create quote'] }[tab]) : null;
  const formTitle = { user: 'Create account', project: 'Create project', task: 'Create task', quote: 'Create quote', invoice: 'Create invoice' }[formKind];

  return <section className={`dashboard ${admin ? 'admin-dashboard' : ''}`} id="workspace"><div className="dashboard-shell"><aside className="dashboard-sidebar"><a href="#home" className="dash-brand"><img className="brand-logo-image dash-brand-logo" src="/monata-logo.jpg" alt=""/><span>{user.role === 'CLIENT' ? 'GASIPI EXPLAINER' : 'MONATA'}<small>{user.role === 'CLIENT' ? 'STUDENT PORTAL' : 'GLOBAL SERVICES'}</small></span></a><div className="dash-user admin-sidebar-profile"><span className="dash-user-avatar">{admin ? <img className="admin-sidebar-avatar-photo" src={user.avatarUrl || user.profileImage || user.photoUrl || '/monata-agent-placeholder.svg'} alt=""/> : `${user.firstName?.[0]}${user.lastName?.[0]}`}</span><span><b>{admin ? 'Platform Administrator' : `${user.firstName} ${user.lastName}`}</b><small>{admin ? 'Online' : `${pretty(user.role)} · ${pretty(user.department || '')}`}</small></span>{admin && <span className="admin-sidebar-profile-actions"><i/><ChevronDown size={15}/></span>}</div><nav className="dash-nav" aria-label="Workspace sections">{tabs.map((item) => { const Icon = adminNavIcons[item] || BriefcaseBusiness; const label = item === 'Overview' && admin ? 'Dashboard' : item === 'Support' && admin ? 'Tickets' : item; return <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}><span className="dash-nav-icon"><Icon size={17}/></span>{label}{admin && item === 'Requests' && request.length > 0 && <i className="dash-nav-badge">{request.length}</i>}{admin && item === 'Notifications' && notifications.unreadCount > 0 && <i className="dash-nav-badge notification">{notifications.unreadCount}</i>}</button>; })}</nav><button className="dash-signout" onClick={logout}><LogOut size={16}/> Sign out</button></aside><div className="dashboard-content">{admin && <div className="admin-topbar"><label className="admin-search"><Search size={18}/><input ref={searchInput} value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search anything..."/><kbd>Ctrl + K</kbd></label><div className="admin-topbar-actions"><button className="admin-notification-button" aria-label={`Open notifications, ${notifications.unreadCount || 0} unread`} onClick={() => setTab('Notifications')}><Bell size={21}/>{notifications.unreadCount > 0 && <i>{notifications.unreadCount}</i>}</button><div className="admin-topbar-user"><span className="admin-topbar-avatar">{user.avatarUrl || user.profileImage || user.photoUrl ? <img src={user.avatarUrl || user.profileImage || user.photoUrl} alt=""/> : `${user.firstName?.[0]}${user.lastName?.[0]}`}</span><span><b>{user.firstName?.toLowerCase().startsWith('dr') ? `${user.firstName} ${user.lastName}` : `Dr. ${user.firstName} ${user.lastName}`}</b></span><ChevronDown size={16}/></div></div></div>}{user.role === 'CLIENT' && <div className="client-topbar"><label className="student-search"><Search size={18}/><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search anything..."/><kbd>Ctrl + K</kbd></label><div className="student-top-actions"><button type="button" aria-label="Notifications" onClick={() => setTab('Notifications')}><Bell size={21}/></button><span className="student-top-avatar">{user.firstName?.[0]}{user.lastName?.[0]}</span><b>{user.firstName} {user.lastName}</b><ChevronDown size={16}/></div></div>}<div className="dash-topline"><span>{user.role === 'CLIENT' ? 'GASIPI / Student WORKSPACE' : `MONATA / ${pretty(user.role)} WORKSPACE`}{admin && <small className="dash-admin-date"><CalendarDays size={14}/>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</small>}</span><button className="dash-refresh" onClick={refresh}><RefreshCw size={12}/> Refresh</button></div><header className={`dash-welcome ${admin ? 'dash-admin-welcome' : ''}`}>{admin ? <><div className="dash-admin-greeting"><h1>Good to have you,<br/><em>Platform.</em></h1></div><p>A clear view of the work, people and decisions across Monata.</p></> : <div><span className="about-kicker">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span><h1>{tab === 'Overview' ? <>Good to have you,<br/><em>{user.firstName}.</em></> : tab}</h1><p>{agent ? 'Your assignments, client work and team conversations in one place.' : 'A calm place to follow your projects and stay close to your team.'}</p></div>}{user.role === 'CLIENT' && <button className="button button-dark" onClick={onRequest}>New service request <ArrowRight size={15}/></button>}</header>{error && <div className="dash-error">{error}</div>}{loading && <div className="dash-loading">Updating your workspace…</div>}
    {(agent || admin) && incomingCall && tab !== 'Calls' && <button type="button" className="dash-call-banner" onClick={() => setTab('Calls')}><PhoneCall size={17}/><span>Incoming call{incomingCall.callerName ? ` from ${incomingCall.callerName}` : ''}</span><b>Open call center</b></button>}
    {tab === 'Overview' && <div className="dash-stat-grid">{cards.map(([label, value], index) => { const Icon = admin ? adminMetricIcons[index] : null; return <article className={`dash-stat ${admin ? `admin-metric admin-metric-${index}` : ''}`} key={label}>{Icon && <span className="admin-metric-icon"><Icon size={21}/></span>}<span className="admin-metric-label">{label}</span><b>{value ?? '—'}</b></article>; })}</div>}
    {tab === 'Overview' && <div className="dash-communications-overview"><section className="dash-panel"><div className="dash-panel-heading"><div><span className="about-kicker">COMMUNICATIONS</span><h2>Recent messages</h2></div><button className="dash-text-action" onClick={() => setTab('Messages')}>All messages <ArrowRight size={13}/></button></div>{messages.length ? messages.slice(0, 4).map((item, index) => <button type="button" className="dash-communication-row" key={item.partner?.id || index} onClick={() => { setTab('Messages'); if (item.partner) openThread(item.partner); }}><span className="dash-record-mark"><MessageCircle size={15}/></span><span><b>{item.partner ? `${item.partner.firstName} ${item.partner.lastName}` : 'Conversation'}</b><small>{item.lastMessage?.content || 'Open conversation'}</small></span><ArrowRight size={14}/></button>) : <div className="dash-empty">{data.messages?._error || 'Your conversations will appear here.'}</div>}</section><section className="dash-panel"><div className="dash-panel-heading"><div><span className="about-kicker">CALL ACTIVITY</span><h2>Recent calls</h2></div><button className="dash-text-action" onClick={() => setTab('Calls')}>Call history <ArrowRight size={13}/></button></div>{calls.length ? calls.slice(0, 4).map((item, index) => renderRecord('calls', item, index)) : <div className="dash-empty">{data.calls?._error || 'No calls recorded yet.'}</div>}</section></div>}
    {tab === 'Overview' && user.role === 'CLIENT' && <div className="client-overview">
      <section className="client-next-step">
        <div><span className="about-kicker">YOUR WORKSPACE</span><h2>{clientNeedsAttention.length ? 'A few things need your attention' : 'You’re all caught up'}</h2><p>{clientNeedsAttention.length ? 'Review these items to keep your work moving.' : 'Your projects and requests are on track. You can check back here for new updates.'}</p></div>
        <button className="button button-dark" onClick={() => onRequest?.()}>Start a request <ArrowRight size={15}/></button>
      </section>
      <section className="student-profile-card"><div className="student-profile-heading"><span className="student-profile-icon"><BriefcaseBusiness size={20}/></span><div><small>AI classroom personalization</small><h2>Learning Field &amp; Academic Profile</h2></div><button type="button" className="student-outline-button" onClick={() => goTo('Profile')}>Edit Profile &amp; Major</button></div><div className="student-profile-empty"><span>Complete your academic profile so GASIPI tailors your AI lecturer, labs, and practice cases to your major.</span><button type="button" onClick={() => goTo('Profile')}>Set Learning Field</button></div></section><div className="client-overview-grid">
        <section className="dash-panel client-focus-panel"><div className="dash-panel-heading"><div><span className="about-kicker">NEXT STEPS</span><h2>Needs your attention</h2></div><span className="dash-count">{clientNeedsAttention.length}</span></div>
          {clientNeedsAttention.length ? clientNeedsAttention.map((item, index) => <article className="dash-record" key={`${item._kind}-${item.id || index}`}><span className="dash-record-mark">{item._kind === 'quote' ? '$' : item._kind === 'milestone' ? '✓' : '!'}</span><div className="dash-record-main"><div className="dash-record-line"><h3>{item.title}</h3><span className="dash-status status-pending">{item._kind === 'milestone' ? 'Review' : pretty(item.status || 'Action needed')}</span></div><p>{item._kind === 'milestone' ? `${item.projectTitle} is ready for your review.` : item._kind === 'quote' ? 'A quote is ready for you to accept or decline.' : item.description || 'This invoice is overdue.'}</p><button className="dash-action" onClick={() => goTo(item._kind === 'quote' ? 'Quotes' : item._kind === 'invoice' ? 'Invoices' : 'Projects')}>Review item <ArrowRight size={12}/></button></div></article>) : <div className="dash-empty">No pending approvals or overdue items.</div>}
        </section>
        <section className="dash-panel"><div className="dash-panel-heading"><div><span className="about-kicker">COMING UP</span><h2>Upcoming tasks</h2></div><button className="dash-text-action" onClick={() => goTo('Tasks')}>All tasks <ArrowRight size={13}/></button></div>
          {clientUpcomingTasks.length ? clientUpcomingTasks.map((item, index) => <article className="dash-record" key={item.id}><span className="dash-record-mark">{String(index + 1).padStart(2, '0')}</span><div className="dash-record-main"><div className="dash-record-line"><h3>{item.title}</h3><span className="dash-status">{pretty(item.status)}</span></div><p>{item.project?.title || item.description || 'Task in progress'}</p><small className="dash-meta">Due {new Date(item.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div></article>) : <div className="dash-empty">No upcoming task deadlines. Your team will add them as work is planned.</div>}
        </section>
        <section className="dash-panel"><div className="dash-panel-heading"><div><span className="about-kicker">PROJECTS</span><h2>Active work</h2></div><button className="dash-text-action" onClick={() => goTo('Projects')}>All projects <ArrowRight size={13}/></button></div>
          {clientOpenProjects.length ? clientOpenProjects.slice(0, 3).map((item, index) => renderRecord('projects', item, index)) : <div className="dash-empty">No active projects yet. Your accepted request will appear here.</div>}
        </section>
        <section className="dash-panel"><div className="dash-panel-heading"><div><span className="about-kicker">RECENT</span><h2>Latest updates</h2></div><button className="dash-text-action" onClick={() => goTo('Notifications')}>Notifications <ArrowRight size={13}/></button></div>
          {clientRecentUpdates.length ? clientRecentUpdates.map((item, index) => <article className="dash-record" key={`${item._kind}-${item.id || index}`}><span className="dash-record-mark">{item._kind === 'notification' ? '•' : '↗'}</span><div className="dash-record-main"><div className="dash-record-line"><h3>{item.title || item.message || item.service?.name || 'Service request'}</h3>{item.status && <span className="dash-status">{pretty(item.status)}</span>}</div><p>{item.message || item.description || item.notes || 'Your service request is being tracked here.'}</p>{(item.createdAt || item.updatedAt) && <small className="dash-meta">{new Date(item.createdAt || item.updatedAt).toLocaleDateString()}</small>}</div></article>) : <div className="dash-empty">Updates from your team will appear here.</div>}
        </section>
      </div>
      <section className="client-quick-links"><span className="about-kicker">QUICK LINKS</span><button onClick={() => goTo('Requests')}>Service requests <ArrowRight size={13}/></button><button onClick={() => goTo('Messages')}>Messages <ArrowRight size={13}/></button><button onClick={() => goTo('Invoices')}>Invoices <ArrowRight size={13}/></button><button onClick={() => goTo('Support')}>Get support <ArrowRight size={13}/></button></section>
    </div>}
    {tab === 'Calls' && <section className="dash-panel dash-call-center"><div className="dash-panel-heading"><div><span className="about-kicker">LIVE AUDIO AND VIDEO</span><h2>Call center</h2></div><span className={`dash-call-connection ${callConnected ? 'online' : ''}`}><i/>{['CLIENT', 'AGENT', 'ADMIN'].includes(user.role) ? (callConnected ? 'Connected' : 'Offline') : 'Unavailable'}</span></div>{callError && <div className="dash-error" role="alert">{callError}</div>}{user.role === 'CLIENT' && !activeCall && <div className="dash-call-start"><p>Connect with an available support agent. Your browser will ask for microphone and camera access.</p><label>Preferred agent (optional)<select value={selectedCallAgent} onChange={(event) => setSelectedCallAgent(event.target.value)}><option value="">Automatic assignment</option>{agentProfiles.filter((profile) => profile.availability === 'AVAILABLE').map((profile) => { const person = profile.user || profile; return <option key={person.id} value={person.id}>{person.firstName} {person.lastName}</option>; })}</select></label><button className="dash-action" disabled={callBusy || !callConnected} onClick={startCall}><PhoneCall size={15}/>{callBusy ? 'Connecting…' : 'Start a call'}</button></div>}{admin && calls.filter((call) => call.status === 'REQUESTED').map((call) => <article className="dash-incoming-call" key={call.id}><span className="dash-call-avatar"><PhoneCall size={21}/></span><div><b>Agent call request from {call.caller?.firstName} {call.caller?.lastName}</b><small>{call.requestMessage || 'The agent asked to speak with an administrator.'}</small></div><button className="dash-action" disabled={working === call.id} onClick={() => handleAgentCallRequest(call.id, 'accept-request')}>Accept</button><button className="dash-action secondary" disabled={working === call.id} onClick={() => handleAgentCallRequest(call.id, 'decline')}>Decline</button></article>)}{agent && acceptedCallRequest && !activeCall && <div className="dash-incoming-call"><span className="dash-call-avatar"><PhoneCall size={21}/></span><div><b>Your call request was accepted</b><small>Start the call to speak with the administrator.</small></div><button className="dash-action" disabled={callBusy || !callConnected} onClick={startCall}>Call administrator</button></div>}{['AGENT', 'ADMIN'].includes(user.role) && incomingCall && !activeCall && <div className="dash-incoming-call"><span className="dash-call-avatar"><PhoneCall size={21}/></span><div><b>Incoming call{incomingCall.callerName ? ` from ${incomingCall.callerName}` : ''}</b><small>{incomingCall.offer ? 'Audio and video are ready.' : 'Connecting to caller…'}</small></div><button className="dash-action" disabled={callBusy || !incomingCall.offer || !callConnected} onClick={answerCall}>Answer</button><button className="dash-action secondary" disabled={callBusy} onClick={declineCall}>Decline</button></div>}{activeCall && <div className="dash-active-call"><div className="dash-call-videos"><div><video ref={remoteVideoRef} autoPlay playsInline/><span>{activeCall.status === 'CONNECTED' ? 'Connected' : 'Calling…'}</span></div><div><video ref={localVideoRef} autoPlay playsInline muted/><span>You</span></div></div><div className="dash-call-controls"><button className="dash-action secondary" onClick={toggleMicrophone}>{microphoneMuted ? 'Unmute mic' : 'Mute mic'}</button><button className="dash-action secondary" onClick={toggleCamera}>{cameraDisabled ? 'Enable camera' : 'Disable camera'}</button><button className="dash-action dash-call-end" disabled={callBusy} onClick={endCall}>End call</button></div></div>}{admin && !incomingCall && !activeCall && <div className="dash-call-admin-note">Customer calls ring here when no available agent can take them. Stay connected to receive fallback calls.</div>}{!['CLIENT', 'AGENT', 'ADMIN'].includes(user.role) && <div className="dash-empty">Call history is available below. Live calling is available to clients and agents.</div>}</section>}
    {tab === 'Availability' && <section className="dash-panel"><h2>Your agent profile</h2><p>{ownProfile.bio || 'Keep your profile and availability up to date for work assignments.'}</p><form className="dash-ticket-form" onSubmit={saveProfile}><label>Availability<select value={availability} onChange={(event) => setAvailability(event.target.value)}><option value="AVAILABLE">Available</option><option value="BUSY">Busy</option><option value="OFFLINE">Offline</option></select></label><label>Profile summary<textarea maxLength="5000" value={profileBio} onChange={(event) => setProfileBio(event.target.value)} rows="3"/></label><button className="dash-action" disabled={working === 'profile'}>Save profile</button></form><p>{ownProfile.completedTasks || 0} completed tasks · Rating {ownProfile.rating ?? '—'} · {list('calls').length} calls recorded</p></section>}
    {tab === 'Files' && filesPanel}
    {tab === 'Messages' && <section className="dash-panel dash-messages"><div className="dash-panel-heading"><div><span className="about-kicker">LIVE CONVERSATIONS</span><h2>Messages</h2></div><span className="dash-live"><i/> Live</span></div>{data.messages?._error && <div className="dash-error">Could not load messages: {data.messages._error}</div>}<div className="dash-message-layout"><nav className="dash-conversations" aria-label="Conversations">{messagePartners.length > 0 && <form className="dash-start-conversation" onSubmit={startConversation}><select aria-label="Choose a team member" value={newPartnerId} onChange={(event) => setNewPartnerId(event.target.value)} required><option value="">Start a conversation…</option>{messagePartners.map((item) => <option key={item.id} value={item.id}>{item.firstName} {item.lastName}{item.department ? ` · ${pretty(item.department)}` : ''}</option>)}</select><button disabled={!newPartnerId} aria-label="Start conversation"><MessageCircle size={15}/></button></form>}{messages.length ? messages.map((item) => <button key={item.partner?.id} className={conversation?.id === item.partner?.id ? 'active' : ''} onClick={() => item.partner && openThread(item.partner)}><b>{item.partner?.firstName} {item.partner?.lastName}</b><small>{item.lastMessage?.content || 'Open conversation'}</small></button>) : <p className="dash-empty">No conversations yet. Choose a team member above to send your first message.</p>}</nav><div className="dash-thread">{conversation ? <><div className="dash-thread-head"><span><b>{conversation.firstName} {conversation.lastName}</b><small>Messages update automatically</small></span><button className="dash-action secondary" onClick={() => setConversation(null)}>Close</button></div><div className="dash-thread-list" aria-live="polite">{thread.map((message) => <article className={`dash-message ${message.senderId === user.id ? 'mine' : ''}`} key={message.id}><small>{message.sender?.firstName || (message.senderId === user.id ? 'You' : conversation.firstName)} · {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small><p>{message.content}</p></article>)}</div><form className="dash-message-compose" onSubmit={sendMessage}><input value={messageText} onChange={(event) => setMessageText(event.target.value)} placeholder="Write a message…" maxLength="10000" required/><button disabled={working === 'message'} aria-label="Send message"><Send size={15}/></button>{agent && conversation.role === 'ADMIN' && <button type="button" className="dash-action secondary" disabled={working === 'message' || !messageText.trim()} onClick={sendAdminCallRequest}>Request admin call</button>}</form></> : <div className="dash-empty dash-thread-placeholder"><MessageCircle size={24}/><b>Your conversations</b><span>Open a conversation to read and reply. New messages appear here automatically.</span></div>}</div></div></section>}
    {admin && tab === 'Referrals' ? <AdminReferralsPages data={data} api={api} refresh={refresh} onError={setError} working={working} setWorking={setWorking}/> : admin && tab === 'Payments' ? <div className="dash-panels">{data.invoices?._error ? <section className="dash-panel"><div className="dash-error">{data.invoices._error}</div></section> : <AdminPaymentsPage invoices={data.invoices?.items || data.invoices?.invoices || data.invoices || []} payments={data.payments?.items || data.payments?.payments || data.payments || []} api={api} refresh={refresh} onError={setError} onUpdateStatus={(invoice, status) => mutate(invoice.id, `/invoices/${invoice.id}`, { status }, 'PUT')} onApplicationFilter={loadApplicationFilter}/>}</div> : <div className={`dash-panels ${admin && tab === 'Overview' ? 'dash-admin-overview-panels' : ''}`}>{visibleKeys.map((key) => {
      const value = data[key];
      if (value?._error) return <section className="dash-panel" key={key}><h2>{titleFor(key)}</h2><div className="dash-empty">{value._error}</div></section>;
      const allRecords = getItems(key);
      const newestProjects = key === 'projects' ? [...allRecords].sort((a, b) => new Date(b.createdAt || b.updatedAt || 0) - new Date(a.createdAt || a.updatedAt || 0)) : allRecords;
      const records = admin && key === 'projects' && tab === 'Projects'
        ? projectListFilter === 'new' ? newestProjects.filter((project) => String(project.status || '').toUpperCase() === 'PLANNING')
          : projectListFilter === 'latest' ? newestProjects.slice(0, 1)
            : projectListFilter === 'previous' ? newestProjects.slice(1)
              : allRecords
        : allRecords;
      const detailCardPage = admin && !['Overview', 'Requests', 'Projects', 'Messages', 'Files', 'Referrals'].includes(tab);
      if (admin && key === 'projects' && tab === 'Overview') {
        const latestProjectCount = records.length ? 1 : 0;
        const previousProjectCount = Math.max(0, records.length - latestProjectCount);
        const newProjectCount = records.filter((project) => String(project.status || '').toUpperCase() === 'PLANNING').length;
        const openProjectList = (filter) => { setProjectListFilter(filter); setTab('Projects'); };
        return <section className="dash-panel dash-panel-projects admin-project-overview-summary" key={key}><div className="dash-panel-heading"><div><h2>Projects</h2></div><button className="admin-view-all" onClick={() => openProjectList('all')}>View All <ArrowRight size={13}/></button></div><div className="admin-project-summary-list"><button type="button" onClick={() => openProjectList('new')}><span>New projects</span><b>{newProjectCount}</b></button><button type="button" onClick={() => openProjectList('latest')}><span>Latest projects</span><b>{latestProjectCount}</b></button><button type="button" onClick={() => openProjectList('previous')}><span>Previous projects</span><b>{previousProjectCount}</b></button></div></section>;
      }
      if (key === 'referrals') {
        return <AdminReferralWorkspace value={value}/>;
        const referrers = value?.referrers || value?.data?.referrers || [];
        const referralContracts = value?.contracts || value?.data?.contracts || [];
        return <section className="dash-panel" key={key}><div className="dash-panel-heading"><div><span className="about-kicker">PARTNER PROGRAM</span><h2>Referrers and attributed contracts</h2></div><span className="dash-count">{referrers.length}</span></div>{referrers.length ? referrers.map((item) => <article className="dash-record" key={item.id}><span className="dash-record-mark">{item.referralCode || item.code || 'R'}</span><div className="dash-record-main"><div className="dash-record-line"><h3>{item.user?.firstName || item.firstName} {item.user?.lastName || item.lastName}</h3><span className="dash-status">{item.user?.email || item.email}</span></div><p>{item.referralsCount ?? item.referrals?.length ?? 0} referred clients · {item.commissionEarned ?? 0} commission earned</p></div></article>) : <div className="dash-empty">No referrers are registered yet.</div>}{referralContracts.length > 0 && <><h3>Attributed contracts</h3>{referralContracts.map((item) => <article className="dash-record" key={item.id}><span className="dash-record-mark">{item.currency || '$'}</span><div className="dash-record-main"><div className="dash-record-line"><h3>{item.title || item.client?.firstName || 'Contract'}</h3><span className="dash-status">{pretty(item.status || 'PENDING')}</span></div><p>Referrer: {item.referrer?.firstName || item.referrerName || '—'} · {item.client?.email || item.client?.firstName || 'Client'} · {item.amount ?? '—'} {item.currency || ''} · {item.fullyPaidAt ? `Fully paid ${new Date(item.fullyPaidAt).toLocaleDateString()}` : 'Awaiting full payment'}</p></div></article>)}</>}</section>;
      }
      if (key === 'agreementHistory') {
        return <AdminAgreementHistory value={value} api={api} refresh={refresh} onError={setError} working={working} setWorking={setWorking}/>;
        const versions = Array.isArray(value) ? value : [];
        const latestPublished = versions.find((item) => item.status === 'PUBLISHED');
        const draft = versions.find((item) => item.status === 'DRAFT');
        return <section className="dash-panel" key={key}><div className="dash-panel-heading"><div><span className="about-kicker">IMMUTABLE SIGNATURE HISTORY</span><h2>Agreement versions and signed receipts</h2></div><span className="dash-count">{versions.length}</span></div><p>Published versions and their signatures remain available for audit. Publishing a new version requires referrers to sign that version.</p>{!draft && <button className="dash-action" disabled={working === 'agreement-draft'} onClick={async () => { setWorking('agreement-draft'); setError(''); try { const text = latestPublished?.fullText || DEFAULT_REFERRAL_AGREEMENT; const created = await api('/admin/referral-agreements', { method: 'POST', body: JSON.stringify({ text }) }); setAgreementDraftText(created?.fullText || text); await refresh(); } catch (failure) { setError(failure.message); } finally { setWorking(''); } }}>{working === 'agreement-draft' ? 'Creating…' : 'Create next draft version'}</button>}{draft && <form className="dash-ticket-form" onSubmit={async (event) => { event.preventDefault(); setWorking(draft.id); setError(''); try { await api(`/admin/referral-agreements/${draft.id}`, { method: 'PUT', body: JSON.stringify({ text: agreementDraftText || draft.fullText }) }); await api(`/admin/referral-agreements/${draft.id}/publish`, { method: 'POST' }); setAgreementDraftText(''); await refresh(); } catch (failure) { setError(failure.message); } finally { setWorking(''); } }}><label>Draft version {draft.version} terms<textarea required minLength="20" rows="12" value={agreementDraftText || draft.fullText} onChange={(event) => setAgreementDraftText(event.target.value)}/></label><button className="dash-action" disabled={working === draft.id}>{working === draft.id ? 'Publishing…' : 'Save and publish version'}</button></form>}{versions.map((version) => <article className="dash-record" key={version.id}><span className="dash-record-mark">v{version.version}</span><div className="dash-record-main"><div className="dash-record-line"><h3>Version {version.version}</h3><span className="dash-status">{version.status}</span></div><p>SHA-256 {version.textSha256} · Published {version.publishedAt ? new Date(version.publishedAt).toLocaleString() : 'not published'}{version.publishedBy ? ` by ${version.publishedBy.firstName} ${version.publishedBy.lastName}` : ''}</p>{(version.signatures || []).length ? version.signatures.map((signature) => <div className="dash-milestone" key={signature.id}><span><b>{signature.referrer?.firstName} {signature.referrer?.lastName} — {signature.typedLegalName}</b><small>{signature.referrer?.email} · Signed {new Date(signature.signedAt).toLocaleString()} · Receipt SHA-256 {signature.evidenceSha256}</small></span><button className="dash-action secondary" onClick={async () => { try { const token = localStorage.getItem('monata-token'); const base = API.replace(/\/$/, ''); const response = await fetch(`${base}${signature.evidenceUrl.replace(/^\/api/, '')}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); if (!response.ok) throw new Error('Could not download the agreement receipt. Please sign in again.'); const url = URL.createObjectURL(await response.blob()); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `referral-agreement-v${version.version}-${signature.id}-receipt.txt`; anchor.click(); URL.revokeObjectURL(url); } catch (failure) { setError(failure.message); } }}>Download receipt</button></div>) : <p>No signatures recorded for this version.</p>}</div></article>)}</section>;
      }
      if (key === 'siteAnalytics') {
        const outerReport = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        const report = outerReport.report || outerReport.analytics || outerReport.data || outerReport;
        const asList = (...candidates) => candidates.find(Array.isArray) || [];
        const pageViews = asList(report.byPage, report.pageViews, report.pages, report.topPages, report.pageViewBreakdown);
        const shares = asList(report.linkShares, report.shares, report.shareEvents);
        const regions = asList(report.byCountry, report.regions, report.countries, report.locations);
        const recent = asList(report.recentEvents, report.recent, report.events, report.activity);
        const summary = report.summary && typeof report.summary === 'object' ? report.summary : report;
        const pageViewCount = pageViews.reduce((sum, item) => sum + Number(item.views ?? item.count ?? item.total ?? 0), 0);
        const shareCount = shares.reduce((sum, item) => sum + Number(item.count ?? item.total ?? 1), 0);
        const metrics = [['Page views', summary.totalPageViews ?? summary.pageViewCount ?? (typeof summary.pageViews === 'number' ? summary.pageViews : undefined) ?? summary.views ?? pageViewCount], ['Link shares', summary.totalShares ?? summary.shareCount ?? (typeof summary.linkShares === 'number' ? summary.linkShares : undefined) ?? (typeof summary.shares === 'number' ? summary.shares : undefined) ?? shareCount], ['Regions', summary.regionCount ?? regions.length]];
        const countOf = (item) => Number(item.views ?? item.count ?? item.visits ?? item.total ?? 0);
        const maxPageViews = Math.max(1, ...pageViews.map(countOf));
        const activity = recent.length ? recent : [...pageViews, ...shares];
        return <section className="dash-site-analytics" key={key}><div className="dash-site-summary-card"><div className="dash-panel-heading"><div><span className="about-kicker">VISITOR INSIGHTS</span><h2>Website activity</h2></div><button className="dash-action secondary" onClick={() => refresh()}><RefreshCw size={13}/> Refresh report</button></div><p>Visits are grouped by page and approximate region. Anonymous visitor identifiers are pseudonymous.</p><div className="dash-stat-grid">{metrics.map(([label,count])=><article className="dash-stat" key={label}><span>{label}</span><b>{Number(count || 0).toLocaleString()}</b></article>)}</div></div><div className="dash-site-content-card"><section className="dash-site-breakdown dash-site-scroll-card"><h3>Popular pages</h3>{pageViews.length ? pageViews.map((item,index)=><article className="dash-site-row" key={item.path || item.page || item.value || index}><div className="dash-site-row-label"><b>{item.path || item.page || item.url || item.value || 'Page'}</b><span>{countOf(item).toLocaleString()} views</span></div><div className="dash-site-bar"><i style={{width:`${Math.max(3, countOf(item) / maxPageViews * 100)}%`}}/></div></article>) : <div className="dash-empty">No page breakdown is available yet.</div>}</section><section className="dash-site-breakdown dash-site-scroll-card"><h3>Regions</h3>{regions.length ? regions.map((item,index)=><article className="dash-site-region" key={item.region || item.country || item.countryCode || item.value || index}><span>{item.region || item.country || item.countryCode || item.name || item.value || 'Unknown region'}</span><b>{countOf(item).toLocaleString()}</b></article>) : <div className="dash-empty">No regional data is available yet.</div>}</section><section className="dash-site-recent dash-site-scroll-card"><h3>Recent visits and shares</h3><div className="dash-site-recent-list">{activity.length ? activity.slice(0,20).map((item,index)=>renderRecord('siteAnalytics',item,index)) : <div className="dash-empty">No recent visit or share activity yet.</div>}</div></section></div></section>;
      }
      if (key === 'referralSettings') {
        const settings = value || {};
        return <section className="dash-panel" key={key}><div className="dash-panel-heading"><div><span className="about-kicker">PROGRAM CONTROLS</span><h2>Referral commission</h2></div></div><p>Commission applies to the collected contract value after the customer has signed and paid the full amount. Agreement wording and publication are managed in the version history panel.</p><form className="dash-ticket-form" onSubmit={async (event)=>{event.preventDefault();const formData=new FormData(event.currentTarget);await mutate('referral-settings','/admin/referral-settings',{commissionRate:Number(formData.get('commissionRate')),agreementTerms:settings.agreementTerms || settings.terms || DEFAULT_REFERRAL_AGREEMENT},'PUT');}}><label>Commission rate (%)<input name="commissionRate" type="number" min="0" max="100" step="0.1" defaultValue={settings.commissionRate ?? settings.rate ?? 10}/></label><button className="dash-action">Save commission rate</button></form></section>;
      }
      if (key === 'contracts' && admin) {
        const knownContractClients = list('users').filter((item) => item.role === 'CLIENT');
        return <section className="dash-panel" key={key}><div className="dash-panel-heading"><div><span className="about-kicker">AGREEMENTS</span><h2>Customer contracts</h2></div><button className="dash-action" onClick={() => setContractFormOpen((open) => !open)}>{contractFormOpen ? 'Cancel' : 'Draft contract'}</button></div>{contractFormOpen && <form className="dash-ticket-form" onSubmit={async (event) => { event.preventDefault(); const formData = new FormData(event.currentTarget); await mutate('new-contract','/admin/referral-contracts',{clientId:formData.get('clientId'),title:formData.get('title'),termsText:formData.get('termsText'),amount:Number(formData.get('amount')),currency:formData.get('currency')},'POST'); setContractFormOpen(false); }}><label>Customer<select name="clientId" required><option value="">Choose customer</option>{knownContractClients.map((item)=><option key={item.id} value={item.id}>{item.firstName} {item.lastName} · {item.email}</option>)}</select></label><label>Contract title<input name="title" required maxLength="200"/></label><label>Contract terms and deliverables<textarea name="termsText" required minLength="20" maxLength="20000" rows="5"/></label><label>Full contract amount<input name="amount" type="number" min="0.01" step="0.01" required/></label><label>Currency<input name="currency" defaultValue="USD" maxLength="3" required/></label><button className="dash-action" disabled={working === 'new-contract'}>{working === 'new-contract' ? 'Creating…' : 'Create and send for signature'}</button></form>}{records.length ? records.map((item,index)=><article className="dash-record" key={item.id}><span className="dash-record-mark">{String(index+1).padStart(2,'0')}</span><div className="dash-record-main"><div className="dash-record-line"><h3>{item.title || 'Customer contract'}</h3><span className="dash-status">{pretty(item.commissionStatus || (item.clientSignedAt ? 'SIGNED' : 'DRAFT'))}</span></div><p>{item.client ? `${item.client.firstName} ${item.client.lastName}` : 'Customer'} · {item.currency || 'USD'} {item.amount ?? '—'}{item.signature ? ` · Signed by ${item.signature}` : ''}{item.signedAt ? ` · ${new Date(item.signedAt).toLocaleString()}` : ' · Awaiting signature'}{item.fullyPaidAt ? ` · Fully paid ${new Date(item.fullyPaidAt).toLocaleDateString()}` : ''}</p>{item.termsText && <p>{item.termsText}</p>}{action('contracts',item)}</div></article>) : <div className="dash-empty">Customer contracts will appear here.</div>}</section>;
      }
      if (key === 'agentReports') {
        const visibleReports = agentReportFilter === 'ALL' ? records : records.filter((item) => item.status === agentReportFilter);
        return <section className="dash-panel dash-agent-reports" key={key}>
          <div className="dash-panel-heading"><div><span className="about-kicker">CHATBOT KNOWLEDGE</span><h2>Monata Agent report</h2></div><label className="dash-report-filter">Show<select value={agentReportFilter} onChange={(event) => setAgentReportFilter(event.target.value)}><option value="OPEN">Needs an answer</option><option value="ANSWERED">Answered</option><option value="DISMISSED">Dismissed</option><option value="ALL">All questions</option></select></label></div>
          <p>Questions the agent could not answer are saved here without a user account or chat identity. Add a reviewed answer and optional alternate phrasings; the agent can then reuse that answer in future conversations.</p>
          {visibleReports.length ? visibleReports.map((report) => <article className="dash-record dash-agent-report" key={report.id}><span className="dash-record-mark">?</span><div className="dash-record-main"><div className="dash-record-line"><h3>{report.question}</h3><span className={`dash-status status-${report.status.toLowerCase()}`}>{pretty(report.status)}</span></div><p>Asked {report.askedCount} {report.askedCount === 1 ? 'time' : 'times'} · First {new Date(report.firstAskedAt).toLocaleDateString()} · Last {new Date(report.lastAskedAt).toLocaleString()}{report.answeredBy ? ` · Answered by ${report.answeredBy.firstName} ${report.answeredBy.lastName}` : ''}</p>{report.status !== 'DISMISSED' && <form className="dash-ticket-form" onSubmit={(event) => saveAgentAnswer(event, report)}><label>Agent answer<textarea required minLength="2" maxLength="10000" rows="4" value={agentAnswers[report.id] ?? report.answer ?? ''} onChange={(event) => setAgentAnswers((items) => ({ ...items, [report.id]: event.target.value }))} placeholder="Write a clear, accurate answer the agent can reuse"/></label><label>Alternate question phrasings (comma separated)<input maxLength="2000" value={agentAliases[report.id] ?? (report.aliases || []).join(', ')} onChange={(event) => setAgentAliases((items) => ({ ...items, [report.id]: event.target.value }))} placeholder="Different ways someone may ask the same question"/></label><div className="dash-inline-actions"><button className="dash-action" disabled={working === report.id}>{working === report.id ? 'Saving…' : report.status === 'ANSWERED' ? 'Update answer' : 'Save answer and teach agent'}</button>{report.status === 'OPEN' && <button type="button" className="dash-action secondary" disabled={working === report.id} onClick={() => mutate(report.id, `/admin/agent-reports/${report.id}`, { status: 'DISMISSED' }, 'PUT')}>Dismiss</button>}</div></form>}{report.status === 'DISMISSED' && <p>This question was dismissed and will not be used as an answer.</p>}</div></article>) : <div className="dash-empty">No {agentReportFilter === 'ALL' ? '' : `${agentReportFilter.toLowerCase()} `}questions yet. When Monata Agent cannot answer, it will add the question here.</div>}
        </section>;
      }
      if (key === 'services') return <section className="dash-panel" key={key}><div className="dash-panel-heading"><div><span className="about-kicker">CATALOG</span><h2>Services and packages</h2></div><button className="dash-action" disabled={working === 'catalog'} onClick={addService}>Add service</button></div>{records.length ? records.map((service) => <article className="dash-record" key={service.id}><span className="dash-record-mark">S</span><div className="dash-record-main"><div className="dash-record-line"><h3>{service.name}</h3><span className="dash-status">{pretty(service.department)}</span></div><p>{service.shortDescription}</p><div className="dash-inline-actions"><button className="dash-action secondary" onClick={() => managePackages(service)}>{selectedService?.id === service.id ? 'Hide packages' : 'Manage packages'}</button><button className="dash-action secondary" onClick={() => mutate(service.id, `/services/${service.id}`, undefined, 'DELETE')}>Deactivate</button><button className="dash-action" disabled={working === 'catalog'} onClick={() => addPackage(service)}>Add package</button></div>{selectedService?.id === service.id && <div className="dash-milestones">{servicePackages.length ? servicePackages.map((item) => <div className="dash-milestone" key={item.id}><span><b>{item.name}</b><small>{item.summary} · {item.pricingModel === 'CUSTOM' ? 'Custom quote' : `${item.currency} ${item.price}`}</small></span><span><button className="dash-action secondary" onClick={() => editPackageSummary(item)}>Edit summary</button><button className="dash-action secondary" onClick={async () => { await mutate(item.id, `/services/packages/${item.id}`, undefined, 'DELETE'); setServicePackages(await api(`/services/${service.id}/packages`).catch(() => [])); }}>Deactivate</button></span></div>) : <p className="dash-empty">No active packages yet.</p>}</div>}</div></article>) : <div className="dash-empty">No active services.</div>}</section>;
      const canCreate = (admin && ['Projects', 'Tasks', 'Clients & team', 'Quotes & invoices'].includes(tab)) || (agent && ['My work', 'Quotes'].includes(tab)) || (admin && tab === 'Invoices');
      return <section className={`dash-panel dash-panel-${key} ${admin && key === 'projects' && tab === 'Projects' ? 'dash-projects-grid' : ''} ${detailCardPage ? 'dash-detail-grid' : ''}`} key={key}><div className="dash-panel-heading"><div><span className="about-kicker">{key.replaceAll('_', ' ').toUpperCase()}</span><h2>{titleFor(key)}{admin && tab === 'Overview' && <span className="dash-panel-total">{key === 'notifications' ? notifications.unreadCount || 0 : records.length}</span>}</h2></div>{admin && key === 'invoices' && <button className="admin-view-all dash-invoice-create" onClick={() => setFormKind('invoice')}>Create invoice</button>}{admin && key === 'projects' && tab === 'Projects' && <button className="admin-view-all dash-add-project" onClick={() => setFormKind('project')}>Add a project</button>}{admin && tab === 'Overview' && <button className="admin-view-all" onClick={() => setTab(({ requests: 'Requests', projects: 'Projects', tasks: 'Tasks', tickets: 'Support', notifications: 'Notifications' })[key] || 'Overview')}>View All <ArrowRight size={13}/></button>}<span className="dash-head-actions">{key === 'tickets' && user.role === 'CLIENT' && <button className="dash-action secondary" onClick={() => setShowTicketForm((value) => !value)}>{showTicketForm ? 'Cancel' : 'New ticket'}</button>}{key === 'notifications' && notifications.unreadCount > 0 && <button className="dash-action secondary" onClick={() => mutate('all', '/notifications/read-all', undefined, 'PUT')}>Mark all read</button>}<span className="dash-count">{key === 'notifications' ? notifications.unreadCount || 0 : records.length}</span></span></div>{admin && key === 'projects' && tab === 'Projects' && <div className="admin-project-filter-tabs" aria-label="Filter projects">{[['all', 'All'], ['new', 'New'], ['latest', 'Latest'], ['previous', 'Previous']].map(([filter, label]) => <button type="button" key={filter} className={projectListFilter === filter ? 'active' : ''} onClick={() => setProjectListFilter(filter)}>{label}</button>)}</div>}{toolbar && canCreate && ['users', 'projects', 'tasks', 'quotes'].includes(key) && !(admin && key === 'projects' && tab === 'Projects') && <button className="dash-action" onClick={() => setFormKind(toolbar[0])}>{toolbar[1]}</button>}{key === 'tickets' && showTicketForm && user.role === 'CLIENT' && <form className="dash-ticket-form" onSubmit={createTicket}><label>Subject<input required maxLength="200" value={ticketForm.title} onChange={(event) => setTicketForm({ ...ticketForm, title: event.target.value })}/></label><label>Category<input required maxLength="100" value={ticketForm.category} onChange={(event) => setTicketForm({ ...ticketForm, category: event.target.value })}/></label><label>Details<textarea required minLength="10" maxLength="10000" value={ticketForm.description} onChange={(event) => setTicketForm({ ...ticketForm, description: event.target.value })} rows="3"/></label><button className="dash-action" disabled={working === 'new-ticket'}>Submit support ticket</button></form>}{records.length ? records.map((item, index) => renderRecord(key, item, index)) : admin && key === 'projects' && tab === 'Projects' ? null : <div className="dash-empty">Nothing here yet. Updates will appear as your work gets underway.</div>}{key === 'invoices' && user.role === 'CLIENT' && <section className="dash-ticket-form mpesa-checkout" aria-label="M-PESA invoice payment"><h3>Pay an invoice with M-PESA</h3><p>Choose an invoice and amount. The phone you enter will receive the payment prompt.</p>{records.filter((invoice) => String(invoice.currency || '').toUpperCase() === 'KES' && Number(invoice.balanceDue ?? (Number(invoice.amount ?? 0) - Number(invoice.amountPaid || 0))) > 0 && !['CANCELLED', 'DRAFT'].includes(String(invoice.status || '').toUpperCase())).length ? <form onSubmit={startMpesaPayment}><label>Invoice<select required value={mpesaInvoiceId} onChange={(event) => { const id = event.target.value; setMpesaInvoiceId(id); const invoice = records.find((item) => item.id === id); setMpesaAmount(invoice ? Number(invoice.balanceDue ?? (Number(invoice.amount ?? 0) - Number(invoice.amountPaid || 0))).toFixed(2) : ''); }}><option value="">Choose an invoice</option>{records.filter((invoice) => String(invoice.currency || '').toUpperCase() === 'KES' && Number(invoice.balanceDue ?? (Number(invoice.amount ?? 0) - Number(invoice.amountPaid || 0))) > 0 && !['CANCELLED', 'DRAFT'].includes(String(invoice.status || '').toUpperCase())).map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.title || invoice.description || 'Invoice'} - {invoice.currency || 'KES'} {invoice.balanceDue ?? invoice.amount ?? ''} due</option>)}</select></label>{mpesaInvoiceId && <label>Amount to pay<input type="number" min="0.01" max={(() => { const invoice = records.find((item) => item.id === mpesaInvoiceId); return invoice?.balanceDue ?? invoice?.amount ?? ''; })()} step="0.01" required value={mpesaAmount} onChange={(event) => setMpesaAmount(event.target.value)}/></label>}<label>M-PESA phone number<input type="tel" inputMode="tel" autoComplete="tel" placeholder="0712345678 or +254712345678" value={mpesaPhone} onChange={(event) => setMpesaPhone(event.target.value)} required/></label><button className="dash-action" disabled={mpesaBusy || (mpesaStatus === 'pending' && Boolean(mpesaReference))}>{mpesaBusy ? 'Starting payment...' : mpesaStatus === 'pending' && mpesaReference ? 'Payment request pending' : 'Pay Now'}</button>{mpesaMessage && <p role="status" aria-live="polite">{mpesaMessage}</p>}{mpesaReference && <small className="dash-meta">Reference: {mpesaReference}</small>}{['failed', 'abandoned', 'expired', 'successful'].includes(mpesaStatus) && <button type="button" className="dash-action secondary" onClick={() => { setMpesaStatus(''); setMpesaReference(''); setMpesaMessage(''); }}>Try another payment</button>}</form> : <p className="dash-empty">There are no outstanding KES invoices available for M-PESA payment.</p>}{(data.payments || []).length > 0 && <details><summary>Payment history ({data.payments.length})</summary>{data.payments.map((payment) => <p key={payment.id || payment.reference}>{payment.reference} - {pretty(payment.status || 'pending')} {payment.amount != null && <span>- {payment.currency || 'KES'} {payment.amount}</span>}</p>)}</details>}</section>}{key === 'invoices' && user.role === 'CLIENT' && <HostedCheckout invoices={records} api={api} refresh={refresh}/>}</section>;
    })}</div>}
  </div></div>
  {selectedRequest && <div className="modal-backdrop dash-request-modal-backdrop" onClick={() => setSelectedRequest(null)}><section className="dash-request-modal" role="dialog" aria-modal="true" aria-labelledby="dash-request-modal-title" onClick={(event) => event.stopPropagation()}><header><div><span className="dash-request-modal-kicker">SERVICE REQUEST · {pretty(selectedRequest.status || 'NEW')}</span><h2 id="dash-request-modal-title">{selectedRequest.title || selectedRequest.service?.name || 'Service request'}</h2></div><button type="button" aria-label="Close request details" onClick={() => setSelectedRequest(null)}><X size={18}/></button></header><div className="dash-request-modal-body"><div className="dash-request-modal-facts">{selectedRequest.client && <div><small>CLIENT</small><b>{selectedRequest.client.firstName} {selectedRequest.client.lastName}</b><span>{selectedRequest.client.email}</span></div>}{selectedRequest.service?.name && <div><small>SERVICE</small><b>{selectedRequest.service.name}</b></div>}{selectedRequest.createdAt && <div><small>SUBMITTED</small><b>{new Date(selectedRequest.createdAt).toLocaleString()}</b></div>}{selectedRequest.budget != null && <div><small>BUDGET</small><b>{selectedRequest.currency || 'USD'} {selectedRequest.budget}</b></div>}</div><section className="dash-request-full-copy"><span className="about-kicker">REQUEST DETAILS</span><p>{selectedRequest.description || selectedRequest.notes || selectedRequest.content || selectedRequest.scope || selectedRequest.summary || 'No additional details were provided.'}</p></section></div><footer>{action('requests', selectedRequest)}</footer></section></div>}
  {selectedDetail && <div className="modal-backdrop dash-project-modal-backdrop" onClick={() => setSelectedDetail(null)}><section className="dash-project-modal" role="dialog" aria-modal="true" aria-labelledby="dash-detail-modal-title" onClick={(event) => event.stopPropagation()}><header><div><span className="dash-project-modal-kicker">{pretty(selectedDetail.key)} DETAILS | {pretty(selectedDetail.item.status || selectedDetail.item.role || 'RECORD')}</span><h2 id="dash-detail-modal-title">{selectedDetail.item.title || selectedDetail.item.name || `${selectedDetail.item.firstName || ''} ${selectedDetail.item.lastName || ''}`.trim() || selectedDetail.item.email || selectedDetail.item.number || pretty(selectedDetail.key)}</h2></div><button type="button" aria-label="Close details" onClick={() => setSelectedDetail(null)}><X size={18}/></button></header><div className="dash-project-modal-body"><div className="dash-project-facts">{selectedDetail.item.client && <div><small>CLIENT</small><b>{selectedDetail.item.client.firstName} {selectedDetail.item.client.lastName}</b><span>{selectedDetail.item.client.email || ''}</span></div>}{selectedDetail.item.email && <div><small>EMAIL</small><b>{selectedDetail.item.email}</b></div>}{(selectedDetail.item.assignee || selectedDetail.item.agent || selectedDetail.item.coordinator) && <div><small>ASSIGNED TO</small><b>{(selectedDetail.item.assignee || selectedDetail.item.agent || selectedDetail.item.coordinator).firstName} {(selectedDetail.item.assignee || selectedDetail.item.agent || selectedDetail.item.coordinator).lastName}</b></div>}{selectedDetail.item.project?.title && <div><small>PROJECT</small><b>{selectedDetail.item.project.title}</b></div>}{selectedDetail.item.service?.name && <div><small>SERVICE</small><b>{selectedDetail.item.service.name}</b></div>}{(selectedDetail.item.category || selectedDetail.item.department) && <div><small>CATEGORY</small><b>{pretty(selectedDetail.item.category || selectedDetail.item.department)}</b></div>}{selectedDetail.item.priority && <div><small>PRIORITY</small><b>{pretty(selectedDetail.item.priority)}</b></div>}{(selectedDetail.item.createdAt || selectedDetail.item.submittedAt) && <div><small>DATE</small><b>{new Date(selectedDetail.item.createdAt || selectedDetail.item.submittedAt).toLocaleString()}</b></div>}{(selectedDetail.item.deadline || selectedDetail.item.dueDate) && <div><small>DUE</small><b>{new Date(selectedDetail.item.deadline || selectedDetail.item.dueDate).toLocaleDateString()}</b></div>}{selectedDetail.item.amount != null && <div><small>AMOUNT</small><b>{selectedDetail.item.currency || 'USD'} {selectedDetail.item.amount}</b></div>}{selectedDetail.item.phone && <div><small>PHONE</small><b>{selectedDetail.item.phone}</b></div>}</div><section className="dash-project-full-copy"><span className="about-kicker">DETAILS</span><p>{selectedDetail.item.description || selectedDetail.item.notes || selectedDetail.item.content || selectedDetail.item.scope || selectedDetail.item.summary || selectedDetail.item.shortDescription || selectedDetail.item.email || 'No additional details were provided.'}</p></section></div><footer><div className="dash-project-modal-actions">{action(selectedDetail.key, selectedDetail.item)}</div><button type="button" className="dash-project-modal-close" onClick={() => setSelectedDetail(null)}>Close</button></footer></section></div>}
  {selectedProject && <div className="modal-backdrop dash-project-modal-backdrop" onClick={() => setSelectedProject(null)}><section className="dash-project-modal" role="dialog" aria-modal="true" aria-labelledby="dash-project-modal-title" onClick={(event) => event.stopPropagation()}><header><div><span className="dash-project-modal-kicker">PROJECT DETAILS | {pretty(selectedProject.status || 'PLANNING')}</span><h2 id="dash-project-modal-title">{selectedProject.title || 'Project'}</h2></div><button type="button" aria-label="Close project details" onClick={() => setSelectedProject(null)}><X size={18}/></button></header><div className="dash-project-modal-body"><div className="dash-project-facts">{selectedProject.client && <div><small>CLIENT</small><b>{selectedProject.client.firstName} {selectedProject.client.lastName}</b><span>{selectedProject.client.email || ''}</span></div>}{(selectedProject.coordinator || selectedProject.agent) && <div><small>COORDINATOR</small><b>{(selectedProject.coordinator || selectedProject.agent).firstName} {(selectedProject.coordinator || selectedProject.agent).lastName}</b></div>}<div><small>STATUS</small><b>{pretty(selectedProject.status || 'PLANNING')}</b></div>{selectedProject.createdAt && <div><small>CREATED</small><b>{new Date(selectedProject.createdAt).toLocaleDateString()}</b></div>}{selectedProject.deadline && <div><small>DEADLINE</small><b>{new Date(selectedProject.deadline).toLocaleDateString()}</b></div>}{selectedProject.budget != null && <div><small>BUDGET</small><b>{selectedProject.currency || 'USD'} {selectedProject.budget}</b></div>}</div><section className="dash-project-full-copy"><span className="about-kicker">OVERVIEW</span><p>{selectedProject.description || selectedProject.summary || 'No project description was provided.'}</p></section>{selectedProject.milestones?.length > 0 && <section className="dash-project-modal-milestones"><h3>Milestones</h3>{selectedProject.milestones.map((milestone) => <article key={milestone.id}><span><b>{milestone.title}</b><small>{pretty(milestone.status)}{milestone.dueDate ? ` - Due ${new Date(milestone.dueDate).toLocaleDateString()}` : ''}</small>{milestone.description && <small>{milestone.description}</small>}</span></article>)}</section>}</div><footer><div className="dash-project-modal-actions">{action('projects', selectedProject)}</div><button type="button" className="dash-project-modal-close" onClick={() => setSelectedProject(null)}>Close</button></footer></section></div>}
  {formKind && <div className="modal-backdrop" onClick={() => setFormKind('')}><div className="modal dash-create-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setFormKind('')} aria-label="Close"><X size={19}/></button><div className="modal-eyebrow">MONATA WORKSPACE</div><h2>{formTitle}</h2><form onSubmit={submitCreate}>
    {formKind === 'user' && <><label>First name<input name="firstName" required/></label><label>Last name<input name="lastName" required/></label><label>Email<input name="email" type="email" required/></label><label>Temporary password<input name="password" type="password" minLength="12" required/></label><label>Role<select name="role" value={createUserRole} onChange={(event) => setCreateUserRole(event.target.value)}><option value="CLIENT">Client</option><option value="AGENT">Agent</option><option value="REFERRER">Referrer</option></select></label><label>Primary department<select name="department" value={createUserDepartment} onChange={(event) => { const department = event.target.value; setCreateUserDepartment(department); setCreateUserDepartments((current) => [...new Set([...current, department])]); }}>{DEPARTMENTS.map((value) => <option key={value} value={value}>{pretty(value)}</option>)}</select></label>{(createUserRole === 'AGENT' || createUserRole === 'REFERRER') && <fieldset className="dash-department-allocations"><legend>Department allocations</legend><small>Primary department is always included.</small>{DEPARTMENTS.map((value) => <label key={value}><input type="checkbox" name="departments" value={value} checked={createUserDepartments.includes(value)} onChange={(event) => setCreateUserDepartments((current) => event.target.checked ? [...new Set([...current, value])] : current.filter((department) => department !== value))}/>{pretty(value)}</label>)}</fieldset>}<label>Phone (optional)<input name="phone"/></label></>}
    {formKind === 'project' && <><label>Project title<input name="title" required maxLength="200"/></label><label>Description<textarea name="description" maxLength="10000"/></label><label>Client<select name="clientId" required><option value="">Choose client</option>{(admin ? clients : knownClients).map((item) => <option key={item.id} value={item.id}>{item.firstName} {item.lastName} · {item.email || ''}</option>)}</select></label>{admin && <label>Coordinator<select name="coordinatorId"><option value="">Unassigned</option>{agents.map((item) => <option key={item.id} value={item.id}>{item.firstName} {item.lastName}</option>)}</select></label>}<label>Deadline<input name="deadline" type="datetime-local"/></label><label>Budget (optional)<input name="budget" type="number" min="1" step="0.01"/></label></>}
    {formKind === 'task' && <><label>Task title<input name="title" required maxLength="200"/></label><label>Description<textarea name="description" required maxLength="10000"/></label><label>Project (optional)<select name="projectId"><option value="">No project</option>{projects.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label>Client<select name="clientId" required><option value="">Choose client</option>{(admin ? clients : knownClients).map((item) => <option key={item.id} value={item.id}>{item.firstName} {item.lastName}</option>)}</select></label>{admin && <label>Assignee<select name="assigneeId"><option value="">Unassigned</option>{agents.map((item) => <option key={item.id} value={item.id}>{item.firstName} {item.lastName}</option>)}</select></label>}<label>Priority<select name="priority"><option>MEDIUM</option><option>LOW</option><option>HIGH</option><option>URGENT</option></select></label><label>Deadline<input name="deadline" type="datetime-local"/></label></>}
    {formKind === 'quote' && <><label>Service request<select name="serviceRequestId" required><option value="">Choose request</option>{request.map((item) => <option key={item.id} value={item.id}>{item.service?.name || item.title || 'Request'} · {item.client?.firstName} {item.client?.lastName}</option>)}</select></label><label>Quote title<input name="title" required maxLength="200"/></label><label>Scope<textarea name="scope" minLength="10" required maxLength="10000"/></label><label>Deliverables (one per line)<textarea name="deliverables"/></label><label>Amount<input name="amount" type="number" min="0.01" step="0.01" required/></label><label>Currency<input name="currency" defaultValue="USD" maxLength="3" required/></label><label>Valid until<input name="validUntil" type="datetime-local" required/></label><label>Terms (optional)<textarea name="terms"/></label></>}
    {formKind === 'invoice' && <><label>Application<select name="applicationId" defaultValue="monata"><option value="monata">Monata Global</option><option value="gasipi">GASIP Teacher</option></select></label><label>Client<select name="clientId" required><option value="">Choose client</option>{clients.map((item) => <option key={item.id} value={item.id}>{item.firstName} {item.lastName} · {item.email}</option>)}</select></label><label>Description<input name="description" required maxLength="1000"/></label><label>Amount<input name="amount" type="number" min="0.01" step="0.01" required/></label><label>Currency<input name="currency" defaultValue="USD" maxLength="3" required/></label><label>Due date<input name="dueDate" type="datetime-local"/></label></>}
    <button className="button button-dark modal-submit" disabled={working === 'create'}>{working === 'create' ? 'Saving…' : 'Save'} <Check size={15}/></button>
  </form></div></div>}
  </section>;
}
