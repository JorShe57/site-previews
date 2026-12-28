/* Linear-foot estimator, carry-over into the request form, accessible validation */
(() => {
  const RATES = {"armor": {"low": 420, "high": 950, "name": "Armor stone revetment", "permit": "ODNR and USACE, regional or joint"}, "steel": {"low": 650, "high": 1350, "name": "Steel sheet piling + cap", "permit": "USACE Buffalo District and ODNR"}, "repair": {"low": 150, "high": 360, "min": 3800, "name": "Tie-back & sinkhole repair", "permit": "Often a faster maintenance review"}, "break": {"low": 850, "high": 1650, "name": "Offshore breakwall", "permit": "Full joint ODNR and USACE review"}, "bluff": {"low": 8500, "high": 35000, "flat": true, "name": "Bluff drainage & stabilization", "permit": "Depends on work at the toe"}};
  // Position inside the published per-foot range, so an estimate can never leave it.
  const BANDS = { unsure: [0, 1], calm: [0, 0.5], moderate: [0.25, 0.75], high: [0.5, 1] };
  const NOTES = {
    unsure: 'This is the full published range. Pick an exposure to narrow it.',
    calm: 'Sheltered water: we assume the lower half of the range.',
    moderate: 'Some open water: we assume the middle of the range.',
    high: 'Open lake: we assume the upper half, for heavier stone or barge access.'
  };
  const $ = (id) => document.getElementById(id);
  const money = (n) => '$' + (Math.round(n / 50) * 50).toLocaleString('en-US');

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);
  let timer;
  const announce = (text) => {
    clearTimeout(timer);
    timer = setTimeout(() => { announcer.textContent = text; }, 600);
  };

  // 1. Estimator
  const feet = $('est-feet'), wall = $('est-wall'), exposure = $('est-exp');
  if (feet && wall && exposure) {
    const show = (key, text) => {
      document.querySelectorAll('[data-carry="' + key + '"]').forEach((el) => {
        if (el.matches('input')) el.value = text; else el.textContent = text;
      });
    };
    const update = (userAction) => {
      const ft = Number(feet.value);
      const r = RATES[wall.value];
      const [a, b] = BANDS[exposure.value];
      const at = (p) => r.low + (r.high - r.low) * p;
      const range = r.flat
        ? money(r.low) + ' – ' + money(r.high) + '+'
        : money(Math.max(r.min || 0, ft * at(a))) + ' – ' + money(Math.max(r.min || 0, ft * at(b)));
      feet.setAttribute('aria-valuetext', ft + ' feet');
      $('est-feet-val').textContent = ft + ' ft';
      $('est-range').textContent = range;
      $('est-rate').textContent = r.flat
        ? 'Priced by the site, not by the foot'
        : '$' + Math.round(at(a)).toLocaleString('en-US') + '–$' + Math.round(at(b)).toLocaleString('en-US') + ' per foot';
      $('est-note').textContent = r.flat ? 'Bluff height and drainage decide this one.' : NOTES[exposure.value];
      $('est-permit').textContent = r.permit;
      document.querySelectorAll('[data-wall]').forEach((el) => { el.hidden = el.dataset.wall !== wall.value; });
      show('footage', ft + ' ft');
      show('wall', r.name);
      show('exposure', exposure.selectedOptions[0].dataset.short);
      show('range', range);
      if (userAction) announce('Estimated range ' + range);
    };
    [feet, wall, exposure].forEach((el) => el.addEventListener('input', () => update(true)));
    update(false);
  }

  // 2. Validation: errors appear after a visitor leaves a field or submits
  const setError = (el, bad) => {
    const id = el.dataset.error;
    el.classList.toggle('is-invalid', bad);
    el.setAttribute('aria-invalid', String(bad));
    if (!id) return;
    const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((x) => x && x !== id);
    if (bad) ids.push(id);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' ')); else el.removeAttribute('aria-describedby');
  };
  const checkDigits = (el) => {
    if (el.type !== 'tel') return;
    const digits = el.value.replace(/[^0-9]/g, '').length;
    el.setCustomValidity(el.value && digits < 10 ? 'Enter a 10-digit phone number.' : '');
  };

  document.querySelectorAll('form.lead-form').forEach((form) => {
    const fields = [...form.querySelectorAll('[data-error]')];
    const btn = form.querySelector('button[type="submit"]');
    const status = form.querySelector('.form-status');
    const say = (kind, text) => { status.className = 'form-status ' + kind; status.textContent = text; };

    fields.forEach((el) => {
      let touched = false;
      el.addEventListener('input', () => {
        touched = true;
        checkDigits(el);
        if (el.classList.contains('is-invalid')) setError(el, !el.validity.valid);
      });
      el.addEventListener('blur', () => {
        if (!touched) return;
        checkDigits(el);
        setError(el, !el.validity.valid);
        if (!el.validity.valid) announce($(el.dataset.error).textContent);
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      fields.forEach((el) => { checkDigits(el); setError(el, !el.validity.valid); });
      const first = fields.find((el) => !el.validity.valid);
      if (first) { first.focus(); return; }
      if (form.elements.website_hp && form.elements.website_hp.value) return;

      if (form.dataset.live !== 'true') {
        say('bad', 'Preview mode: this form is not connected yet, so your request was not sent. Nobody has received your details.');
        return;
      }
      const label = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Sending…';
      try {
        const payload = Object.fromEntries(new FormData(form).entries());
        payload.page_url = location.href;
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(String(res.status));
        say('ok', form.dataset.success);
        fields.forEach((el) => { el.value = ''; setError(el, false); });
      } catch (_) {
        say('bad', 'Something went wrong and your request was not sent. Please try again or call us.');
      } finally {
        btn.disabled = false;
        btn.textContent = label;
      }
    });
  });
})();
