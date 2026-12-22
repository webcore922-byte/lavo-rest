/* Home page: the latest 3 dishes from GET /menu_items?latest=3 */
(async () => {
  const box = document.getElementById('latest'), msg = document.getElementById('latest-msg');
  try {
    const items = await API.get('/menu_items', { latest: 3 });
    box.innerHTML = items.map((i) => UI.menuCard(i)).join('');
    if (!items.length) UI.msg(msg, 'No dishes yet.', 'info');
  } catch (err) { UI.msg(msg, UI.esc(err.message), 'err'); }
})();
