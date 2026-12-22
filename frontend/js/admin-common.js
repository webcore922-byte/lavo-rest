/* Admin dialogs. modal() keeps the dialog open and shows the server's error if saving fails. */
window.Admin = {
  // save(values) is async and calls the API. Resolves true when saved, false when cancelled.
  modal(title, body, ok, save) {
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      let saved = false;
      d.innerHTML = `<h2>${title}</h2><form novalidate>${body}<p class="msg err" role="alert" hidden></p><button type="button" class="btn out" data-x>Cancel</button><button class="btn">${ok}</button></form>`;
      document.body.append(d);
      const f = d.querySelector('form'), err = d.querySelector('.msg'), submit = f.querySelector('button:not([data-x])');
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!UI.validate(f)) return;
        submit.disabled = true; err.hidden = true;
        try { await save(Object.fromEntries(new FormData(f))); saved = true; d.close(); }
        catch (x) { UI.msg(err, UI.esc(x.message), 'err'); API.showErrors(f, x); submit.disabled = false; }
      });
      d.querySelector('[data-x]').onclick = () => d.close();
      d.addEventListener('close', () => { resolve(saved); d.remove(); });
      d.showModal();
    });
  },
  choice(title, html, btns) {
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.innerHTML = `<h2>${title}</h2>${html}<form method="dialog">${btns.map(([l, v, c]) => `<button class="btn ${c || 'out'}" value="${v}">${l}</button>`).join('')}</form>`;
      document.body.append(d);
      d.addEventListener('close', () => { resolve(d.returnValue); d.remove(); });
      d.showModal();
    });
  },
  confirm(title, text, ok = 'Delete') {
    return this.choice(title, `<p>${text}</p>`, [['Cancel', 'no'], [ok, 'yes', 'del']]).then((v) => v === 'yes');
  },
};
