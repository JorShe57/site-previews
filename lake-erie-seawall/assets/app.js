/* Interactive Seawall Cost Estimator + Modern Web Guidance Accessible Validation */
(() => {
  // 1. Seawall linear-foot estimator
  const lenEl = document.getElementById('est-feet');
  const wallEl = document.getElementById('est-wall');
  const expEl = document.getElementById('est-exp');
  if (lenEl && wallEl && expEl) {
    const rates = {
      armor:   { low: 420, high: 880, name: 'Armor Stone Revetment', life: '30–50+ years', permit: 'ODNR + USACE Regional/Joint Permit' },
      steel:   { low: 650, high: 1320, name: 'Steel Sheet Piling + Cap', life: '35–50+ years', permit: 'USACE Buffalo District + ODNR' },
      repair:  { low: 140, high: 360, name: 'Tie-Back & Void Stabilization', life: '+10–25 yrs added', permit: 'Often Maintenance / Fast-Track' },
      break:   { low: 850, high: 1650, name: 'Offshore Limestone Breakwall', life: '40+ years', permit: 'Full Joint ODNR / USACE / Engineer' }
    };
    const mult = { calm: 0.9, moderate: 1.0, high: 1.22 };
    const fmt = (n) => '$' + Math.round(n / 100) * 100;
    const fmtComma = (n) => '$' + (Math.round(n / 100) * 100).toLocaleString('en-US');

    const update = () => {
      const ft = Number(lenEl.value);
      const r = rates[wallEl.value] || rates.armor;
      const m = mult[expEl.value] || 1.0;
      document.getElementById('est-feet-val').textContent = ft + ' linear ft';
      const lo = Math.max(3500, ft * r.low * m);
      const hi = Math.max(6500, ft * r.high * m);
      document.getElementById('est-range').textContent = fmtComma(lo) + ' – ' + fmtComma(hi);
      document.getElementById('est-life').textContent = r.life;
      document.getElementById('est-permit').textContent = r.permit;
      document.getElementById('est-note').textContent =
        expEl.value === 'high'
          ? 'Exposed open-lake fetch requires heavier 3–5 ton limestone toe stone or barge mobilization.'
          : 'Estimated installed range for Lake Erie Ohio shoreline (includes materials & standard crew mobilization).';
    };
    [lenEl, wallEl, expEl].forEach((el) => el.addEventListener('input', update));
    update();
  }

  // 2. Accessible post-interaction validation & ARIA sync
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

  const syncAria = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea') || el.type === 'radio') return;
    const bad = CSS.supports('selector(:user-invalid)') ? el.matches(':user-invalid') : !el.validity.valid;
    el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    el.classList.toggle('user-invalid-fallback', bad);
    linkError(el, bad);
    if (bad && announce && el.dataset.error) {
      const err = document.getElementById(el.dataset.error);
      if (err) setTimeout(() => { announcer.textContent = err.textContent.trim(); }, 350);
    }
  };

  document.querySelectorAll('form.lead-form').forEach((form) => {
    form.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.type !== 'hidden' && el.type !== 'radio') el.setAttribute('aria-invalid', 'false');
    });
    form.addEventListener('blur', (e) => syncAria(e.target, true), true);
    form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') syncAria(e.target, false); });
    form.addEventListener('invalid', (e) => syncAria(e.target, false), true);

    form.addEventListener('submit', async (e) => {
      if (!form.checkValidity()) {
        e.preventDefault();
        const first = form.querySelector(':invalid');
        if (first) first.focus();
        return;
      }
      e.preventDefault();
      const honey = form.querySelector('input[name="website_hp"]');
      if (honey && honey.value) return;
      const btn = form.querySelector('button[type="submit"]');
      const status = form.querySelector('.form-status');
      const orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Sending Inspection Request...';
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.page_url = window.location.href;
      payload.submitted_at = new Date().toISOString();
      const endpoint = form.getAttribute('action') || '';
      try {
        if (endpoint && !endpoint.includes('REPLACE_WITH_FORMSPREE_ID')) {
          const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) });
          if (!res.ok) throw new Error('err');
        } else {
          const list = JSON.parse(localStorage.getItem('le_seawall_leads') || '[]');
          list.push(payload);
          localStorage.setItem('le_seawall_leads', JSON.stringify(list));
        }
        status.className = 'form-status show';
        status.textContent = 'Request received. A Lake Erie marine construction specialist will follow up to schedule your shoreline assessment.';
        form.reset();
      } catch (_) {
        status.className = 'form-status show';
        status.textContent = 'Please call directly so we can review your shoreline project immediately.';
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  });
})();
