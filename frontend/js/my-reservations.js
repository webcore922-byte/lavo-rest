/* My reservations: GET /reservations?search=..., cancel with PATCH /reservations/:id/status */
(() => {
  const f = document.getElementById('lookup'), body = document.getElementById('res-body'), cap = document.getElementById('res-count'),
    msg = document.getElementById('res-msg'), dlg = document.getElementById('cancel');
  let pending = null;
  f.elements.search.value = localStorage.getItem('lavo_last_phone') || '';

  // A reservation can be cancelled while it is still "reserved" and more than 2 hours away
  function action(r) {
    if (r.status !== 'reserved') return '—';
    const ms = new Date(`${r.date}T${r.time}`) - Date.now();
    return ms < 0 ? '—' : ms < 72e5 ? '<span>Call us to cancel</span>' : `<button class="btn sm del" data-cancel="${r.id}">Cancel reservation</button>`;
  }

  async function load(keepMsg) {
    try {
      const list = await API.get('/reservations', { search: f.elements.search.value.trim() });
      cap.textContent = `${list.length} RESERVATION${list.length === 1 ? '' : 'S'} FOUND`;
      body.innerHTML = list.map((r) => `<tr><td>#${r.id}</td><td>${UI.esc(r.name)}</td><td>${LAVO.fmt(r.date)} · ${LAVO.hm(r.time)}</td><td>${r.guests}</td><td>Table ${r.table_number}</td><td>${UI.badge(r.status)}</td><td>${action(r)}</td></tr>`).join('');
      if (!list.length) UI.msg(msg, 'No reservations found. Try the phone number you booked with.', 'err'); else if (!keepMsg) msg.hidden = true;
    } catch (err) {
      body.innerHTML = ''; cap.textContent = '';
      UI.msg(msg, UI.esc(err.message), 'err');
    }
  }

  f.addEventListener('submit', (e) => { e.preventDefault(); if (UI.validate(f)) load(); });
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cancel]'); if (!b) return;
    pending = b.dataset.cancel; dlg.returnValue = ''; dlg.showModal();
  });
  dlg.addEventListener('close', async () => {
    if (dlg.returnValue !== 'yes' || !pending) return;
    const id = pending; pending = null;
    try {
      await API.patch(`/reservations/${id}/status`, { status: 'cancelled' });
      await load(true);
      UI.msg(msg, `Reservation <strong>#${id}</strong> was cancelled.`);
    } catch (err) { UI.msg(msg, UI.esc(err.message), 'err'); }
  });
  if (f.elements.search.value) load();
})();
