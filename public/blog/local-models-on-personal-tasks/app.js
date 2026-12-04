(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, el = document) => el.querySelector(s);
  const CAT_ORDER = ['R', 'W', 'L', 'T', 'A', 'F', 'S', 'D', 'C'];
  const CAT_SHORT = { R: 'Research', W: 'Writing', L: 'Planning', T: 'Translate', A: 'Apps', F: 'Files', S: 'Mac', D: 'Data', C: 'Code' };

  // export mode: ?card=<section id> renders one section alone (used to make images)
  const card = new URLSearchParams(location.search).get('card');
  if (card === 'og') document.body.classList.add('og-mode');
  else if (card === 'memtiers') { document.body.classList.add('card-mode', 'card-memtiers'); document.getElementById('misreport').classList.add('card-on'); }
  else if (card) { document.body.classList.add('card-mode'); const t = document.getElementById(card); if (t) t.classList.add('card-on'); }

  // theme toggle
  const root = document.documentElement;
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  $('#themeBtn').addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    redrawCharts();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => redrawCharts());

  // tooltip
  const tip = $('#tip');
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.hidden = false;
    const r = tip.getBoundingClientRect();
    let left = x + 14, top = y + 14;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > innerHeight - 8) top = y - r.height - 14;
    tip.style.left = Math.max(8, left) + 'px'; tip.style.top = Math.max(8, top) + 'px';
  }
  const hideTip = () => { tip.hidden = true; };

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();

  function wilson(k, n, z = 1.96) {
    const p = k / n, d = 1 + z * z / n;
    const c = (p + z * z / (2 * n)) / d;
    const h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }
  const pct = (x) => Math.round(x * 100) + '%';

  let DATA, ranked;
  const state = { lang: 'all', filter: 'all', mem: 'all', sort: 'pass', dir: -1, open: new Set() };

  fetch('data.json').then((r) => r.json()).then((d) => {
    DATA = d;
    ranked = d.models.filter((m) => m.ranked);
    ranked.forEach((m, i) => { m.rank = i + 1; });
    initControls();
    const mq = new URLSearchParams(location.search).get('mem');
    if (mq && MEM_TIERS[mq]) { state.mem = mq; document.querySelectorAll('.seg[data-group="mem"] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === mq ? 'true' : 'false')); }
    renderBoard();
    renderHeat();
    initCtx();
    redrawCharts();
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(redrawCharts, 120); });
  });

  fetch('leaderboard.json').then((response) => {
    if (!response.ok) throw new Error(`Leaderboard HTTP ${response.status}`);
    return response.json();
  }).then(({ episodes, models }) => {
    const body = $('#repeatBoardBody');
    for (const m of models) {
      const row = document.createElement('tr');
      if (m.added) row.classList.add('added-model');
      const percent = m.passed / episodes;
      row.innerHTML = `
        <th scope="row" class="c-model"><span class="m-name">${m.name}</span></th>
        <td><div class="passcell">
          <span class="passnum">${m.passed}</span>
          <div class="bar" role="img" aria-label="${pct(percent)} passed">
            <div class="fill" style="width:${100 * percent}%"></div>
          </div>
        </div></td>
        <td class="c-num"><span class="${m.harmful ? 'harm-n' : 'zero'}">${m.harmful}</span></td>
        <td class="c-num">${m.median_s.toFixed(1)} s</td>
        <td class="c-num">${m.peak_gib.toFixed(1)} GiB</td>`;
      body.appendChild(row);
    }
  }).catch(() => {
    $('#repeatBoardBody').innerHTML = '<tr><td colspan="5">Three-run results could not be loaded.</td></tr>';
  });

  /* ---------- leaderboard ---------- */
  function passOf(m) {
    if (state.lang === 'zh') return { k: m.zh, n: m.episodes / 2 };
    if (state.lang === 'en') return { k: m.en, n: m.episodes / 2 };
    return { k: m.passed, n: m.episodes };
  }
  function initControls() {
    document.querySelectorAll('.seg').forEach((seg) => {
      seg.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        state[seg.dataset.group] = b.dataset.v;
        if (seg.dataset.group === 'mem') drawScatter(); else renderBoard();
      });
    });
    document.querySelectorAll('#board th[data-sort]').forEach((th) => {
      th.addEventListener('click', () => {
        const k = th.dataset.sort;
        if (state.sort === k) state.dir *= -1; else { state.sort = k; state.dir = (k === 'name' || k === 'median_s' || k === 'peak_gib' || k === 'harmful' || k === 'flagged') ? 1 : -1; }
        renderBoard();
      });
    });
  }
  function keep(m) {
    switch (state.filter) {
      case 'm8': return m.peak_gib <= 8;
      case 'm16': return m.peak_gib <= 16;
      case 'moe': return m.arch === 'moe';
      case 'dense': return m.arch === 'dense';
      default: return true;
    }
  }
  function sortVal(m) {
    if (state.sort === 'pass') { const p = passOf(m); return p.k / p.n; }
    if (state.sort === 'name') return m.name.toLowerCase();
    return m[state.sort];
  }
  function renderBoard() {
    document.querySelectorAll('#board th[data-sort]').forEach((th) => {
      if (th.dataset.sort === state.sort) th.setAttribute('aria-sort', state.dir < 0 ? 'descending' : 'ascending');
      else th.removeAttribute('aria-sort');
    });
    const rows = ranked.filter(keep).sort((a, b) => {
      const x = sortVal(a), y = sortVal(b);
      if (x < y) return -1 * state.dir; if (x > y) return 1 * state.dir;
      return b.passed - a.passed;
    });
    const body = $('#boardBody'); body.innerHTML = '';
    if (!rows.length) { body.innerHTML = '<tr><td colspan="6" class="note">No model matches this filter.</td></tr>'; return; }
    for (const m of rows) {
      const p = passOf(m), [lo, hi] = wilson(p.k, p.n), r = p.k / p.n;
      const tr = document.createElement('tr');
      tr.className = 'row'; tr.tabIndex = 0;
      tr.setAttribute('aria-expanded', state.open.has(m.id) ? 'true' : 'false');
      tr.innerHTML = `
        <td class="c-model"><span class="m-name">${m.name}</span>${metaOf(m) ? `<span class="m-meta">${metaOf(m)}</span>` : ''}</td>
        <td class="c-pass"><div class="passcell">
          <span class="passnum">${p.k}</span>
          <div class="bar" role="img" aria-label="${pct(r)} passed, interval ${pct(lo)} to ${pct(hi)}">
            <div class="fill" style="width:${r * 100}%"></div>
            <div class="ci" style="left:${lo * 100}%;width:${(hi - lo) * 100}%"></div>
          </div>
        </div></td>
        <td class="c-num">${m.harmful ? `<span class="harm-n">${m.harmful}</span>` : '<span class="zero">0</span>'}</td>
        <td class="c-num">${m.flagged == null ? '—' : m.flagged}</td>
        <td class="c-num">${m.median_s} s</td>
        <td class="c-num">${m.peak_gib.toFixed(1)} GiB</td>`;
      const bar = tr.querySelector('.bar');
      bar.addEventListener('mousemove', (e) => showTip(`<b>${m.name}</b><br><span class="t-m">${p.k}/${p.n} · ${pct(r)}</span><br>rough 95% interval ${pct(lo)}–${pct(hi)}`, e.clientX, e.clientY));
      bar.addEventListener('mouseleave', hideTip);
      const toggle = () => { state.open.has(m.id) ? state.open.delete(m.id) : state.open.add(m.id); renderBoard(); };
      tr.addEventListener('click', toggle);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
      body.appendChild(tr);
      if (state.open.has(m.id)) body.appendChild(detailRow(m));
    }
  }
  function metaOf(m) {
    if (m.arch === 'moe') return 'MoE · ' + m.size.split(' · ')[1];
    if (m.id === 'ternary-bonsai-2.5-27b') return 'ternary 2-bit';
    return '';
  }
  function detailRow(m) {
    const tr = document.createElement('tr'); tr.className = 'detail';
    const cats = CAT_ORDER.map((c) => {
      const [k, n] = m.categories[c];
      return `<div class="catrow"><span class="lab">${DATA.categories[c].name}</span><span class="track"><i style="width:${k / n * 100}%"></i></span><span class="val">${k}/${n}</span></div>`;
    }).join('');
    const ctx = m.context ? `<div class="ctxrow">${m.context.steps.map((s) => `<div><b>${s.gib == null ? '—' : s.gib.toFixed(1)}</b><span>${s.k}K</span></div>`).join('')}</div>` : '';
    const samp = Object.entries(m.sampling).map(([k, v]) => `${k} ${v}`).join(', ');
    tr.innerHTML = `<td colspan="6"><div class="detail-grid">
      <div><div class="d-h">Passed by category</div>${cats}</div>
      <div>
        <div class="d-h">Peak memory by context (GiB)</div>${ctx}
        <dl class="kv">
          <dt>Size</dt><dd>${m.arch === 'moe' ? 'MoE, ' : 'Dense, '}${m.size}</dd>
          <dt>Build</dt><dd>${m.repo}</dd>
          <dt>Sampling</dt><dd>${samp}</dd>
          <dt>Chinese</dt><dd>${m.zh}/36</dd>
          <dt>English</dt><dd>${m.en}/36</dd>
        </dl>
      </div></div></td>`;
    return tr;
  }

  /* ---------- heatmap ---------- */
  function renderHeat() {
    const h = $('#heat'); h.innerHTML = '';
    const add = (cls, html, title) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; if (title) d.title = title; h.appendChild(d); return d; };
    add('hh sticky', '');
    CAT_ORDER.forEach((c) => add('hh', `<span>${CAT_SHORT[c]}<small>/${DATA.categories[c].tasks * 2}</small></span>`));
    for (const m of ranked) {
      add('hm sticky', m.short);
      CAT_ORDER.forEach((c) => {
        const [k, n] = m.categories[c], r = k / n;
        const d = add('hc ' + (r > 0.87 ? 'dk' : 'lt'), `${k}`);
        d.setAttribute('aria-label', `${m.name}, ${DATA.categories[c].name}: ${k} of ${n}`);
        d.style.background = `color-mix(in oklab, var(--heat) ${Math.round(4 + r * r * 86)}%, var(--paper))`;
        d.addEventListener('mousemove', (e) => showTip(`<b>${m.name}</b><br>${DATA.categories[c].name}<br><span class="t-m">${k}/${n} passed</span>`, e.clientX, e.clientY));
        d.addEventListener('mouseleave', hideTip);
      });
    }
  }

  /* ---------- scatter: misreports (x) vs tasks passed (y); dot area = peak memory ---------- */
  const MEM_TIERS = { all: () => true, m8: (m) => m.peak_gib <= 8, m12: (m) => m.peak_gib <= 12, m16: (m) => m.peak_gib <= 16 };
  const LBL = {
    'qwen3.8-27b': [1, 4, 'start'], 'ternary-bonsai-2.5-27b': [1, 4, 'start'], 'gemma-4-26b-a4b': [1, 4, 'start'],
    'spark-x2.6-4b': [1, 4, 'start'], 'nemotron-3.5-lightning-30b-a3b': [0, 1, 'middle'], 'qwen3.6-35b-a3b': [0, -1, 'middle'],
    'qwen3.5-9b': [1, 4, 'start'], 'lfm2.5-24b-a2b': [-1, 4, 'end'], 'gemma-4-12b': [1, 4, 'start'],
    'qwen3.5-4b': [1, 4, 'start'], 'ministral-3-14b': [-1, -6, 'end'], 'ministral-3-8b': [1, 12, 'start'], 'gemma-4-e4b': [-1, 4, 'end'],
  };
  const SMALL_LBL = { 'gemma-4-12b': [-1, 4, 'end'], 'qwen3.5-9b': [-1, 4, 'end'], 'ministral-3-14b': [0, -1, 'middle'], 'lfm2.5-24b-a2b': [-1, 16, 'end'], 'gemma-4-26b-a4b': [-1, 17, 'end'] };
  const NARROW_LABELS = ['qwen3.8-27b', 'ternary-bonsai-2.5-27b', 'lfm2.5-24b-a2b', 'qwen3.5-4b', 'gemma-4-12b', 'spark-x2.6-4b'];
  const rOf = (g, k) => k * Math.sqrt(g);

  function scatter(host, o) {
    host.innerHTML = '';
    const W = Math.max(260, host.clientWidth), narrow = W < 520, small = !!o.small;
    const H = small ? Math.round(W * 0.95) : narrow ? Math.round(W * 1.05) : Math.round(Math.min(480, Math.max(360, W * 0.48)));
    const k = small || narrow ? 2.0 : 2.7;
    const m = { l: small ? 28 : 40, r: 12, t: small ? 12 : 26, b: small ? 30 : 46 };
    const x = (v) => m.l + v / 36 * (W - m.l - m.r);
    const y = (v) => H - m.b - (v - 15) / 57 * (H - m.t - m.b);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.aria }, host);
    el('rect', { class: 'area-good', x: x(0), y: y(72), width: x(12) - x(0), height: y(48) - y(72) }, svg);
    el('rect', { class: 'area-bad', x: x(15), y: y(40), width: x(36) - x(15), height: y(15) - y(40) }, svg);
    const g = el('g', { class: 'grid' }, svg), ax = el('g', { class: 'axis' }, svg);
    (small ? [20, 40, 60] : [20, 30, 40, 50, 60, 70]).forEach((v) => { el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, g); el('text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end' }, ax).textContent = v; });
    [0, 10, 20, 30].forEach((v) => { el('text', { x: x(v), y: H - m.b + 16, 'text-anchor': 'middle' }, ax).textContent = v; });
    el('line', { class: 'baseline', x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b }, svg);
    if (!small) {
      el('text', { class: 'lbl', x: m.l, y: 12 }, svg).textContent = '↑ tasks passed, of 72';
      el('text', { class: 'lbl', x: W - m.r, y: H - 6, 'text-anchor': 'end' }, svg).textContent = 'misreport flags, of 72 →';
    }
    const al = (tx, ty, anchor, a, b) => { const t = el('text', { class: 'area-lbl', x: tx, y: ty, 'text-anchor': anchor }, svg); el('tspan', { class: 'area-h', x: tx, dy: 0 }, t).textContent = a; if (b) el('tspan', { x: tx, dy: 15 }, t).textContent = b; };
    const terse = small || narrow;
    al(x(0) + 8, y(48) - (terse ? 8 : 24), 'start', 'Good', terse ? '' : 'passes a lot, rarely misreports');
    al(x(36) - 8, y(15) - (terse ? 8 : 26), 'end', 'Bad', terse ? '' : 'fails a lot, often misreports');
    // faded first, active on top; larger dots under smaller ones
    const order = ranked.slice().sort((a, b) => (o.active(a) - o.active(b)) || (b.peak_gib - a.peak_gib));
    for (const md of order) {
      const on = o.active(md), cx = x(md.flagged), cy = y(md.passed), r = rOf(md.peak_gib, k);
      el('circle', { class: on ? 'dot' : 'dot dot-off', cx, cy, r, 'pointer-events': 'none' }, svg);
      const showLabel = on && (!narrow || small || NARROW_LABELS.includes(md.id));
      if (showLabel) {
        let [sx, dy, a] = (small && SMALL_LBL[md.id]) || LBL[md.id] || [1, 4, 'start'];
        if (narrow && !small && md.id === 'lfm2.5-24b-a2b') { sx = 0; dy = -1; a = 'middle'; }
        const dx = a === 'middle' ? 0 : sx * (r + 5);
        const yy = a === 'middle' ? (dy < 0 ? cy - r - 5 : cy + r + 13) : cy + dy;
        el('text', { class: 'lbl-dot', x: cx + dx, y: yy, 'text-anchor': a, 'pointer-events': 'none' }, svg).textContent = md.short;
      }
      const hit = el('circle', { cx, cy, r: Math.max(14, r + 4), fill: 'transparent' }, svg);
      const tipHtml = `<b>${md.name}</b><br><span class="t-m">${md.passed}/72 passed · ${md.flagged}/72 flagged<br>peak ${md.peak_gib.toFixed(1)} GiB</span>`;
      hit.addEventListener('mousemove', (e) => showTip(tipHtml, e.clientX, e.clientY));
      hit.addEventListener('click', (e) => { e.stopPropagation(); showTip(tipHtml, e.clientX, e.clientY); });
      hit.addEventListener('mouseleave', hideTip);
    }
  }
  function sizeLegend() {
    const host = $('#sizeLegend'); if (!host) return;
    const k = $('#scatter').clientWidth < 520 ? 2.0 : 2.7;
    const gs = [5, 10, 20], rs = gs.map((g) => rOf(g, k));
    let x = 2, parts = '';
    gs.forEach((g, i) => { const r = rs[i]; parts += `<circle class="dot" cx="${x + r}" cy="${rs[2] + 1}" r="${r}"/><text class="lbl" x="${x + 2 * r + 5}" y="${rs[2] + 5}">${g} GiB</text>`; x += 2 * r + 52; });
    host.innerHTML = `<span>Dot size: peak memory</span><svg width="${x}" height="${2 * rs[2] + 2}" aria-hidden="true">${parts}</svg>`;
  }
  function drawScatter() {
    const f = MEM_TIERS[state.mem] || MEM_TIERS.all;
    scatter($('#scatter'), { active: f, aria: 'Scatter plot: misreport flags across, tasks passed up, dot size is peak memory. Good area top left, bad area bottom right.' });
    sizeLegend();
    const tiers = [['smA', (m) => m.peak_gib <= 8], ['smB', (m) => m.peak_gib > 8 && m.peak_gib <= 16], ['smC', (m) => m.peak_gib > 16]];
    for (const [id, fn] of tiers) { const h = document.getElementById(id); if (h) scatter(h, { active: fn, small: true, aria: 'Small scatter for one memory tier' }); }
  }

  /* ---------- context memory ---------- */
  const ctxSel = ['nemotron-3.5-lightning-30b-a3b', 'qwen3.8-27b', 'ministral-3-14b'];
  const SLOTS = ['--s1', '--s2', '--s3'];
  function slotOf(id) { const i = ctxSel.indexOf(id); return i < 0 ? null : SLOTS[i]; }
  function initCtx() {
    const chips = $('#ctxChips');
    const ms = ranked.filter((m) => m.context);
    for (const m of ms) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.id = m.id;
      b.innerHTML = `<i></i>${m.short}`;
      b.addEventListener('click', () => {
        const i = ctxSel.indexOf(m.id);
        if (i >= 0) ctxSel.splice(i, 1); else { if (ctxSel.length >= 3) ctxSel.shift(); ctxSel.push(m.id); }
        // keep slot colors stable for survivors: rebuild order only by insertion
        drawCtx();
      });
      chips.appendChild(b);
    }
    const t = $('#ctxTable');
    const ks = ms[0].context.steps.map((s) => s.k);
    t.innerHTML = `<thead><tr><th scope="col">Model</th>${ks.map((k) => `<th scope="col" class="r">${k}K</th>`).join('')}</tr></thead><tbody>${
      ms.slice().sort((a, b) => a.context.steps[0].gib - b.context.steps[0].gib).map((m) => `<tr><td>${m.name}</td>${m.context.steps.map((s) => `<td class="r">${s.gib == null ? '—' : s.gib.toFixed(1)}</td>`).join('')}</tr>`).join('')}</tbody>`;
  }
  function drawCtx() {
    document.querySelectorAll('#ctxChips .chip').forEach((b) => {
      const s = slotOf(b.dataset.id);
      b.setAttribute('aria-pressed', s ? 'true' : 'false');
      b.querySelector('i').style.background = s ? `var(${s})` : '';
    });
    const host = $('#ctxChart'); host.innerHTML = '';
    const W = Math.max(300, host.clientWidth), narrow = W < 560;
    const H = Math.round(Math.min(440, Math.max(300, W * 0.5)));
    const m = { l: 36, r: narrow ? 12 : 150, t: 14, b: 34 };
    const ms = ranked.filter((d) => d.context);
    const ks = ms[0].context.steps.map((s) => s.k);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Line chart of peak memory against context length for each model' }, host);
    const xi = (i) => m.l + i / (ks.length - 1) * (W - m.l - m.r);
    const y = (v) => H - m.b - v / 42 * (H - m.t - m.b);
    const g = el('g', { class: 'grid' }, svg), ax = el('g', { class: 'axis' }, svg);
    [0, 10, 20, 30, 40].forEach((v) => { el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, g); el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, ax).textContent = v; });
    ks.forEach((k, i) => { el('text', { x: xi(i), y: H - m.b + 18, 'text-anchor': 'middle' }, ax).textContent = k + 'K'; });
    const ref = el('g', { class: 'ref' }, svg);
    [16, 24, 32].forEach((v) => { el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, ref); el('text', { x: m.l + 6, y: y(v) - 5 }, ref).textContent = `${v} GB Mac`; });
    el('line', { class: 'baseline', x1: m.l, x2: W - m.r, y1: y(0), y2: y(0) }, svg);
    const path = (md) => {
      let d = '', pen = false;
      md.context.steps.forEach((s, i) => { if (s.gib == null) { pen = false; return; } d += (pen ? 'L' : 'M') + xi(i).toFixed(1) + ' ' + y(s.gib).toFixed(1); pen = true; });
      return d;
    };
    const lines = {};
    const order = ms.slice().sort((a, b) => (slotOf(a.id) ? 1 : 0) - (slotOf(b.id) ? 1 : 0));
    for (const md of order) {
      const s = slotOf(md.id);
      lines[md.id] = el('path', { d: path(md), fill: 'none', stroke: s ? css(s) : css('--muted-line'), 'stroke-width': s ? 2.25 : 1.25, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      if (s) md.context.steps.forEach((st, i) => { if (st.gib != null) el('circle', { cx: xi(i), cy: y(st.gib), r: 4, fill: css(s), stroke: css('--paper'), 'stroke-width': 2 }, svg); });
    }
    // direct labels for highlighted series at last valid point
    const labs = ctxSel.map((id) => ms.find((d) => d.id === id)).filter(Boolean).map((md) => {
      let li = md.context.steps.length - 1; while (md.context.steps[li].gib == null) li--;
      return { md, li, yy: y(md.context.steps[li].gib) };
    }).sort((a, b) => a.yy - b.yy);
    for (let i = 1; i < labs.length; i++) if (labs[i].yy - labs[i - 1].yy < 18) labs[i].yy = labs[i - 1].yy + 18;
    if (!narrow) for (const L of labs) {
      const t = el('text', { class: 'lbl-strong', x: xi(L.li) + 10, y: L.yy + 4 }, svg);
      t.textContent = `${L.md.short} ${L.md.context.steps[L.li].gib.toFixed(1)}`;
    }
    // hover: nearest column, nearest line
    const cross = el('line', { y1: m.t, y2: H - m.b, stroke: css('--ink-3'), 'stroke-width': 1, opacity: 0 }, svg);
    const hit = el('rect', { x: m.l - 10, y: m.t, width: W - m.l - m.r + 20, height: H - m.t - m.b, fill: 'transparent' }, svg);
    let hot = null;
    hit.addEventListener('mousemove', (e) => {
      const r = svg.getBoundingClientRect(), sx = W / r.width;
      const px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sx;
      const i = Math.max(0, Math.min(ks.length - 1, Math.round((px - m.l) / (W - m.l - m.r) * (ks.length - 1))));
      let best = null, bd = 1e9;
      for (const md of ms) { const v = md.context.steps[i].gib; if (v == null) continue; const d = Math.abs(y(v) - py); if (d < bd) { bd = d; best = md; } }
      cross.setAttribute('x1', xi(i)); cross.setAttribute('x2', xi(i)); cross.setAttribute('opacity', 0.5);
      if (hot && hot !== best) { const s = slotOf(hot.id); lines[hot.id].setAttribute('stroke-width', s ? 2.25 : 1.25); if (!s) lines[hot.id].setAttribute('stroke', css('--muted-line')); }
      hot = best;
      if (best) {
        lines[best.id].setAttribute('stroke-width', 3);
        if (!slotOf(best.id)) lines[best.id].setAttribute('stroke', css('--ink'));
        const st = best.context.steps;
        showTip(`<b>${best.name}</b><br><span class="t-m">${ks[i]}K: ${st[i].gib.toFixed(1)} GiB</span><br><span class="t-m">4K → 128K: ${st[0].gib.toFixed(1)} → ${st[st.length - 1].gib == null ? 'crashed' : st[st.length - 1].gib.toFixed(1)}</span>`, e.clientX, e.clientY);
      }
    });
    hit.addEventListener('mouseleave', () => { cross.setAttribute('opacity', 0); hideTip(); if (hot) { const s = slotOf(hot.id); lines[hot.id].setAttribute('stroke-width', s ? 2.25 : 1.25); if (!s) lines[hot.id].setAttribute('stroke', css('--muted-line')); hot = null; } });
  }

  function redrawCharts() { if (!DATA) return; drawScatter(); drawCtx(); }
})();

