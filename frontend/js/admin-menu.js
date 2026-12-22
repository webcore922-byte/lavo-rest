/* Admin menu items: GET, POST, PUT, PATCH availability and DELETE on /menu_items */
(() => {
  const body = document.getElementById('rows'), q = document.getElementById('q'), e = UI.esc;
  let items = [];
  const fields = (i) => `<label class="full">Name<input name="name" required value="${e(i.name || '')}"></label><label>Section<select name="section">${['Starters', 'Mains', 'Desserts', 'Drinks'].map((s) => `<option${s === i.section ? ' selected' : ''}>${s}</option>`).join('')}</select></label><label>Price ($)<input name="price" type="number" min="0" step="0.5" required value="${i.price ?? ''}"></label><label class="full">Image URL (optional)<input name="image_url" value="${e(i.image_url || '')}"></label><label class="check"><input class="inline-input" type="checkbox" name="available"${i.available !== false ? ' checked' : ''}> Available</label>`;

  function render() {
    const t = q.value.trim().toLowerCase();
    body.innerHTML = items.filter((i) => !t || (i.name + i.section).toLowerCase().includes(t)).map((i) => `<tr><td>${e(i.name)}</td><td>${i.section}</td><td>$${i.price}</td><td><label class="check"><input class="inline-input" type="checkbox" data-avail="${i.id}"${i.available ? ' checked' : ''}> ${i.available ? 'Available' : 'Out of stock'}</label></td><td><div class="acts"><button class="btn sm out" data-edit="${i.id}">Edit</button><button class="btn sm del" data-del="${i.id}">Delete</button></div></td></tr>`).join('') || '<tr><td colspan="5">No menu items found.</td></tr>';
  }
  async function load() { try { items = await API.get('/menu_items'); render(); } catch (err) { API.failRow(body, 5, err, load); } }

  // Add (no id) or edit (id): the edit form is filled from GET /menu_items/:id, then saved with PUT
  async function edit(id) {
    let cur = {};
    if (id) { try { cur = await API.get('/menu_items/' + id); } catch (err) { UI.toast(err.message, 'err'); return; } }
    const saved = await Admin.modal(id ? 'Edit menu item' : 'Add menu item', fields(cur), 'Save', (v) => {
      const data = { name: v.name.trim(), section: v.section, price: +v.price, image_url: v.image_url.trim() || null, available: !!v.available };
      return id ? API.put('/menu_items/' + id, data) : API.post('/menu_items', data);
    });
    if (saved) { await load(); UI.toast(id ? 'Menu item updated.' : 'Menu item added.'); }
  }

  document.getElementById('add').onclick = () => edit();
  q.addEventListener('input', render);
  body.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.edit) edit(+b.dataset.edit);
    if (b.dataset.del) {
      const i = items.find((x) => x.id === +b.dataset.del);
      if (!(await Admin.confirm('Delete this item?', `“${e(i.name)}” will be removed from the menu. This cannot be undone.`))) return;
      try { await API.del('/menu_items/' + i.id); await load(); UI.toast('Menu item deleted.'); } catch (err) { UI.toast(err.message, 'err'); }
    }
  });
  // The switch marks an item available / out of stock (PATCH)
  body.addEventListener('change', async (ev) => {
    const id = ev.target.dataset.avail; if (!id) return;
    try { const i = await API.patch(`/menu_items/${id}/availability`, { available: ev.target.checked }); await load(); UI.toast(`“${i.name}” is now ${i.available ? 'available' : 'out of stock'}.`); }
    catch (err) { UI.toast(err.message, 'err'); load(); }
  });
  API.loadingRow(body, 5); load();
})();
