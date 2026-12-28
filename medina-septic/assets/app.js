/* Interactive Medina County Septic Estimator + Accessible Form Validation */
(() => {
  const svcEl = document.getElementById('m-svc');
  const sysEl = document.getElementById('m-sys');
  const pplEl = document.getElementById('m-ppl');
  if (svcEl && sysEl && pplEl) {
    const update = () => {
      const s = svcEl.value, sys = sysEl.value, ppl = Number(pplEl.value);
      let range = '$385 – $650', time = '2–4 days (same-day emergency)', tip = '';
      if (s === 'pump') {
        range = sys === 'aerobic' ? '$425 – $695' : '$385 – $625';
        tip = ppl >= 5 ? 'With 5+ people, pump every 2 years to protect your leach field.' : 'Standard Medina County schedule: pump every 3 years and rinse the effluent filter.';
      } else if (s === 'inspect') {
        range = '$375 – $750'; time = '48–72 hours for real estate closings';
        tip = 'Includes tank lid opening, baffle check, aerator/pump test, and lender-ready report.';
      } else if (s === 'alarm') {
        range = '$350 – $1,450'; time = 'Same-day / next-day dispatch';
        tip = 'Silence the alarm buzzer, leave the breaker ON, and pause laundry until the tech checks the float/pump.';
      } else if (s === 'replace') {
        range = sys === 'mound' || sys === 'aerobic' ? '$18,000 – $28,000+' : '$12,000 – $18,500';
        time = '2–6 weeks (soil evaluation + Medina County Health permit)';
        tip = 'Medina County clay slopes frequently require engineered sand mounds or aerobic pretreatment.';
      }
      document.getElementById('m-ppl-val').textContent = ppl + (ppl === 1 ? ' person' : ' people');
      document.getElementById('m-range').textContent = range;
      document.getElementById('m-time').textContent = time;
      document.getElementById('m-tip').textContent = tip;
    };
    [svcEl, sysEl, pplEl].forEach((el) => el.addEventListener('input', update));
    update();
  }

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
      btn.textContent = 'Sending Request...';
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.page_url = window.location.href;
      payload.submitted_at = new Date().toISOString();
      const endpoint = form.getAttribute('action') || '';
      try {
        if (endpoint && !endpoint.includes('REPLACE_WITH_FORMSPREE_ID')) {
          const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) });
          if (!res.ok) throw new Error('err');
        } else {
          const list = JSON.parse(localStorage.getItem('medina_septic_leads') || '[]');
          list.push(payload);
          localStorage.setItem('medina_septic_leads', JSON.stringify(list));
        }
        status.className = 'form-status show';
        status.textContent = 'Request received. A county-registered Medina County septic specialist will call you shortly.';
        form.reset();
      } catch (_) {
        status.className = 'form-status show';
        status.textContent = 'Unable to send automatically — please call directly for same-day local scheduling.';
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  });
})();
