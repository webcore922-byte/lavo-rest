/* Dashboard: GET /stats and the latest 5 reservations from GET /reservations */
(async () => {
  const $ = (id) => document.getElementById(id), rows = $('rows');
  API.loadingRow(rows, 6);
  try {
    const [stats, res] = await Promise.all([API.get('/stats'), API.get('/reservations')]);
    $('s-menu').textContent = stats.menu_items;
    $('s-res').textContent = stats.reservations_today;
    $('s-guests').textContent = stats.guests_today;
    $('s-tables').textContent = stats.tables;
    rows.innerHTML = res.sort((a, b) => b.id - a.id).slice(0, 5).map((r) => `<tr><td>#${r.id}</td><td>${UI.esc(r.name)}</td><td>${LAVO.fmt(r.date)} · ${LAVO.hm(r.time)}</td><td>${r.guests}</td><td>Table ${r.table_number}</td><td>${UI.badge(r.status)}</td></tr>`).join('') || '<tr><td colspan="6">No reservations yet.</td></tr>';
  } catch (err) { API.failRow(rows, 6, err, () => location.reload()); }
})();
