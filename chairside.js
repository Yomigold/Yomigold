'use strict';

// ─── Storage ──────────────────────────────────────────────────────────────────
const LS = { CLIENTS: 'chairside_clients', APPTS: 'chairside_appts', NOTIFS: 'chairside_notifs' };

const SERVICES = [
  { id: 'haircut',    name: 'Haircut',              price: 45,  duration: 45,  intervalDays: 28 },
  { id: 'blowout',    name: 'Blowout / Style',      price: 35,  duration: 30,  intervalDays: 14 },
  { id: 'roottouchup',name: 'Root Touch-Up',        price: 75,  duration: 90,  intervalDays: 35 },
  { id: 'fullcolor',  name: 'Full Color',           price: 110, duration: 120, intervalDays: 42 },
  { id: 'balayage',   name: 'Balayage / Highlights', price: 165, duration: 180, intervalDays: 63 },
  { id: 'treatment',  name: 'Deep Conditioning Treatment', price: 40, duration: 30, intervalDays: 21 },
  { id: 'extensions', name: 'Extensions Install',    price: 250, duration: 180, intervalDays: 56 },
  { id: 'other',      name: 'Other', price: 0, duration: 30, intervalDays: 42 },
];
function getService(id) { return SERVICES.find(s => s.id === id) || SERVICES[SERVICES.length - 1]; }

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

// ─── Clients ──────────────────────────────────────────────────────────────────
function getClients() {
  try { return JSON.parse(localStorage.getItem(LS.CLIENTS)) || []; } catch { return []; }
}
function setClients(clients) { localStorage.setItem(LS.CLIENTS, JSON.stringify(clients)); }
function getClient(id) { return getClients().find(c => c.id === id) || null; }

function saveClient(data) {
  const clients = getClients();
  const idx = clients.findIndex(c => c.id === data.id);
  const now = new Date().toISOString();
  if (idx >= 0) {
    clients[idx] = { ...clients[idx], ...data, updatedAt: now };
  } else {
    const client = { ...data, id: data.id || uid(), createdAt: now, updatedAt: now };
    clients.unshift(client);
    pushNotification({
      clientId: client.id, clientName: client.name,
      message: `New client "${client.name}" added`,
      type: 'booked',
    });
    return client;
  }
  setClients(clients);
  return clients[idx];
}
function deleteClient(id) {
  setClients(getClients().filter(c => c.id !== id));
  setAppointments(getAppointments().filter(a => a.clientId !== id));
}

// ─── Appointments ─────────────────────────────────────────────────────────────
function getAppointments() {
  try { return JSON.parse(localStorage.getItem(LS.APPTS)) || []; } catch { return []; }
}
function setAppointments(appts) { localStorage.setItem(LS.APPTS, JSON.stringify(appts)); }
function getAppointment(id) { return getAppointments().find(a => a.id === id) || null; }

function saveAppointment(data) {
  const appts = getAppointments();
  const idx = appts.findIndex(a => a.id === data.id);
  const now = new Date().toISOString();
  const client = getClient(data.clientId);
  const clientName = client ? client.name : 'Unknown client';
  if (idx >= 0) {
    const prev = appts[idx];
    appts[idx] = { ...prev, ...data, updatedAt: now };
    if (prev.status !== data.status) {
      pushNotification({
        clientId: data.clientId, clientName,
        message: `${clientName}'s ${getService(data.service).name} moved from ${cap(prev.status)} → ${cap(data.status)}`,
        type: 'status',
      });
    }
  } else {
    const appt = { ...data, id: data.id || uid(), createdAt: now, updatedAt: now };
    appts.unshift(appt);
    pushNotification({
      clientId: data.clientId, clientName,
      message: `Booked ${getService(appt.service).name} for ${clientName} on ${formatDate(appt.date)}`,
      type: 'booked',
    });
    setAppointments(appts);
    return appt;
  }
  setAppointments(appts);
  return appts[idx];
}
function deleteAppointment(id) { setAppointments(getAppointments().filter(a => a.id !== id)); }

