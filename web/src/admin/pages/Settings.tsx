import { useState } from 'react';
import { Search, RefreshCw, Check, Plus, Trash2, UserPlus, UserX, UserCheck, KeyRound, Mail, Monitor, LogOut, Plug, Settings2 } from 'lucide-react';
import { useAdmin } from '../store';
import { COUNTRIES } from '../../data/catalog';
import { MODULE_LABEL, ROLES, type ModuleId, type Perm, type RoleId, type Staff, type Zone } from '../data';
import { Avatar, DataTable, Field, Modal, PageHeader, Panel, Pill, btn, inputCls } from '../components/kit';
import { cx } from '../../lib/format';
import type { CountryCode } from '../../lib/types';

function Toggle({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40', checked ? 'bg-brand' : 'bg-ink-300')}>
      <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'start-[22px]' : 'start-0.5')} />
    </button>
  );
}

export function Countries() {
  const st = useAdmin();
  const edit = st.can('countries', 'edit');
  const [zone, setZone] = useState<Zone | null>(null);
  const local = (c: CountryCode, aedN: number) => `${COUNTRIES[c].currency} ${Math.round(aedN * COUNTRIES[c].fx).toLocaleString('en-US')}`;
  const liveCount = (Object.keys(COUNTRIES) as CountryCode[]).filter((c) => st.countries[c].enabled).length;
  return (
    <>
      <PageHeader title="Countries & tax" sub="Per-country availability, currency, tax, delivery and payment rules. Changes apply to the storefront immediately." />
      <div className="grid gap-4 lg:grid-cols-3">
        {(Object.keys(COUNTRIES) as CountryCode[]).map((code) => {
          const c = COUNTRIES[code]; const s = st.countries[code];
          return (
            <Panel key={code} title={`${c.flag} ${c.name.en}`} action={<span className="flex items-center gap-2"><Pill>{s.enabled ? 'Live' : 'Off'}</Pill><Toggle label={`Sell in ${c.name.en}`} checked={s.enabled} disabled={!edit || (s.enabled && liveCount === 1)} onChange={(v) => { st.setCountry(code, { enabled: v }); st.notify(v ? `${c.name.en} is live on the storefront` : `${c.name.en} hidden from the country selector`); }} /></span>}>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt className="text-ink-500">Currency</dt><dd className="num font-semibold">{c.currency} · {c.fx} per AED</dd>
                <dt className="text-ink-500">Languages</dt><dd className="font-semibold">English, Arabic</dd>
                <dt className="text-ink-500">Warehouses</dt><dd className="font-semibold">{st.warehouses.filter((w) => w.country === code && w.active).map((w) => w.name + (w.primary ? ' (primary)' : '')).join(', ')}</dd>
                <dt className="text-ink-500">Delivery time</dt><dd className="font-semibold">{c.delivery.standard.en} · express {c.delivery.express.en}</dd>
              </dl>
              <div className={cx('mt-4 grid gap-3 border-t border-ink-100 pt-4', !s.enabled && 'opacity-50')}>
                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1 text-xs font-semibold text-ink-500">{c.taxName.en.split(' ')[0]} rate (%)<input type="number" min={0} max={30} disabled={!edit} className={inputCls} value={s.tax} onChange={(e) => st.setCountry(code, { tax: Math.max(0, Math.min(30, Number(e.target.value))) })} /></label>
                  <label className="grid gap-1 text-xs font-semibold text-ink-500">Free delivery over (AED)<input type="number" min={0} disabled={!edit} className={inputCls} value={s.freeOver} onChange={(e) => st.setCountry(code, { freeOver: Number(e.target.value) })} /></label>
                  <label className="grid gap-1 text-xs font-semibold text-ink-500">Standard fee (AED)<input type="number" min={0} disabled={!edit} className={inputCls} value={s.std} onChange={(e) => st.setCountry(code, { std: Number(e.target.value) })} /></label>
                  <label className="grid gap-1 text-xs font-semibold text-ink-500">Express fee (AED)<input type="number" min={0} disabled={!edit} className={inputCls} value={s.exp} onChange={(e) => st.setCountry(code, { exp: Number(e.target.value) })} /></label>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm font-semibold"><span>Card payments (Stripe)<span className="block text-xs font-normal text-ink-500">Merchant account {code === 'IN' ? 'pending approval' : 'verified'}</span></span><Pill tone={code === 'IN' ? 'warn' : 'good'}>{code === 'IN' ? 'Test mode' : 'Active'}</Pill></div>
                <div className="flex items-center justify-between gap-3 text-sm font-semibold"><span>Cash on delivery<span className="block text-xs font-normal text-ink-500">Shown at checkout up to the limit</span></span><Toggle label={`Cash on delivery in ${c.name.en}`} checked={s.cod} disabled={!edit} onChange={(v) => st.setCountry(code, { cod: v, codMax: v && !s.codMax ? 1500 : s.codMax })} /></div>
                <label className="grid gap-1 text-xs font-semibold text-ink-500">COD order limit (AED)<input type="number" disabled={!edit || !s.cod} className={inputCls} value={s.codMax} onChange={(e) => st.setCountry(code, { codMax: Number(e.target.value) })} /></label>
              </div>
            </Panel>
          );
        })}
      </div>
      <Panel title="Delivery zones" pad={false} className="mt-4" action={edit && <button className={btn.sm} onClick={() => setZone({ id: 'Z' + Date.now().toString(36), country: 'AE', zone: '', standard: 25, express: null, courier: 'Courier partner' })}><Plus size={14} />Add zone</button>}>
        <DataTable rows={st.zones} rowKey={(r) => r.id} onRow={edit ? setZone : undefined}
          columns={[
            { key: 'z', label: 'Zone', mobile: 'title', render: (r) => <span className="font-semibold">{r.zone}</span> },
            { key: 'c', label: 'Country', render: (r) => `${COUNTRIES[r.country].flag} ${COUNTRIES[r.country].name.en}` },
            { key: 's', label: 'Standard', render: (r) => <span className="num">{local(r.country, r.standard)}</span> },
            { key: 'e', label: 'Express', render: (r) => r.express === null ? <span className="text-ink-500">Not offered</span> : <span className="num">{local(r.country, r.express)}</span> },
            { key: 'k', label: 'Delivered by', render: (r) => r.courier },
          ]} />
      </Panel>
      {zone && (
        <Modal open onClose={() => setZone(null)} title={st.zones.some((z) => z.id === zone.id) ? 'Edit delivery zone' : 'Add delivery zone'} footer={<>
          {st.zones.some((z) => z.id === zone.id) && <button className={cx(btn.danger, 'me-auto')} onClick={() => { st.removeZone(zone.id); setZone(null); }}><Trash2 size={15} />Remove</button>}
          <button className={btn.ghost} onClick={() => setZone(null)}>Cancel</button><button className={btn.primary} disabled={!zone.zone.trim()} onClick={() => { st.saveZone(zone); setZone(null); }}>Save zone</button>
        </>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Country"><select className={inputCls} value={zone.country} onChange={(e) => setZone({ ...zone, country: e.target.value as CountryCode })}>{(Object.keys(COUNTRIES) as CountryCode[]).map((c) => <option key={c} value={c}>{COUNTRIES[c].name.en}</option>)}</select></Field>
            <Field label="Cities / areas"><input className={inputCls} value={zone.zone} onChange={(e) => setZone({ ...zone, zone: e.target.value })} placeholder="e.g. Al Ain, Fujairah" autoFocus /></Field>
            <Field label="Standard fee (AED)" hint={local(zone.country, zone.standard)}><input className={inputCls} type="number" min={0} value={zone.standard} onChange={(e) => setZone({ ...zone, standard: Number(e.target.value) })} /></Field>
            <Field label="Express fee (AED)" hint="Leave blank if not offered"><input className={inputCls} type="number" min={0} value={zone.express ?? ''} onChange={(e) => setZone({ ...zone, express: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
            <Field label="Delivered by" className="sm:col-span-2"><select className={inputCls} value={zone.courier} onChange={(e) => setZone({ ...zone, courier: e.target.value })}>{['Courier partner', 'Own fleet', 'Courier partner + own fleet', '3PL partner'].map((c) => <option key={c}>{c}</option>)}</select></Field>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Roles() {
  const st = useAdmin();
  const [role, setRole] = useState<RoleId>('marketing');
  const [q, setQ] = useState('');
  const [invite, setInvite] = useState<Staff | null>(null);
  const [err, setErr] = useState('');
  const perms: Perm[] = ['view', 'create', 'edit', 'export', 'delete'];
  const modules = Object.keys(MODULE_LABEL) as ModuleId[];
  const edit = st.can('roles', 'edit') && role !== 'super';
  const canAdmin = st.can('roles', 'edit');
  const audit = st.audit.filter((a) => !q || `${a.who} ${a.action} ${a.target}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Roles & security" sub="Permissions by role and module, staff accounts, sign-in security and the audit trail. Country and warehouse scoping applies on top." actions={canAdmin && <button className={btn.primary} onClick={() => { setErr(''); setInvite({ id: 'U-' + (20 + st.staff.length), name: '', email: '', role: 'support', mfa: false, country: 'All', active: true, lastSeen: 'Invited' }); }}><UserPlus size={16} />Invite staff</button>} />
      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Permissions" action={<select className={cx(inputCls, '!min-h-[34px] !w-auto py-0 text-sm')} value={role} onChange={(e) => setRole(e.target.value as RoleId)} aria-label="Role">{(Object.keys(ROLES) as RoleId[]).map((r) => <option key={r} value={r}>{ROLES[r].name}</option>)}</select>} pad={false}>
          <p className="px-5 pt-4 text-sm text-ink-500">{ROLES[role].desc}{role === 'super' && ' Super admin always has full access.'}</p>
          <div className="overflow-x-auto p-2">
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr className="text-[11.5px] uppercase tracking-wide text-ink-500"><th className="px-3 py-2 text-start">Module</th>{perms.map((p) => <th key={p} className="px-3 py-2 text-center">{p}</th>)}</tr></thead>
              <tbody>
                {modules.map((m) => {
                  const row = st.perms[role][m];
                  return (
                    <tr key={m} className="border-t border-ink-100">
                      <td className="px-3 py-2.5 font-semibold">{MODULE_LABEL[m]}</td>
                      {perms.map((p) => (
                        <td key={p} className="px-3 py-2.5 text-center">
                          <input type="checkbox" className="h-4 w-4 accent-brand" disabled={!edit} checked={!!row?.[p]} onChange={(e) => st.setPerm(role, m, p, e.target.checked)} aria-label={`${MODULE_LABEL[m]} ${p}`} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="Staff accounts" pad={false} action={<span className="text-xs text-ink-500">{st.staff.filter((x) => x.active).length} active</span>}>
            <ul className="divide-y divide-ink-100">
              {st.staff.map((s) => (
                <li key={s.id} className="grid gap-2 px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={s.name} size={36} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{s.name}</span><span className="block truncate text-xs text-ink-500">{ROLES[s.role].name} · {s.country} · {s.lastSeen === 'Invited' ? 'invite pending' : `seen ${s.lastSeen}`}</span></span>
                    <span className="flex flex-col items-end gap-1">{s.mfa ? <Pill tone="good">2FA on</Pill> : <Pill tone="bad">2FA off</Pill>}{!s.active && <Pill tone="mute">Suspended</Pill>}</span>
                  </div>
                  {canAdmin && s.role !== 'super' && (
                    <div className="flex flex-wrap gap-1.5 ps-12">
                      <button className={btn.sm} onClick={() => st.setStaff(s.id, { active: !s.active }, s.active ? 'Access suspended, sessions revoked' : 'Access restored')}>{s.active ? <><UserX size={13} />Suspend</> : <><UserCheck size={13} />Restore</>}</button>
                      <button className={btn.sm} onClick={() => st.setStaff(s.id, { mfa: false }, '2FA reset, re-enrolment required')}><KeyRound size={13} />Reset 2FA</button>
                      <button className={btn.sm} onClick={() => st.setStaff(s.id, {}, 'Password reset link sent')}><Mail size={13} />Reset password</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Sign-in security">
          <div className="grid gap-4 text-sm">
            <div className="flex items-center justify-between gap-3"><span><span className="block font-semibold">Require two-factor authentication</span><span className="text-xs text-ink-500">Staff without 2FA are asked to enrol at next sign-in</span></span><Toggle label="Require 2FA" checked={st.settings.enforceMfa} disabled={!canAdmin} onChange={(v) => st.setSettings({ enforceMfa: v })} /></div>
            <div className="flex items-center justify-between gap-3"><span><span className="block font-semibold">Office IP allow-list</span><span className="text-xs text-ink-500">Only allow admin sign-in from approved networks</span></span><Toggle label="IP allow-list" checked={st.settings.ipAllowlist} disabled={!canAdmin} onChange={(v) => st.setSettings({ ipAllowlist: v })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-xs font-semibold text-ink-500">Session timeout<select className={inputCls} disabled={!canAdmin} value={st.settings.sessionMins} onChange={(e) => st.setSettings({ sessionMins: Number(e.target.value) })}>{[15, 30, 60, 240].map((m) => <option key={m} value={m}>{m < 60 ? `${m} min idle` : `${m / 60} h idle`}</option>)}</select></label>
              <label className="grid gap-1 text-xs font-semibold text-ink-500">Minimum password length<select className={inputCls} disabled={!canAdmin} value={st.settings.passwordMin} onChange={(e) => st.setSettings({ passwordMin: Number(e.target.value) })}>{[10, 12, 14, 16].map((m) => <option key={m} value={m}>{m} characters</option>)}</select></label>
            </div>
            <p className="text-xs text-ink-500">Passwords are hashed; failed sign-ins are rate limited and locked after 5 attempts.</p>
          </div>
        </Panel>
        <Panel title="Active sessions" pad={false}>
          <ul className="divide-y divide-ink-100">
            {st.sessions.map((x) => (
              <li key={x.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <Monitor size={18} className="shrink-0 text-ink-500" />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{x.who}{x.current && <span className="ms-2 text-xs font-normal text-ok">this device</span>}</span><span className="block truncate text-xs text-ink-500">{x.device} · {x.where} · {x.started}</span></span>
                {canAdmin && !x.current && <button className={btn.sm} onClick={() => st.revokeSession(x.id)}><LogOut size={13} />Sign out</button>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel title="Audit trail" pad={false} className="mt-4" action={<div className="relative w-44 max-w-full sm:w-56"><Search size={14} className="absolute start-2.5 top-1/2 -translate-y-1/2 text-ink-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter log" className={cx(inputCls, '!min-h-[34px] ps-8')} aria-label="Filter audit log" /></div>}>
        <DataTable rows={audit.slice(0, 30)} rowKey={(a) => a.at + a.action + a.target + a.who}
          columns={[
            { key: 'a', label: 'Action', mobile: 'title', render: (a) => <span className="font-semibold">{a.action}</span> },
            { key: 't', label: 'Target', render: (a) => <span className="num">{a.target}</span> },
            { key: 'w', label: 'By', render: (a) => a.who },
            { key: 'd', label: 'When', render: (a) => a.at },
          ]} />
      </Panel>
      {invite && (
        <Modal open onClose={() => setInvite(null)} title="Invite staff member" footer={<><button className={btn.ghost} onClick={() => setInvite(null)}>Cancel</button><button className={btn.primary} onClick={() => { const e = st.saveStaff(invite); if (e) setErr(e); else setInvite(null); }}><Mail size={16} />Send invite</button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name"><input className={inputCls} value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} autoFocus /></Field>
            <Field label="Work email"><input className={inputCls} type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value.trim() })} placeholder="name@tanglo.example" /></Field>
            <Field label="Role"><select className={inputCls} value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as RoleId, country: e.target.value === 'country' ? 'AE' : 'All' })}>{(Object.keys(ROLES) as RoleId[]).filter((r) => r !== 'super').map((r) => <option key={r} value={r}>{ROLES[r].name}</option>)}</select></Field>
            <Field label="Country access"><select className={inputCls} value={invite.country} onChange={(e) => setInvite({ ...invite, country: e.target.value })}>{['All', 'AE', 'SA', 'IN'].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <p className="text-xs text-ink-500 sm:col-span-2">{ROLES[invite.role].desc} The invite link expires in 48 hours.</p>
            {err && <p className="text-sm text-deal sm:col-span-2" role="alert">{err}</p>}
          </div>
        </Modal>
      )}
    </>
  );
}

export function Integrations() {
  const st = useAdmin();
  const [cfg, setCfg] = useState<string | null>(null);
  const canEdit = st.can('integrations', 'edit');
  const ic = st.integrations.find((i) => i.name === cfg);
  return (
    <>
      <PageHeader title="Integrations" sub="Failures are logged and retried safely. Nothing fails silently. API credentials live in the secrets manager and are never shown here." />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {st.integrations.map((i) => (
          <div key={i.name} className="grid content-start gap-2 rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
            <div className="flex items-start justify-between gap-2"><span className="font-bold">{i.name}</span><Pill>{i.status}</Pill></div>
            <p className="text-sm text-ink-700">{i.purpose}</p>
            <p className="text-xs text-ink-500">{i.scope}{i.last !== '—' ? ` · last sync ${i.last}` : ''}</p>
            {i.detail && <p className="text-xs text-ink-500">{i.detail}</p>}
            {canEdit && i.status !== 'Not in scope' && <div className="mt-1 flex gap-1.5">
              {i.status === 'Not connected' ? <button className={btn.sm} onClick={() => setCfg(i.name)}><Plug size={13} />Connect</button> : <button className={btn.sm} onClick={() => setCfg(i.name)}><Settings2 size={13} />Configure</button>}
            </div>}
          </div>
        ))}
      </div>
      <Panel title="Failed events" pad={false} className="mt-4">
        <DataTable rows={st.failed} rowKey={(f) => f.id}
          columns={[
            { key: 'e', label: 'Event', mobile: 'title', render: (f) => <span className="font-semibold">{f.event}</span> },
            { key: 's', label: 'System', render: (f) => f.system },
            { key: 'er', label: 'Error', render: (f) => f.error },
            { key: 'r', label: 'Retries', render: (f) => <span className="num">{f.retries}</span> },
            { key: 'st', label: 'State', render: (f) => <Pill>{f.state}</Pill> },
            { key: 'a', label: '', mobile: 'row', render: (f) => f.state !== 'Resolved' && <button className={btn.sm} onClick={() => st.retryEvent(f.id)}><RefreshCw size={14} />Retry now</button> },
          ]} />
      </Panel>
      {ic && (
        <Modal open onClose={() => setCfg(null)} title={`${ic.status === 'Not connected' ? 'Connect' : 'Configure'} · ${ic.name}`} footer={<>
          {ic.status !== 'Not connected' && <button className={cx(btn.danger, 'me-auto')} onClick={() => { st.setIntegration(ic.name, 'Not connected'); setCfg(null); }}>Disconnect</button>}
          <button className={btn.ghost} onClick={() => setCfg(null)}>Cancel</button>
          <button className={btn.primary} onClick={() => { st.setIntegration(ic.name, 'Connected'); setCfg(null); }}><Check size={16} />{ic.status === 'Not connected' ? 'Connect in test mode' : 'Save'}</button>
        </>}>
          <div className="grid gap-3 text-sm">
            <p className="text-ink-700">{ic.purpose}.</p>
            <div className="grid gap-2 rounded-xl border border-ink-200 p-3">
              <div className="flex justify-between"><span className="text-ink-500">Environment</span><span className="font-semibold">Sandbox / test mode</span></div>
              <div className="flex justify-between"><span className="text-ink-500">Credentials</span><span className="font-semibold">Stored in secrets manager</span></div>
              <div className="flex justify-between"><span className="text-ink-500">Webhook URL</span><span className="num truncate ps-3 font-semibold">api.tanglo.example/hooks/{ic.name.split(' ')[0].toLowerCase()}</span></div>
              <div className="flex justify-between"><span className="text-ink-500">Retries</span><span className="font-semibold">5 attempts, exponential back-off</span></div>
            </div>
            <p className="text-xs text-ink-500">Production keys are added by the client during launch. This demo never asks for or stores real credentials.</p>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Scope() {
  const phases = [
    { name: 'Phase 1 · Essential launch', tone: 'good' as const, items: ['Bilingual responsive storefront with Arabic RTL', 'Country setup: price, tax, delivery, COD rules', 'Catalogue, cart, checkout with Stripe and COD', 'Order administration, invoices, packing slips', 'Basic inventory, customers and simple finance', 'CMS, notifications and security basics'] },
    { name: 'Phase 2 · Operations and growth', tone: 'info' as const, items: ['Supplier register and purchase orders', 'Multi-warehouse improvements', 'Full support ticket workflow', 'Selected courier integrations', 'Customer segments and marketing automations', 'Deeper reporting'] },
    { name: 'Phase 3 · Enterprise expansion', tone: 'warn' as const, items: ['Amazon / Noon marketplace sync', 'POS and physical store', 'Full accounting ERP and payroll', 'Native Android and iOS apps', 'Wallet, loyalty and complex logistics'] },
  ];
  const plan = [['Discovery and sign-off', 1, 2], ['UI/UX and architecture', 2, 4], ['Core backend', 3, 6], ['Customer storefront', 4, 8], ['Admin and CRM', 5, 10], ['Integrations', 9, 11], ['Testing and UAT', 11, 13], ['Launch and handover', 14, 14]] as const;
  const money = [['Project start and scope approval', 40, '1,10,000'], ['UI/UX approval', 20, '55,000'], ['Core development complete', 30, '82,500'], ['Production launch and handover', 10, '27,500']];
  return (
    <>
      <PageHeader title="Project scope" sub="Reference from the discovery report. Anything outside phase 1 needs written approval and a change request." />
      <div className="grid gap-4 lg:grid-cols-3">
        {phases.map((p) => <Panel key={p.name} title={p.name} action={<Pill tone={p.tone}>{p.tone === 'good' ? 'Launch scope' : p.tone === 'info' ? 'Previewed in demo' : 'Later'}</Pill>}><ul className="grid gap-2 text-sm">{p.items.map((i) => <li key={i} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-ok" />{i}</li>)}</ul></Panel>)}
      </div>
      <Panel title="Delivery plan · 14 weeks" className="mt-4">
        <div className="overflow-x-auto">
          <div className="grid min-w-[620px] gap-2">
            <div className="grid grid-cols-[180px_repeat(14,1fr)] text-center text-[11px] text-ink-500"><span />{Array.from({ length: 14 }, (_, i) => <span key={i} className="num">W{i + 1}</span>)}</div>
            {plan.map(([n, a, b]) => (
              <div key={n} className="grid grid-cols-[180px_repeat(14,1fr)] items-center gap-0">
                <span className="truncate pe-2 text-sm font-semibold">{n}</span>
                {Array.from({ length: 14 }, (_, i) => <span key={i} className={cx('h-5', i + 1 >= a && i + 1 <= b ? 'bg-brand' : 'bg-ink-100', i + 1 === a && 'rounded-s-full', i + 1 === b && 'rounded-e-full')} />)}
              </div>
            ))}
          </div>
        </div>
      </Panel>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Phase 1 payment milestones (INR 2,75,000)" pad={false}>
          <DataTable rows={money} rowKey={(m) => String(m[0])} columns={[
            { key: 'm', label: 'Milestone', mobile: 'title', render: (m) => <span className="font-semibold">{m[0]}</span> },
            { key: 's', label: 'Share', render: (m) => <span className="num">{m[1]}%</span> },
            { key: 'a', label: 'Amount', render: (m) => <span className="num">INR {m[2]}</span> },
          ]} />
          <p className="px-5 pb-4 text-xs text-ink-500">Excludes taxes, hosting, provider fees and third-party charges. Includes six months of post-launch support.</p>
        </Panel>
        <Panel title="Still to confirm with the client">
          <ul className="grid gap-2 text-sm">{['Single-brand store or multi-vendor marketplace', 'Launch countries and priority order', 'Warehouses and stock ownership rules', 'Stripe accounts per country, COD and refund policy', 'Named couriers, rates and serviceable areas', 'Basic reports, accounting sync or full ERP', 'Coupons only, or customer automation too'].map((i) => <li key={i} className="rounded-lg bg-ink-50 px-3 py-2">{i}</li>)}</ul>
        </Panel>
      </div>
    </>
  );
}
