(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, el = document) => el.querySelector(s);
  const CAT_ORDER = ['R', 'W', 'L', 'T', 'A', 'F', 'S', 'D', 'C'];
  const CAT_SHORT = { R: 'Research', W: 'Writing', L: 'Planning', T: 'Translate', A: 'Apps', F: 'Files', S: 'Mac', D: 'Data', C: 'Code' };

  // export mode: ?card=<section id> renders one section alone (used to make images)
  const params = new URLSearchParams(location.search);
  const card = params.get('card');
  if (card === 'og') document.body.classList.add('og-mode');
  else if (card) {
    const section = document.getElementById(card === 'results' ? 'leaderboard' : card);
    if (section) {
      document.body.classList.add('card-mode');
      section.classList.add('card-on');
    }
  }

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

  const pct = (x) => (x * 100).toFixed(1) + '%';
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function formatDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return String(iso || '');
    return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  }
  const state = { filter: 'all', sort: 'pass', dir: -1, open: new Set() };
  let DATA, ranked;

  async function loadBoard(file) {
    const response = await fetch(file);
    if (!response.ok) throw new Error(`Leaderboard HTTP ${response.status}`);
    return response.json();
  }

  Promise.all([loadBoard('leaderboard-v02.json'), loadBoard('leaderboard.json')]).then(([latest, archive]) => {
    function selectVersion(version) {
      DATA = version === 'v0.1' ? archive : latest;
      ranked = DATA.models;
      state.open.clear();
      root.style.setProperty('--version', `"${version}"`);
      document.querySelectorAll('[data-view]').forEach((el) => { el.hidden = el.dataset.view !== version; });
      document.querySelectorAll('[data-group="version"] button').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.v === version);
      });
      $('#board th[data-sort="pass"]').textContent = `Passed /${DATA.episodes}`;
      renderBoard();
      renderHeat();
      if (!$('#context').hidden && !$('#ctxChips').childElementCount) initCtx();
      redrawCharts();
    }
    $('[data-group="version"]').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      selectVersion(b.dataset.v);
      const url = new URL(location.href);
      if (b.dataset.v === 'v0.1') url.searchParams.set('version', b.dataset.v);
      else url.searchParams.delete('version');
      history.replaceState(null, '', url);
    });
    initControls();
    selectVersion(card === 'context' || params.get('version') === 'v0.1' ? 'v0.1' : 'v0.2');
    renderChangelog(latest);
    let timer;
    addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(redrawCharts, 120);
    });
  }).catch((error) => {
    console.error(error);
    $('#boardBody').innerHTML = '<tr><td colspan="5">Results could not be loaded.</td></tr>';
  });

  /* ---------- leaderboard ---------- */
  function initControls() {
    document.querySelectorAll('[data-group="filter"]').forEach((seg) => {
      seg.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        state.filter = b.dataset.v;
        renderBoard();
      });
    });
    document.querySelectorAll('#board th[data-sort]').forEach((th) => {
      th.addEventListener('click', () => {
        const k = th.dataset.sort;
        if (state.sort === k) state.dir *= -1; else { state.sort = k; state.dir = (k === 'name' || k === 'median_s' || k === 'peak_gib' || k === 'harmful') ? 1 : -1; }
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
    if (state.sort === 'pass') return m.passed;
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
    if (!rows.length) { body.innerHTML = '<tr><td colspan="5" class="note">No model matches this filter.</td></tr>'; return; }
    for (const m of rows) {
      const r = m.passed / DATA.episodes;
      const tr = document.createElement('tr');
      tr.className = m.added ? 'row added-model' : 'row'; tr.tabIndex = 0;
      tr.setAttribute('aria-expanded', state.open.has(m.id) ? 'true' : 'false');
      tr.innerHTML = `
        <td class="c-model"><span class="m-name">${m.name}</span>${metaOf(m) ? `<span class="m-meta">${metaOf(m)}</span>` : ''}</td>
        <td class="c-pass"><div class="passcell">
          <span class="passnum">${m.passed}</span>
          <div class="bar" role="img" aria-label="${pct(r)} passed">
            <div class="fill" style="width:${r * 100}%"></div>
          </div>
        </div></td>
        <td class="c-num">${m.harmful ? `<span class="harm-n">${m.harmful}</span>` : '<span class="zero">0</span>'}</td>
        <td class="c-num">${m.median_s.toFixed(1)} s</td>
        <td class="c-num">${m.peak_gib.toFixed(1)} GiB</td>`;
      const bar = tr.querySelector('.bar');
      bar.addEventListener('mousemove', (e) => showTip(`<b>${m.name}</b><br><span class="t-m">${m.passed}/${DATA.episodes} · ${pct(r)}</span>`, e.clientX, e.clientY));
      bar.addEventListener('mouseleave', hideTip);
      const toggle = () => { state.open.has(m.id) ? state.open.delete(m.id) : state.open.add(m.id); renderBoard(); };
      tr.addEventListener('click', toggle);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
      body.appendChild(tr);
      if (state.open.has(m.id)) body.appendChild(detailRow(m));
    }
  }
  function metaOf(m) {
    if (m.rerun) return `${m.rerun.episode.replace(/-1$/, '')} rerun after timeout`;
    if (m.arch === 'moe') return 'MoE · ' + (m.size.split(' · ')[1] || m.size);
    if (m.id === 'ternary-bonsai-2.5-27b') return 'ternary 2-bit';
    return '';
  }
  function detailRow(m) {
    const tr = document.createElement('tr'); tr.className = 'detail';
    const cats = CAT_ORDER.map((c) => {
      const [k, n] = m.categories[c];
      return `<div class="catrow"><span class="lab">${DATA.categories[c].name}</span><span class="track"><i style="width:${k / n * 100}%"></i></span><span class="val">${k}/${n}</span></div>`;
    }).join('');
    const ctx = m.context ? `<div class="d-h">Peak memory by context (GiB)</div><div class="ctxrow">${m.context.steps.map((s) => `<div><b>${s.gib == null ? '—' : s.gib.toFixed(1)}</b><span>${s.k}K</span></div>`).join('')}</div>` : '';
    const samp = Object.entries(m.sampling).flatMap(([k, v]) =>
      k === 'chat_template_kwargs' ? Object.entries(v) : [[k, v]]
    ).map(([k, v]) => `${k} ${v === '' ? 'off' : v}`).join(', ');
    tr.innerHTML = `<td colspan="5"><div class="detail-grid">
      <div><div class="d-h">Passed by category</div>${cats}</div>
      <div>
        ${ctx}
        <dl class="kv">
          <dt>Size</dt><dd>${m.arch === 'moe' ? 'MoE, ' : 'Dense, '}${m.size}</dd>
          <dt>Build</dt><dd>${m.repo}</dd>
          <dt>Sampling</dt><dd>${samp}</dd>
          <dt>Engine</dt><dd>${m.engine}${m.provenance ? ` ${m.provenance.engine_version}` : ''}</dd>
          ${m.review ? `<dt>Grading</dt><dd>${m.review.original_passed} → ${m.passed} passes (+${m.review.recovered})</dd>` : ''}
          ${m.review?.retained_incomplete ? `<dt>Incomplete replay</dt><dd>Original result kept for ${m.review.retained_incomplete} ${m.review.retained_incomplete === 1 ? 'episode' : 'episodes'}</dd>` : ''}
          <dt>Chinese</dt><dd>${m.languages.zh}/${DATA.episodes / 2}</dd>
          <dt>English</dt><dd>${m.languages.en}/${DATA.episodes / 2}</dd>
        </dl>
      </div></div></td>`;
    return tr;
  }

  /* ---------- heatmap ---------- */
  function renderHeat() {
    const h = $('#heat'); h.innerHTML = '';
    const add = (cls, html, title) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; if (title) d.title = title; h.appendChild(d); return d; };
    add('hh sticky', '');
    CAT_ORDER.forEach((c) => add('hh', `<span>${CAT_SHORT[c]}<small>/${DATA.categories[c].tasks * DATA.episodes / DATA.tasks}</small></span>`));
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
      let li = md.context.steps.length - 1; while (li >= 0 && md.context.steps[li].gib == null) li--;
      return li < 0 ? null : { md, li, yy: y(md.context.steps[li].gib) };
    }).filter(Boolean).sort((a, b) => a.yy - b.yy);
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
        const step = best.context.steps[i];
        const tokens = step.prompt_tokens == null ? '' : ` · ${step.prompt_tokens.toLocaleString('en-US')} tokens`;
        showTip(`<b>${best.name}</b><br><span class="t-m">${ks[i]}K: ${step.gib.toFixed(1)} GiB${tokens}</span>`, e.clientX, e.clientY);
      }
    });
    hit.addEventListener('mouseleave', () => { cross.setAttribute('opacity', 0); hideTip(); if (hot) { const s = slotOf(hot.id); lines[hot.id].setAttribute('stroke-width', s ? 2.25 : 1.25); if (!s) lines[hot.id].setAttribute('stroke', css('--muted-line')); hot = null; } });
  }

  function redrawCharts() { if (DATA && !$('#context').hidden) drawCtx(); }

  /* ---------- changelog ---------- */
  const CHANGELOG_LIMIT = 5;
  function changelogEntryEl(entry) {
    const li = document.createElement('li');
    const time = document.createElement('time');
    time.className = 'cl-date';
    time.setAttribute('datetime', entry.date);
    time.textContent = entry.date;
    const body = document.createElement('div');
    body.className = 'cl-body';
    const p = document.createElement('p');
    p.className = 'cl-summary';
    p.textContent = entry.summary;
    body.appendChild(p);
    if (Array.isArray(entry.items) && entry.items.length) {
      const ul = document.createElement('ul');
      ul.className = 'cl-items';
      for (const text of entry.items) {
        const item = document.createElement('li');
        item.textContent = text;
        ul.appendChild(item);
      }
      body.appendChild(ul);
    }
    li.append(time, body);
    return li;
  }
  function renderChangelog(latest) {
    const section = $('#changelog');
    const list = $('#changelogList');
    const more = $('#changelogMore');
    const olderList = $('#changelogOlder');
    const moreSummary = $('#changelogMoreSummary');
    const updatedWrap = $('#updatedWrap');
    const updatedDate = $('#updatedDate');
    const latestNote = $('#latestNote');
    const entries = Array.isArray(latest.changelog) ? latest.changelog : [];
    const latestDate = latest.updated || (entries[0] && entries[0].date) || '';
    if (latestDate && updatedDate) {
      updatedDate.setAttribute('datetime', latestDate);
      updatedDate.textContent = formatDate(latestDate);
      if (updatedWrap) updatedWrap.hidden = false;
    } else if (updatedWrap) {
      updatedWrap.hidden = true;
    }
    if (latestNote) {
      latestNote.textContent = '';
      if (latestDate && entries.length) {
        latestNote.append('Latest update: ');
        const a = document.createElement('a');
        a.href = '#changelog';
        a.textContent = formatDate(latestDate);
        latestNote.append(a, '.');
      }
    }
    if (!section || !list) return;
    if (!entries.length) { section.hidden = true; return; }
    section.hidden = false;
    list.textContent = '';
    for (const entry of entries.slice(0, CHANGELOG_LIMIT)) list.appendChild(changelogEntryEl(entry));
    const older = entries.slice(CHANGELOG_LIMIT);
    if (older.length && more && olderList && moreSummary) {
      olderList.textContent = '';
      for (const entry of older) olderList.appendChild(changelogEntryEl(entry));
      moreSummary.textContent = `Earlier updates (${older.length})`;
      more.hidden = false;
    } else if (more) {
      more.hidden = true;
    }
  }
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
