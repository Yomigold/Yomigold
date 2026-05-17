'use strict';

// ─── Storage ──────────────────────────────────────────────────────────────────
const LS = { ITEMS: 'ledgr_items', NOTIFICATIONS: 'ledgr_notifs', PREFS: 'ledgr_prefs' };

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

// ─── Items ────────────────────────────────────────────────────────────────────
function getItems() {
  try { return JSON.parse(localStorage.getItem(LS.ITEMS)) || []; } catch { return []; }
}
function setItems(items) { localStorage.setItem(LS.ITEMS, JSON.stringify(items)); }

function getItem(id) { return getItems().find(i => i.id === id) || null; }

function saveItem(data) {
  const items = getItems();
  const idx = items.findIndex(i => i.id === data.id);
  const now = new Date().toISOString();
  if (idx >= 0) {
    const prev = items[idx];
    items[idx] = { ...prev, ...data, updatedAt: now };
    if (prev.status !== data.status && data.notifyOnChange) {
      pushNotification({
        itemId: data.id, itemName: data.name,
        message: `"${data.name}" moved from ${cap(prev.status)} → ${cap(data.status)}`,
        type: 'status_change',
      });
    }
  } else {
    const item = { ...data, id: data.id || uid(), createdAt: now, updatedAt: now };
    items.unshift(item);
    if (data.notifyOnChange) {
      pushNotification({
        itemId: item.id, itemName: item.name,
        message: `"${item.name}" added as ${cap(item.status)}`,
        type: 'new_item',
      });
    }
  }
  setItems(items);
}

function deleteItem(id) { setItems(getItems().filter(i => i.id !== id)); }

// ─── Notifications ────────────────────────────────────────────────────────────
function getNotifications() {
  try { return JSON.parse(localStorage.getItem(LS.NOTIFICATIONS)) || []; } catch { return []; }
}
function setNotifications(n) { localStorage.setItem(LS.NOTIFICATIONS, JSON.stringify(n)); }

function pushNotification({ itemId, itemName, message, type }) {
  const n = getNotifications();
  n.unshift({ id: uid(), itemId, itemName, message, type, read: false, createdAt: new Date().toISOString() });
  setNotifications(n);
}
function markRead(id) { setNotifications(getNotifications().map(n => n.id === id ? { ...n, read: true } : n)); }
function markAllRead() { setNotifications(getNotifications().map(n => ({ ...n, read: true }))); }
function clearNotifications() { setNotifications([]); }
function unreadCount() { return getNotifications().filter(n => !n.read).length; }

// ─── Stats ────────────────────────────────────────────────────────────────────
function getStats() {
  const items = getItems();
  return {
    total: items.length,
    listed: items.filter(i => i.status === 'listed').length,
    available: items.filter(i => i.status === 'available').length,
    sold: items.filter(i => i.status === 'sold').length,
    revenue: items.reduce((s, i) => s + (Number(i.sellersAmount) || 0), 0),
    margin: items.reduce((s, i) => s + (Number(i.sgdMargin) || 0), 0),
  };
}

// ─── Formatters ───────────────────────────────────────────────────────────────
const CURRENCY_SYMBOLS = { SGD: 'S$', USD: 'US$', EUR: '€', GBP: '£', JPY: '¥', AUD: 'A$', HKD: 'HK$', CNY: 'CN¥' };

