/* Accessible validation (ARIA kept in sync with :user-invalid) + lead submission */
(() => {
  const FIELDS = 'input, select, textarea';

  const setInvalid = (el, invalid) => {
    el.setAttribute('aria-invalid', String(invalid));
    el.classList.toggle('user-invalid-fallback', invalid);
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
    if (invalid) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);
  let announceTimer;

  document.querySelectorAll('form.lead-form').forEach((form) => {
    const fields = [...form.querySelectorAll(FIELDS)].filter((el) => el.type !== 'hidden' && el.name !== 'website_hp');
    const edited = new Set();
    fields.forEach((el) => el.setAttribute('aria-invalid', 'false'));

    form.addEventListener('input', (e) => {
      edited.add(e.target);
      if (e.target.getAttribute('aria-invalid') === 'true') setInvalid(e.target, !e.target.validity.valid);
    });

    form.addEventListener('focusout', (e) => {
      const el = e.target;
      if (!fields.includes(el) || !edited.has(el)) return;
      const invalid = !el.validity.valid;
      setInvalid(el, invalid);
      const err = invalid && document.getElementById(el.dataset.error);
      if (err) {
        clearTimeout(announceTimer);
        announceTimer = setTimeout(() => { announcer.textContent = err.textContent.trim(); }, 400);
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      fields.forEach((el) => setInvalid(el, !el.validity.valid));
      const firstInvalid = fields.find((el) => !el.validity.valid);
      if (firstInvalid) { firstInvalid.focus(); return; }
      if (form.elements.website_hp?.value) return;

      const btn = form.querySelector('button[type="submit"]');
      const status = form.querySelector('.form-status');
      const show = (text) => { status.className = 'form-status show'; status.textContent = text; };
      const phone = form.dataset.phone;
      const endpoint = form.getAttribute('action') || '';

      // Never tell someone their request was received when it went nowhere.
      if (!endpoint || endpoint.includes('REPLACE_WITH')) {
        show(`Online requests aren't switched on yet, so nothing was sent. Please call ${phone}.`);
        return;
      }

      const origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Sending...';
      const payload = Object.fromEntries(new FormData(form).entries());
      delete payload.website_hp;
      payload.page_url = window.location.href;
      payload.submitted_at = new Date().toISOString();

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Submission error');
        form.reset();
        edited.clear();
        fields.forEach((el) => setInvalid(el, false));
        show(form.dataset.success);
      } catch (_) {
        show(`That didn't send. Please call ${phone} instead.`);
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    });
  });

  // Links such as #pump-out open the matching triage panel.
  const openFromHash = () => {
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (target && target.matches('details')) target.open = true;
  };
  window.addEventListener('hashchange', openFromHash);
  openFromHash();
})();