function getClientAppointments(clientId) {
  return getAppointments()
    .filter(a => a.clientId === clientId)
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
}

function lastCompletedVisit(clientId) {
  const done = getClientAppointments(clientId).filter(a => a.status === 'completed');
  return done.length ? done[0] : null;
}

function rebookingInfo(clientId) {
  const last = lastCompletedVisit(clientId);
  if (!last) return { status: 'new', daysSince: null, dueDate: null };
  const interval = getService(last.service).intervalDays;
  const lastDate = new Date(last.date);
  const dueDate = new Date(lastDate.getTime() + interval * 86400000);
  const daysSince = Math.floor((Date.now() - lastDate.getTime()) / 86400000);
  return { status: Date.now() >= dueDate.getTime() ? 'due' : 'ok', daysSince, dueDate: dueDate.toISOString().slice(0, 10) };
}

function clientsDueForRebooking() {
  return getClients()
    .map(c => ({ client: c, rebook: rebookingInfo(c.id) }))
    .filter(x => x.rebook.status === 'due');
}

// ─── Notifications ────────────────────────────────────────────────────────────
function getNotifications() {
  try { return JSON.parse(localStorage.getItem(LS.NOTIFS)) || []; } catch { return []; }
}
function setNotifications(n) { localStorage.setItem(LS.NOTIFS, JSON.stringify(n)); }

function pushNotification({ clientId, clientName, message, type }) {
  const n = getNotifications();
  n.unshift({ id: uid(), clientId, clientName, message, type, read: false, createdAt: new Date().toISOString() });
  setNotifications(n);
}
function markRead(id) { setNotifications(getNotifications().map(n => n.id === id ? { ...n, read: true } : n)); }
function markAllRead() { setNotifications(getNotifications().map(n => ({ ...n, read: true }))); }
function clearNotifications() { setNotifications([]); }
function unreadCount() { return getNotifications().filter(n => !n.read).length; }

function refreshNavBadge() {
  const badge = document.querySelector('.notif-badge');
  if (!badge) return;
  const count = unreadCount();
  badge.hidden = count === 0;
  badge.textContent = count > 9 ? '9+' : String(count);
}

// ─── Stats ─────────────────────────────────────────────────────────────────────
function todayStr() { return new Date().toISOString().slice(0, 10); }

function getTodayAppointments() {
  const today = todayStr();
  return getAppointments().filter(a => a.date === today).sort((a, b) => a.time.localeCompare(b.time));
}

function getUpcomingAppointments(limit) {
  const today = todayStr();
  const list = getAppointments()
    .filter(a => a.status === 'upcoming' && a.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return limit ? list.slice(0, limit) : list;
}

function computeStats() {
  const clients = getClients();
  const appts = getAppointments();
  const today = todayStr();
  const monthPrefix = today.slice(0, 7);
  const monthRevenue = appts
    .filter(a => a.status === 'completed' && a.date.startsWith(monthPrefix))
    .reduce((sum, a) => sum + (Number(a.price) || 0), 0);
  return {
    totalClients: clients.length,
    todayCount: appts.filter(a => a.date === today && a.status !== 'cancelled').length,
    upcomingCount: appts.filter(a => a.status === 'upcoming').length,
    monthRevenue,
    rebookDue: clientsDueForRebooking().length,
  };
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' ') : s; }

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}
function initials(name) {
  return (name || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
}
function currency(n) { return `$${(Number(n) || 0).toFixed(2)}`;
}
function esc(s) {
  const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML;
}
function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function showToast(message, type) {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'toast-wrap';
    document.body.appendChild(wrap);
  }
  const t = document.createElement('div');
  t.className = `toast ${type || 'info'}`;
  t.textContent = message;
  wrap.appendChild(t);
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 300);
  }, 2600);
}

