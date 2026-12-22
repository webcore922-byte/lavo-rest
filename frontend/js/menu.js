/* Menu page: dishes, search and filters all come from GET /menu_items */
(() => {
  const f = document.getElementById('menu-filter'), list = document.getElementById('menu-list'), note = document.getElementById('menu-empty');
  const E = f.elements;
  let timer, seq = 0;

  function render(items) {
    list.innerHTML = ['Starters', 'Mains', 'Desserts', 'Drinks'].map((s) => {
      const group = items.filter((i) => i.section === s);
      return group.length ? `<section id="${s.toLowerCase()}" class="sec-tight"><div class="wrap"><h2>${s}</h2><br><div class="grid">${group.map((i) => UI.menuCard(i)).join('')}</div></div></section>` : '';
    }).join('');
  }

  async function load() {
    const mine = ++seq, p = E.price.selectedIndex;
    const params = {
      search: E.q.value.trim(),
      section: E.section.selectedIndex ? E.section.value : '',
      minPrice: { 2: 20, 3: 40.01 }[p], maxPrice: { 1: 19.99, 2: 40 }[p],
    };
    try {
      const items = await API.get('/menu_items', params);
      if (mine !== seq) return; // a newer search is already running
      render(items);
      if (items.length) note.hidden = true; else UI.msg(note, 'No dishes match your search. Try different filters.', 'err');
    } catch (err) {
      if (mine !== seq) return;
      list.innerHTML = '';
      UI.msg(note, UI.esc(err.message), 'err');
    }
  }

  f.addEventListener('submit', (e) => { e.preventDefault(); load(); });
  f.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 250); });
  f.addEventListener('change', load);
  load();
})();