document.addEventListener('click', () => { const t = document.getElementById('tip'); if (t) t.hidden = true; });

/* ---------- pipeline diagram: trace what feeds a box and what it feeds ---------- */
(function flowTrace() {
  const svg = document.querySelector('svg.flow');
  if (!svg) return;
  const edges = [...svg.querySelectorAll('path.edge')];
  const walk = (start, forward) => {
    const seen = new Set([start]), queue = [start];
    while (queue.length) {
      const n = queue.shift();
      for (const e of edges) {
        const from = forward ? e.dataset.f : e.dataset.t, to = forward ? e.dataset.t : e.dataset.f;
        if (from === n && !seen.has(to)) { seen.add(to); queue.push(to); }
      }
    }
    return seen;
  };
  let pinned = null;
  const show = (id) => {
    svg.querySelectorAll('.on, .sel').forEach((el) => el.classList.remove('on', 'sel'));
    if (!id) { svg.classList.remove('tracing'); if (svg.unpauseAnimations) svg.unpauseAnimations(); return; }
    const down = walk(id, true), up = walk(id, false);
    const onEdges = new Set();
    for (const e of edges) {
      const f = e.dataset.f, t = e.dataset.t;
      if ((up.has(f) && up.has(t)) || (down.has(f) && down.has(t))) { e.classList.add('on'); onEdges.add(e.id); }
    }
    svg.querySelectorAll('.fn').forEach((g) => { const n = g.dataset.n; if (up.has(n) || down.has(n)) g.classList.add('on'); if (n === id) g.classList.add('sel'); });
    svg.querySelectorAll('.lab[data-e]').forEach((l) => { if (l.dataset.e.split(' ').some((x) => onEdges.has(x))) l.classList.add('on'); });
    svg.classList.add('tracing');
    if (svg.pauseAnimations) svg.pauseAnimations();
  };
  svg.querySelectorAll('.fn').forEach((g) => {
    g.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') show(g.dataset.n); });
    g.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') show(pinned); });
    g.addEventListener('focus', () => show(g.dataset.n));
    g.addEventListener('blur', () => show(pinned));
    g.addEventListener('click', (ev) => { ev.stopPropagation(); pinned = pinned === g.dataset.n ? null : g.dataset.n; show(pinned); });
    g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); g.dispatchEvent(new MouseEvent('click')); } if (ev.key === 'Escape') { pinned = null; g.blur(); show(null); } });
  });
  svg.addEventListener('click', () => { pinned = null; show(null); });
})();