function confirmDialog({ title, body, confirmLabel, danger }) {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.innerHTML = `
      <div class="dialog">
        <h3>${title}</h3>
        <p>${body}</p>
        <div class="dialog-actions">
          <button class="btn btn-ghost" id="dlgCancel">Cancel</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="dlgConfirm">${confirmLabel || 'Confirm'}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#dlgCancel').onclick = () => { overlay.remove(); resolve(false); };
    overlay.querySelector('#dlgConfirm').onclick = () => { overlay.remove(); resolve(true); };
    overlay.addEventListener('click', e => { if (e.target === overlay) { overlay.remove(); resolve(false); } });
  });
}

// ─── Demo Seed ─────────────────────────────────────────────────────────────────
function seedDemoData() {
  if (getClients().length > 0) return;
  const now = new Date();
  const iso = d => d.toISOString().slice(0, 10);
  const daysAgo = n => { const d = new Date(now); d.setDate(d.getDate() - n); return d; };
  const daysFromNow = n => { const d = new Date(now); d.setDate(d.getDate() + n); return d; };

  const clients = [
    { id: uid(), name: 'Maya Chen', phone: '555-0101', email: 'maya.chen@example.com', preferredStylist: 'Jess', allergies: '', notes: 'Prefers cool-toned blondes.', createdAt: iso(daysAgo(200)), updatedAt: iso(daysAgo(200)) },
    { id: uid(), name: 'Priya Nair', phone: '555-0102', email: 'priya.n@example.com', preferredStylist: 'Jess', allergies: 'Sensitive to ammonia', notes: 'Wants low-maintenance color.', createdAt: iso(daysAgo(150)), updatedAt: iso(daysAgo(150)) },
    { id: uid(), name: 'Dana Rivers', phone: '555-0103', email: 'dana.r@example.com', preferredStylist: 'Sam', allergies: '', notes: 'Long-time regular, always books balayage.', createdAt: iso(daysAgo(400)), updatedAt: iso(daysAgo(400)) },
    { id: uid(), name: 'Aisha Bello', phone: '555-0104', email: 'aisha.b@example.com', preferredStylist: 'Sam', allergies: '', notes: 'New client, interested in extensions.', createdAt: iso(daysAgo(10)), updatedAt: iso(daysAgo(10)) },
  ];
  setClients(clients);

  const appts = [
    { id: uid(), clientId: clients[0].id, service: 'fullcolor', price: 110, duration: 120, date: iso(daysAgo(45)), time: '10:00', staff: 'Jess', status: 'completed', notes: 'Toner: Wella T18', createdAt: iso(daysAgo(45)), updatedAt: iso(daysAgo(45)) },
    { id: uid(), clientId: clients[1].id, service: 'roottouchup', price: 75, duration: 90, date: iso(daysAgo(40)), time: '13:00', staff: 'Jess', status: 'completed', notes: '', createdAt: iso(daysAgo(40)), updatedAt: iso(daysAgo(40)) },
    { id: uid(), clientId: clients[2].id, service: 'balayage', price: 165, duration: 180, date: iso(daysAgo(20)), time: '11:00', staff: 'Sam', status: 'completed', notes: 'Foils every other row', createdAt: iso(daysAgo(20)), updatedAt: iso(daysAgo(20)) },
    { id: uid(), clientId: clients[0].id, service: 'haircut', price: 45, duration: 45, date: iso(now), time: '15:00', staff: 'Jess', status: 'upcoming', notes: '', createdAt: iso(daysAgo(2)), updatedAt: iso(daysAgo(2)) },
    { id: uid(), clientId: clients[3].id, service: 'extensions', price: 250, duration: 180, date: iso(daysFromNow(2)), time: '09:30', staff: 'Sam', status: 'upcoming', notes: 'First extensions appt, consult first', createdAt: iso(daysAgo(1)), updatedAt: iso(daysAgo(1)) },
    { id: uid(), clientId: clients[1].id, service: 'blowout', price: 35, duration: 30, date: iso(daysFromNow(5)), time: '17:00', staff: 'Jess', status: 'upcoming', notes: '', createdAt: iso(daysAgo(1)), updatedAt: iso(daysAgo(1)) },
  ];
  setAppointments(appts);
  setNotifications([]);
}
