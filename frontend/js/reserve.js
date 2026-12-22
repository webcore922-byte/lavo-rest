/* Reservation form: validation, table picker (GET /tables + GET /tables/available), POST /reservations */
(() => {
  const f = document.getElementById('reserve-form'), box = document.getElementById('table-options'), hint = document.getElementById('table-hint'),
    sum = document.getElementById('summary'), msg = document.getElementById('form-msg'), picked = document.getElementById('picked-item'), E = f.elements;
  let allTables = null, seq = 0;
  E.date.min = LAVO.today();

  // Coming from a dish page (?item=ID): show which dish was selected
  const itemId = new URLSearchParams(location.search).get('item');
  if (itemId) API.get('/menu_items/' + itemId).then((i) => UI.msg(picked, `Selected dish: <strong>${UI.esc(i.name)}</strong>. Choose your table below.`, 'info')).catch(() => {});

  const state = () => ({ date: E.date.value, time: E.time.value, guests: +E.guests.value });
  const chosen = () => f.querySelector('[name=table]:checked');

  // Show every table; the ones that are taken, or too small, are disabled
  async function render() {
    const mine = ++seq, s = state(), ready = s.date && s.time, keep = chosen() && chosen().value;
    try {
      allTables = allTables || await API.get('/tables');
      const free = ready ? new Set((await API.get('/tables/available', s)).map((t) => t.id)) : null;
      if (mine !== seq) return;
      let count = 0;
      box.innerHTML = allTables.map((t) => {
        const why = !ready ? '' : free.has(t.id) ? '' : t.seats < s.guests ? 'too small' : 'reserved';
        if (ready && !why) count++;
        const off = !ready || why;
        return `<label class="table-option"><input class="inline-input" type="radio" name="table" value="${t.id}" data-label="Table ${t.number}"${off ? ' disabled' : ''}${!off && String(t.id) === keep ? ' checked' : ''}> Table ${t.number} · ${t.seats} seats${why ? ' (' + why + ')' : ''}</label>`;
      }).join('');
      hint.className = 'full' + (ready && !count ? ' field-error' : '');
      hint.textContent = !ready ? 'Choose a date and time to see the free tables.'
        : count ? `${count} table${count > 1 ? 's' : ''} free for your party.` : 'No tables are free at that time. Try another time or date.';
      summary();
    } catch (err) { hint.className = 'full field-error'; hint.textContent = err.message; box.innerHTML = ''; }
  }

  function summary() {
    const s = state(), t = chosen();
    if (!(s.date && s.time && t)) { sum.hidden = true; return; }
    UI.msg(sum, `${LAVO.fmt(s.date)} · ${s.time} · ${s.guests} guests · ${UI.esc(t.dataset.label)}`, 'info');
  }

  ['date', 'time', 'guests'].forEach((n) => E[n].addEventListener('change', render));
  box.addEventListener('change', summary);

  f.addEventListener('submit', async (e) => {
    e.preventDefault(); msg.hidden = true;
    const valid = UI.validate(f), t = chosen();
    if (!t) { hint.className = 'full field-error'; hint.textContent = 'Please choose an available table.'; }
    if (!valid || !t) { UI.msg(msg, 'Please fix the highlighted fields and try again.', 'err'); return; }

    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      const r = await API.post('/reservations', { table_id: +t.value, name: E.name.value.trim(), phone: E.phone.value.trim(), ...state() });
      localStorage.setItem('lavo_last_phone', r.phone); // remembered only to pre-fill "My reservations"
      UI.msg(msg, `Thank you! Reservation <strong>#${r.id}</strong> for ${LAVO.fmt(r.date)} at ${LAVO.hm(r.time)} (Table ${r.table_number}) is saved. See it in <a href="my-reservations.html"><u>My reservations</u></a>.`);
      f.reset(); await render();
      msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      API.showErrors(f, err);
      UI.msg(msg, UI.esc(err.message), 'err');
      if (err.status === 409) render(); // someone took the table: refresh the list
    } finally { btn.disabled = false; }
  });
  render();
})();
