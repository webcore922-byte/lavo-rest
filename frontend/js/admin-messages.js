/* Admin messages: GET /messages, PATCH is_read, DELETE */
(() => {
  const body = document.getElementById('rows'), e = UI.esc;
  let list = [];
  const render = () => {
    body.innerHTML = list.map((m) => `<tr><td>${m.is_read ? e(m.name) : '<strong>' + e(m.name) + '</strong>'}</td><td>${e(m.email)}</td><td>${e(m.message.slice(0, 50))}${m.message.length > 50 ? '…' : ''}</td><td>${LAVO.fmt(m.created_at)}</td><td>${UI.badge(m.is_read ? 'Read' : 'Unread')}</td><td><div class="acts"><button class="btn sm out" data-view="${m.id}">View</button>${m.is_read ? '' : `<button class="btn sm out" data-read="${m.id}">Mark as read</button>`}<button class="btn sm del" data-del="${m.id}">Delete</button></div></td></tr>`).join('') || '<tr><td colspan="6">No messages.</td></tr>';
  };
  async function load() { try { list = await API.get('/messages'); render(); } catch (err) { API.failRow(body, 6, err, load); } }
  async function markRead(m) { try { await API.patch('/messages/' + m.id, { is_read: true }); await load(); UI.toast('Marked as read.'); } catch (err) { UI.toast(err.message, 'err'); } }
  async function del(m) {
    if (!(await Admin.confirm('Delete message?', `The message from ${e(m.name)} will be permanently deleted.`))) return;
    try { await API.del('/messages/' + m.id); await load(); UI.toast('Message deleted.'); } catch (err) { UI.toast(err.message, 'err'); }
  }

  body.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    const m = list.find((x) => x.id === +(b.dataset.view || b.dataset.read || b.dataset.del));
    if (b.dataset.read) markRead(m);
    if (b.dataset.del) del(m);
    if (b.dataset.view) {
      const btns = [['Close', 'close']];
      if (!m.is_read) btns.push(['Mark as read', 'read']);
      btns.push(['Delete', 'del', 'del']);
      const r = await Admin.choice(`Message from ${e(m.name)}`, `<p>${e(m.email)} · ${LAVO.fmt(m.created_at)}</p><p>${e(m.message)}</p>`, btns);
      if (r === 'read') markRead(m); if (r === 'del') del(m);
    }
  });
  API.loadingRow(body, 6); load();
})();
