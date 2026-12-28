/* Shoreline scope matcher, carry-over into the request form, accessible validation */
(() => {
  const WALLS = {"armor": {"name": "Armor stone revetment", "life": "30–50+ years", "permit": "ODNR Shore Structure Permit and USACE Buffalo District, regional or joint review.", "access": {"unsure": "Land excavator where there is side-yard access, crane barge where there isn't.", "calm": "Usually a land excavator. A small barge where there is no side yard.", "moderate": "Land excavator where the side yard allows it, crane barge where it doesn't.", "high": "Long-reach land excavator on low banks, crane barge on tall or tight bluff lots."}, "match": {"unsure": ["Armor stone revetment with filter fabric and a keyed toe", "Stone size depends on exposure. Pick one to narrow this."], "calm": ["Light stone revetment, or compare vertical steel", "Sheltered water rarely needs heavy stone, and vertical steel keeps more yard on a canal lot."], "moderate": ["Armor stone revetment with filter fabric and a keyed toe", "Bay waves still scour the base, so the toe stone does much of the work."], "high": ["Heavy armor stone revetment with bedding stone and a deep keyed toe", "Sloped boulders absorb open-lake waves and shift with ice instead of cracking."]}}, "steel": {"name": "Steel sheet piling + cap", "life": "35–50+ years", "permit": "USACE Buffalo District and ODNR, usually as a joint review.", "access": {"unsure": "Land excavator where there is side-yard access, crane barge where there isn't.", "calm": "Usually a land excavator. A small barge where there is no side yard.", "moderate": "Land excavator where the side yard allows it, crane barge where it doesn't.", "high": "Long-reach land excavator on low banks, crane barge on tall or tight bluff lots."}, "match": {"unsure": ["Tied-back steel sheet piling with a concrete cap", "Exposure decides whether the base needs stone. Pick one to narrow this."], "calm": ["Tied-back steel sheet piling with a concrete cap", "Vertical steel suits canals: no yard lost, and boats can tie up at the wall."], "moderate": ["Tied-back steel sheet piling with a concrete cap and toe stone", "Toe stone protects the base where bay waves can scour it."], "high": ["Compare armor stone first, or steel with heavy toe stone", "A vertical wall throws open-lake waves back down at its own base."]}}, "repair": {"name": "Tie-back & sinkhole repair", "life": "Adds 10–25 years to a sound wall", "permit": "In-kind repairs may qualify for a faster Regional General Permit. USACE Buffalo District and ODNR confirm.", "access": {"unsure": "Often compact land equipment from the yard. Toe stone may need a barge.", "calm": "Usually compact land equipment working from the yard.", "moderate": "Compact land equipment for anchors. Toe stone may need a barge.", "high": "Land equipment for anchors, often a crane barge for toe stone."}, "match": {"unsure": ["Tie-back anchors and void fill, with a toe inspection", "Exposure decides how much toe stone to add. Pick one to narrow this."], "calm": ["Tie-back anchors and void fill behind the existing wall", "In sheltered water, soil loss behind the wall is usually the main problem."], "moderate": ["Tie-back anchors, void fill and toe stone", "Toe stone slows the scour that undermines the wall again."], "high": ["Tie-back anchors, void fill and heavy toe stone, if the wall is still sound", "Open-lake walls need a soundness check before anyone repairs them."]}}, "break": {"name": "Offshore breakwall", "life": "40+ years", "permit": "Full joint ODNR and USACE Buffalo District review, typically 3–6 months.", "access": {"unsure": "Crane barge, because the work is offshore.", "calm": "Crane barge, because the work is offshore.", "moderate": "Crane barge, because the work is offshore.", "high": "Crane barge, because the work is offshore."}, "match": {"unsure": ["Engineered stone breakwall, sized after a wave study", "Exposure decides whether you need one at all. Pick one to narrow this."], "calm": ["Start with the shore wall. A breakwall is rarely needed here", "Sheltered water seldom has the waves to justify an offshore structure."], "moderate": ["Low stone breakwall or groin, paired with the shore wall", "Often worth comparing with a stronger shore wall first."], "high": ["Engineered stone breakwall set offshore", "It breaks storm waves before they reach the bluff."]}}, "bluff": {"name": "Bluff drainage & stabilization", "life": "25–40+ years", "permit": "Depends on the toe. Stone below the high water mark brings in ODNR and USACE Buffalo District.", "access": {"unsure": "Land excavator from the top for drainage. Toe stone may need a barge.", "calm": "Usually a land excavator working from the top of the bank.", "moderate": "Land excavator from the top. Toe stone may need a barge.", "high": "Long-reach excavator from the top, often a crane barge at the toe."}, "match": {"unsure": ["Upslope drainage and regrading, with toe protection", "Exposure decides how heavy the toe stone is. Pick one to narrow this."], "calm": ["Upslope drainage and regrading, with light toe protection", "With little wave attack, groundwater is the likelier cause."], "moderate": ["Upslope drainage, regrading and a stone toe", "This handles water from behind and waves from in front."], "high": ["Upslope drainage, regrading and a heavy armor stone toe", "Open-lake waves cut the toe while groundwater loosens the slope above."]}}};
  const LENGTH_NOTES = [[50, "On a short run, ask whether a neighbor wants work done too, so you can share the equipment."], [145, ""], [250, "A run this long needs room to stage material and equipment."]];
  const $ = (id) => document.getElementById(id);

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);
  let timer;
  const announce = (text) => {
    clearTimeout(timer);
    timer = setTimeout(() => { announcer.textContent = text; }, 600);
  };

  // 1. Scope matcher
  const feet = $('match-feet'), wall = $('match-wall'), exposure = $('match-exp');
  if (feet && wall && exposure) {
    const show = (key, text) => {
      document.querySelectorAll('[data-carry="' + key + '"]').forEach((el) => {
        if (el.matches('input')) el.value = text; else el.textContent = text;
      });
    };
    const update = (userAction) => {
      const ft = Number(feet.value);
      const w = WALLS[wall.value];
      const [scope, why] = w.match[exposure.value];
      feet.setAttribute('aria-valuetext', ft + ' feet');
      $('match-feet-val').textContent = ft + ' ft';
      $('match-scope').textContent = scope;
      $('match-why').textContent = why;
      $('match-life').textContent = w.life;
      $('match-permit').textContent = w.permit;
      $('match-access').textContent = (w.access[exposure.value] + ' ' + LENGTH_NOTES.find(([limit]) => ft <= limit)[1]).trim();
      document.querySelectorAll('[data-wall]').forEach((el) => { el.hidden = el.dataset.wall !== wall.value; });
      show('footage', ft + ' ft');
      show('wall', w.name);
      show('exposure', exposure.selectedOptions[0].dataset.short);
      show('scope', scope);
      if (userAction) announce(ft + ' feet. Recommended: ' + scope);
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
