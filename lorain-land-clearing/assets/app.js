/* Accessible form validation + ARIA sync, acreage announcements and lead submission */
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
  const announce = (text) => {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => { announcer.textContent = text; }, 400);
  };

  const syncAria = (el, speak = false) => {
    if (!el.matches?.('input, select, textarea') || el.type === 'radio') return;
    const invalid = CSS.supports('selector(:user-invalid)') ? el.matches(':user-invalid') : !el.validity.valid;
    el.setAttribute('aria-invalid', String(invalid));
    el.classList.toggle('user-invalid-fallback', invalid);
    linkError(el, invalid);
    if (invalid && speak && el.dataset.error) {
      const err = document.getElementById(el.dataset.error);
      if (err) announce(err.textContent.trim());
    }
  };

  document.querySelectorAll('form.lead-form').forEach((form) => {
    form.addEventListener('blur', (e) => syncAria(e.target, true), true);
    form.addEventListener('input', (e) => {
      if (e.target.getAttribute('aria-invalid') === 'true') syncAria(e.target, false);
    });
    form.addEventListener('invalid', (e) => syncAria(e.target, false), true);

    // CSS reveals the recommended method and form; this tells screen reader users that it happened.
    form.addEventListener('change', (e) => {
      if (e.target.name !== 'acreage') return;
      const result = form.querySelector(`.result[data-for="${e.target.id}"]`);
      if (!result) return;
      const machine = result.querySelector('.result-machine').textContent.trim();
      const time = result.querySelector('.result-time').textContent.trim();
      announce(`${e.target.value}: ${machine}. ${time}. Quote form is open below.`);
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      form.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el)); // clears stale errors after autofill
      if (!form.checkValidity()) {
        form.querySelector('input:invalid, select:invalid, textarea:invalid')?.focus();
        return;
      }
      const btn = form.querySelector('button[type="submit"]');
      const status = form.querySelector('.form-status');
      const honey = form.querySelector('input[name="website_hp"]');
      if (honey && honey.value) return;

      const say = (kind, text) => {
        status.className = `form-status show ${kind}`;
        status.textContent = text;
      };

      const endpoint = form.getAttribute('action') || '';
      if (!endpoint || endpoint.includes('REPLACE_WITH_FORMSPREE_ID')) {
        // Preview build: never store or claim to have received a lead.
        say('info', 'Preview mode: this form is not connected yet, so nothing was sent or saved and no one will contact you.');
        return;
      }

      const origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Sending...';
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.page_url = window.location.href;
      payload.submitted_at = new Date().toISOString();

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Submission error');
        const picked = form.querySelector('input[name="acreage"]:checked');
        form.reset();
        if (picked) picked.checked = true; // keep the panel (and this message) open
        say('success', form.dataset.success);
      } catch (_) {
        say('info', 'That did not go through. Your details are still in the form, so try again or call us.');
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    });
  });
})();
