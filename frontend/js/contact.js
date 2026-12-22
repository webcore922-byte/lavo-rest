/* Contact form: POST /messages */
(() => {
  const f = document.getElementById('contact-form'), msg = document.getElementById('form-msg'), E = f.elements;
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!UI.validate(f)) { UI.msg(msg, 'Please fix the highlighted fields and try again.', 'err'); return; }
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      await API.post('/messages', { name: E.name.value.trim(), email: E.email.value.trim(), message: E.message.value.trim() });
      UI.msg(msg, 'Thank you! Your message was sent. We will reply soon.');
      f.reset();
    } catch (err) {
      API.showErrors(f, err);
      UI.msg(msg, UI.esc(err.message), 'err');
    } finally { btn.disabled = false; }
  });
})();
