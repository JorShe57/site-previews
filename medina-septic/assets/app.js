/* Pump-out estimator + accessible form validation */
(() => {
  const DATA = {"years": {"1000": [12.4, 5.9, 3.7, 2.6, 2.0, 1.5, 1.2, 1.0], "1250": [15.6, 7.5, 4.8, 3.4, 2.6, 2.0, 1.7, 1.4], "1500": [18.9, 9.1, 5.9, 4.2, 3.3, 2.6, 2.1, 1.7]}, "pump": [385, 675], "dig": [75, 175], "digText": "$75–$175", "riserText": "$250–$450"};
  const PHONE = '(330) 555-0163';

  const people = document.getElementById('e-people');
  const tank = document.getElementById('e-tank');
  const lids = document.getElementById('e-lids');
  if (people && tank && lids) {
    const $ = (id) => document.getElementById(id);
    const money = (n) => '$' + (Math.round(n / 5) * 5).toLocaleString('en-US');
    const span = (lo, hi) => money(lo) + '–' + money(hi);
    let timer;
    const update = (announce) => {
      const n = Number(people.value);
      const years = DATA.years[tank.value][n - 1];
      const buried = lids.value === 'buried';
      const lo = DATA.pump[0] + (buried ? DATA.dig[0] : 0);
      const hi = DATA.pump[1] + (buried ? DATA.dig[1] : 0);
      const who = n === 8 ? '8 or more people' : n + (n === 1 ? ' person' : ' people');
      const often = years === 1 ? 'Pump about every year' : 'Pump about every ' + years.toFixed(1).replace('.0', '') + ' years';
      $('e-people-out').textContent = who;
      people.setAttribute('aria-valuetext', who);
      $('e-often').textContent = often;
      $('e-visit').textContent = span(lo, hi);
      $('e-three').textContent = span(lo * 3 / years, hi * 3 / years);
      $('e-year').textContent = span(lo / years, hi / years);
      $('e-tip').textContent = buried
        ? 'Digging is ' + DATA.digText + ' of each visit. Risers cost ' + DATA.riserText + ' once and end that charge.'
        : years > 3
          ? 'Even with a long gap between pump-outs, have the tank checked every 3 years.'
          : 'Heavy garbage disposal use fills the tank faster, so plan on pumping sooner.';
      if (announce) {
        clearTimeout(timer);
        timer = setTimeout(() => {
          $('e-live').textContent = often + '. ' + $('e-three').textContent + ' over 3 years, or ' + $('e-year').textContent + ' a year.';
        }, 500);
      }
    };
    [people, tank, lids].forEach((el) => el.addEventListener('input', () => update(true)));
    update(false);
  }

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };
  const nativeUserInvalid = CSS.supports('selector(:user-invalid)');
  const syncAria = (el) => {
    if (!el.matches?.('input, select') || !el.dataset.error) return;
    const bad = nativeUserInvalid ? el.matches(':user-invalid') : !el.validity.valid;
    el.setAttribute('aria-invalid', String(bad));
    if (!nativeUserInvalid) el.classList.toggle('user-invalid-fallback', bad);
    linkError(el, bad);
  };

  document.querySelectorAll('form.lead-form').forEach((form) => {
    form.addEventListener('blur', (e) => syncAria(e.target), true);
    form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') syncAria(e.target); });
    form.addEventListener('invalid', (e) => syncAria(e.target), true);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.querySelector(':invalid')?.focus();
        return;
      }
      if (form.elements.website_hp?.value) return;
      const btn = form.querySelector('button[type="submit"]');
      const status = form.querySelector('.form-status');
      const label = btn.textContent;
      const endpoint = form.getAttribute('action') || '';
      const say = (text, failed) => { status.classList.toggle('failed', failed); status.textContent = text; };
      say('', false);
      btn.disabled = true;
      btn.textContent = 'Sending…';
      try {
        /* Never tell someone their request arrived when it had nowhere to go. */
        if (!endpoint || endpoint.includes('REPLACE_WITH')) throw new Error('Form endpoint not configured');
        const payload = Object.fromEntries(new FormData(form).entries());
        payload.page_url = window.location.href;
        payload.submitted_at = new Date().toISOString();
        const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error('Form service returned ' + res.status);
        say(form.dataset.success, false);
        form.reset();
        form.querySelectorAll('[aria-invalid]').forEach((el) => { el.removeAttribute('aria-invalid'); linkError(el, false); });
      } catch (err) {
        console.error(err);
        say('Your request was not sent. Please call ' + PHONE + ' instead.', true);
      } finally {
        btn.disabled = false;
        btn.textContent = label;
      }
    });
  });
})();
