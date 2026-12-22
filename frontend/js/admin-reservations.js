/* Admin reservations: GET with filters, PATCH status, DELETE */
(() => {
  const body = document.getElementById('rows'), q = document.getElementById('q'), sf = document.getElementById('status-filter');
  const STATUSES = ['reserved', 'seated', 'cancelled'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  let list = [];

  function render() {
    const t = q.value.trim().toLowerCase();
    const rows = list.filter((r) => !t || `#${r.id} ${r.name} ${r.phone}`.toLowerCase().includes(t));
    const todayStr = LAVO.today();
    body.innerHTML = rows.map((r) => `<tr><td>#${r.id}</td><td>${UI.esc(r.name)}</td><td>${UI.esc(r.phone)}</td><td>${LAVO.fmt(r.date)}${r.date === todayStr ? ' <span class="badge w">Today</span>' : ''} · ${LAVO.hm(r.time)}</td><td>${r.guests}</td><td>Table ${r.table_number}</td><td><select data-status="${r.id}" aria-label="Status of reservation ${r.id}">${STATUSES.map((o) => `<option value="${o}"${o === r.status ? ' selected' : ''}>${cap(o)}</option>`).join('')}</select></td><td><button class="btn sm del" data-del="${r.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="8">No reservations match.</td></tr>';
  }
  async function load() {
    try {
      list = await API.get('/reservations', { status: sf.value });
      list.sort((a, b) => (b.date === LAVO.today()) - (a.date === LAVO.today())); // today's reservations first
      render();
    } catch (err) { API.failRow(body, 8, err, load); }
  }

  q.addEventListener('input', render);
  sf.addEventListener('change', load);
  body.addEventListener('change', async (ev) => {
    const id = ev.target.dataset.status; if (!id) return;
    try { const r = await API.patch(`/reservations/${id}/status`, { status: ev.target.value }); await load(); UI.toast(`Reservation #${r.id} is now ${r.status}.`); }
    catch (err) { UI.toast(err.message, 'err'); load(); } // e.g. the table was booked by someone else meanwhile
  });
  body.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-del]'); if (!b) return;
    if (!(await Admin.confirm('Delete reservation?', `Reservation #${b.dataset.del} will be permanently removed.`))) return;
    try { await API.del('/reservations/' + b.dataset.del); await load(); UI.toast('Reservation deleted.'); } catch (err) { UI.toast(err.message, 'err'); }
  });
  API.loadingRow(body, 8); load();
})();
