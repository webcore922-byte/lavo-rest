/* Admin tables: /tables CRUD */
(() => {
  const body = document.getElementById('rows'), e = UI.esc;
  let tables = [];
  const fields = (t) => `<label>Table number<input name="number" type="number" min="1" required value="${t.number || ''}"></label><label>Seats<input name="seats" type="number" min="1" max="50" required value="${t.seats || ''}"></label>`;
  const render = () => {
    body.innerHTML = tables.map((t) => `<tr><td>Table ${t.number}</td><td>${t.seats}</td><td><div class="acts"><button class="btn sm out" data-edit="${t.id}">Edit</button><button class="btn sm del" data-del="${t.id}">Delete</button></div></td></tr>`).join('') || '<tr><td colspan="3">No tables yet.</td></tr>';
  };
  async function load() { try { tables = await API.get('/tables'); render(); } catch (err) { API.failRow(body, 3, err, load); } }

  async function edit(id) {
    const cur = tables.find((x) => x.id === id) || {};
    const saved = await Admin.modal(id ? 'Edit table' : 'Add table', fields(cur), 'Save', (v) => {
      const data = { number: +v.number, seats: +v.seats };
      return id ? API.put('/tables/' + id, data) : API.post('/tables', data);
    });
    if (saved) { await load(); UI.toast(id ? 'Table updated.' : 'Table added.'); }
  }

  document.getElementById('add').onclick = () => edit();
  body.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.edit) edit(+b.dataset.edit);
    if (b.dataset.del) {
      const t = tables.find((x) => x.id === +b.dataset.del);
      if (!(await Admin.confirm('Delete this table?', `Table ${t.number} will be removed. Tables that have reservations cannot be deleted.`))) return;
      try { await API.del('/tables/' + t.id); await load(); UI.toast('Table deleted.'); } catch (err) { UI.toast(err.message, 'err'); }
    }
  });
  API.loadingRow(body, 3); load();
})();