function formatSGD(n) {
  return 'S$' + Number(n || 0).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatAmount(amount, currency = 'SGD') {
  const sym = CURRENCY_SYMBOLS[currency] || (currency + ' ');
  const dec = currency === 'JPY' ? 0 : 2;
  return sym + Number(amount || 0).toLocaleString('en-SG', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}
function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' });
}
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
function esc(s) {
  const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML;
}

// ─── Nav Badge ────────────────────────────────────────────────────────────────
function refreshNavBadge() {
  const badge = document.querySelector('.notif-badge');
  if (!badge) return;
  const c = unreadCount();
  badge.textContent = c > 9 ? '9+' : c;
  badge.hidden = c === 0;
}

// ─── Card Renderer ────────────────────────────────────────────────────────────
function renderCard(item) {
  const nextBtns = {
    listed:    `<button class="btn btn-xs btn-available" onclick="setStatus('${item.id}','available')">Available</button><button class="btn btn-xs btn-sold" onclick="setStatus('${item.id}','sold')">Sold</button>`,
    available: `<button class="btn btn-xs btn-listed" onclick="setStatus('${item.id}','listed')">Listed</button><button class="btn btn-xs btn-sold" onclick="setStatus('${item.id}','sold')">Sold</button>`,
    sold:      `<button class="btn btn-xs btn-listed" onclick="setStatus('${item.id}','listed')">Listed</button><button class="btn btn-xs btn-available" onclick="setStatus('${item.id}','available')">Available</button>`,
  };
  return `
<div class="item-card status-${item.status}" data-id="${esc(item.id)}">
  <div class="card-bar"></div>
  <div class="card-body">
    <div class="card-top">
      <div class="card-title-wrap">
        <span class="status-badge badge-${item.status}">${item.status}</span>
        <h3 class="card-name">${esc(item.name)}</h3>
      </div>
      <button class="notify-btn${item.notifyOnChange ? ' active' : ''}" onclick="toggleNotify('${item.id}')" title="${item.notifyOnChange ? 'Notifications on' : 'Notifications off'}">
        <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z"/></svg>
      </button>
    </div>

    <div class="card-refs">
      <div class="ref-group">
        <label>Seller</label>
        <span>${esc(item.sellerRef || '—')}</span>
      </div>
      <div class="ref-group">
        <label>Buyer</label>
        <span>${esc(item.buyerRef || '—')}</span>
      </div>
    </div>

    <div class="card-fin">
      <div class="fin-group">
        <label>Cost</label>
        <span class="fin-val">${formatAmount(item.sellersAmount, item.sellersCurrency || 'SGD')}</span>
      </div>
      <div class="fin-group">
        <label>SGD Margin</label>
        <span class="fin-val margin">${formatSGD(item.sgdMargin)}</span>
      </div>
    </div>
  </div>

  <div class="card-footer">
    <span class="card-time">${timeAgo(item.updatedAt || item.createdAt)}</span>
    <div class="card-actions">
      ${nextBtns[item.status]}
      <a href="add.html?id=${esc(item.id)}" class="btn btn-xs btn-ghost" title="Edit">
        <svg viewBox="0 0 20 20" fill="currentColor" width="13" height="13"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/></svg>
      </a>
      <button class="btn btn-xs btn-danger" onclick="confirmDel('${item.id}')" title="Delete">
        <svg viewBox="0 0 20 20" fill="currentColor" width="13" height="13"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>
      </button>
    </div>
  </div>
</div>`;
}

// ─── Status Actions ───────────────────────────────────────────────────────────
function setStatus(id, newStatus) {
  const item = getItem(id);
  if (!item) return;
  saveItem({ ...item, status: newStatus });
  const card = document.querySelector(`.item-card[data-id="${id}"]`);
  if (card) { card.outerHTML = renderCard(getItem(id)); }
  showToast(`Moved to ${cap(newStatus)}`, 'success');
  refreshNavBadge();
  if (typeof onStatsChange === 'function') onStatsChange();
}

function toggleNotify(id) {
  const item = getItem(id);
  if (!item) return;
  const next = !item.notifyOnChange;
  saveItem({ ...item, notifyOnChange: next });
  const btn = document.querySelector(`.item-card[data-id="${id}"] .notify-btn`);
  if (btn) {
    btn.classList.toggle('active', next);
    btn.title = next ? 'Notifications on' : 'Notifications off';
  }
  showToast(next ? 'Notifications enabled' : 'Notifications off', 'info');
}

function confirmDel(id) {
  const item = getItem(id);
  if (!item) return;
  showDialog(
    'Delete Item',
    `Delete <strong>${esc(item.name)}</strong>? This cannot be undone.`,
    () => {
      deleteItem(id);
      document.querySelector(`.item-card[data-id="${id}"]`)?.remove();
      showToast('Item deleted');
      if (typeof onStatsChange === 'function') onStatsChange();
    }
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2800);
}

// ─── Dialog ───────────────────────────────────────────────────────────────────
function showDialog(title, html, onOk) {
  const overlay = document.createElement('div');
  overlay.className = 'dialog-overlay';
  overlay.innerHTML = `
    <div class="dialog" role="dialog" aria-modal="true">
      <h3>${title}</h3>
      <p>${html}</p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" id="dlgNo">Cancel</button>
        <button class="btn btn-danger" id="dlgYes">Delete</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#dlgNo').onclick = () => overlay.remove();
  overlay.querySelector('#dlgYes').onclick = () => { overlay.remove(); onOk(); };
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
}

// ─── Seed Data ────────────────────────────────────────────────────────────────
function seedIfEmpty() {
  if (getItems().length > 0) return;
  const now = Date.now();
  const seeds = [
    { id: 'seed1', name: 'Nike Air Jordan 4 Retro "Black Cat"', status: 'sold', sellerRef: 'SELL-001', buyerRef: 'BUY-042', sellersAmount: 380, sellersCurrency: 'SGD', sgdMargin: 95, notifyOnChange: true, notes: 'Size US10, DS condition' },
    { id: 'seed2', name: 'Rolex Submariner Date 126610LN', status: 'available', sellerRef: 'SELL-007', buyerRef: '', sellersAmount: 14200, sellersCurrency: 'SGD', sgdMargin: 850, notifyOnChange: true, notes: 'Box & Papers, 2023 card' },
    { id: 'seed3', name: 'Supreme Box Logo Hoodie FW22', status: 'listed', sellerRef: 'SELL-003', buyerRef: '', sellersAmount: 420, sellersCurrency: 'SGD', sgdMargin: 130, notifyOnChange: false, notes: 'Size L, Black colourway' },
    { id: 'seed4', name: 'PlayStation 5 Disc Edition', status: 'listed', sellerRef: 'SELL-015', buyerRef: '', sellersAmount: 680, sellersCurrency: 'SGD', sgdMargin: 75, notifyOnChange: true, notes: 'Factory sealed' },
    { id: 'seed5', name: 'Chanel Classic Flap Medium', status: 'available', sellerRef: 'SELL-022', buyerRef: '', sellersAmount: 8500, sellersCurrency: 'SGD', sgdMargin: 620, notifyOnChange: true, notes: '22B, Black Caviar, GHW' },
  ].map((item, i) => {
    const t = new Date(now - (5 - i) * 86400000).toISOString();
    return { ...item, createdAt: t, updatedAt: t };
  });
  setItems(seeds);
}
