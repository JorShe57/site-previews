/* Accessible form validation + ARIA sync (Modern Web Guidance) & graceful lead submission */
(() => {
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);
  let announceTimer;

  const syncAria = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    const invalid = CSS.supports('selector(:user-invalid)') ? el.matches(':user-invalid') : !el.validity.valid;
    if (invalid) {
      el.setAttribute('aria-invalid', 'true');
      el.classList.add('user-invalid-fallback');
      linkError(el, true);
      if (announce && el.dataset.error) {
        const err = document.getElementById(el.dataset.error);
        if (err) {
          clearTimeout(announceTimer);
          announceTimer = setTimeout(() => { announcer.textContent = err.textContent.trim(); }, 400);
        }
      }
    } else {
      el.setAttribute('aria-invalid', 'false');
      el.classList.remove('user-invalid-fallback');
      linkError(el, false);
    }
  };

  document.querySelectorAll('form.lead-form').forEach((form) => {
    form.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.type !== 'hidden' && el.type !== 'radio') el.setAttribute('aria-invalid', 'false');
    });

    form.addEventListener('blur', (e) => syncAria(e.target, true), true);
    form.addEventListener('input', (e) => {
      if (e.target.getAttribute('aria-invalid') === 'true') syncAria(e.target, false);
    });
    form.addEventListener('invalid', (e) => syncAria(e.target, false), true);

    form.addEventListener('submit', async (e) => {
      if (!form.checkValidity()) {
        e.preventDefault();
        const firstInvalid = form.querySelector(':invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      const status = form.querySelector('.form-status');
      const honey = form.querySelector('input[name="website_hp"]');
      if (honey && honey.value) return;

      const origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Sending Request...';

      const endpoint = form.getAttribute('action') || '';
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.page_url = window.location.href;
      payload.submitted_at = new Date().toISOString();

      try {
        if (endpoint && !endpoint.includes('REPLACE_WITH_FORMSPREE_ID')) {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!res.ok) throw new Error('Submission error');
          status.className = 'form-status show success';
          status.textContent = 'Request received! A local Lorain County land clearing specialist will reach out shortly.';
          form.reset();
        } else {
          // Safe local preview / pre-Formspree fallback
          const saved = JSON.parse(localStorage.getItem('lc_leads_preview') || '[]');
          saved.push(payload);
          localStorage.setItem('lc_leads_preview', JSON.stringify(saved));
          status.className = 'form-status show info';
          status.textContent = 'Quote details captured! For immediate dispatch, call us directly or configure Formspree in site-config.json.';
          form.reset();
        }
      } catch (_) {
        status.className = 'form-status show info';
        status.textContent = 'We could not send automatically—please call us directly so we can quote your property today.';
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    });
  });
})();
