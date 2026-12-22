/* API client: every page talks to the Express backend through these helpers. */
(function () {
  const BASE = ''; // the pages and the API run on the same server, so addresses are short, e.g. /menu_items

  async function request(method, path, body) {
    let res;
    try {
      res = await fetch(BASE + path, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      const err = new Error('Cannot reach the server. Please make sure the backend is running.');
      err.network = true;
      throw err;
    }
    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error((data && data.error && data.error.message) || `Request failed (${res.status})`);
      err.status = res.status;
      err.details = (data && data.error && Array.isArray(data.error.details) && data.error.details) || [];
      throw err;
    }
    return data;
  }

  const query = (o) => {
    const p = new URLSearchParams();
    Object.entries(o || {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, v); });
    return p.toString() ? '?' + p : '';
  };

  window.API = {
    BASE,
    get: (path, params) => request('GET', path + query(params)),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body) => request('PATCH', path, body),
    del: (path) => request('DELETE', path),

    // Show server-side field errors under the matching form inputs.
    showErrors(form, err) {
      (err.details || []).forEach((d) => {
        const input = form.elements[d.field];
        if (input && input.setAttribute) UI.setErr(input, d.message);
      });
    },
    // Replace a table body with an error row and a Retry button.
    failRow(body, cols, err, retry) {
      body.innerHTML = `<tr><td colspan="${cols}">${UI.esc(err.message)} <button class="btn sm out" data-retry>Retry</button></td></tr>`;
      body.querySelector('[data-retry]').onclick = retry;
    },
    loadingRow(body, cols) { body.innerHTML = `<tr><td colspan="${cols}">Loading…</td></tr>`; },
  };

  window.LAVO = {
    today: () => new Date().toLocaleDateString('en-CA'),
    fmt: (d) => new Date(String(d).slice(0, 10) + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
    hm: (t) => String(t).slice(0, 5),
  };
})();
