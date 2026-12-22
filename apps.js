/* WiFiHuset special-apps: vælg udstyr og design, og se appen på telefonen. */
(() => {
  'use strict';
  /* Mailadressen, som ønskesedler sendes til. Send-knappen er skjult, indtil MAIL_READY er true (når adressen kan modtage post). */
  const MAIL_TO = 'lasse@wifihuset.dk', MAIL_READY = false;

  const I18N = window.WH_I18N || { lang: 'da', t: s => s };
  const T = s => I18N.t(s);
  const EN = I18N.lang === 'en';
  const $ = s => document.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const GROUPS = window.SA_GROUPS, MORE = window.SA_MORE;
  const STATUS = { b: 'Bygget før', k: 'Kan kobles på', p: 'Kan koste ekstra', t: 'Tjekkes først' };
  const NOTES = window.SA_NOTES, note = n => NOTES[n] ? NOTES[n][EN ? 1 : 0] : '';

  const ICON = {
    energi: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
    bil: '<path d="M4 16v-3l2-5h12l2 5v3M4 16h16v2.5M4 16v2.5M7 13h10"/><circle cx="7.5" cy="16" r=".6"/><circle cx="16.5" cy="16" r=".6"/>',
    lys: '<path d="M9 17h6M10 20h4M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2V17h5.4v-1.200c0-.8.3-1.500.9-2A6 6 0 0 0 12 3z"/>',
    klima: '<path d="M10 13.500V5a2 2 0 1 1 4 0v8.500a4 4 0 1 1-4 0zM12 9v8"/>',
    gardin: '<path d="M4 4h16M5 4v14M19 4v14M5 8h14M5 12h14M12 12v5"/><circle cx="12" cy="18.500" r="1.200"/>',
    laas: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 14.500v2"/>',
    kamera: '<path d="M4 8h11v9H4zM15 11l5-2.500v8L15 14"/>',
    robot: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.500"/><path d="M6 7.500h12"/>',
    hvide: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="13.500" r="4"/><path d="M8 6.500h3"/>',
    lyd: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
    styring: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9.500 9v3M14.500 9v3M12 15v1.500"/>',
    net: '<path d="M4 10a12 12 0 0 1 16 0M7 13.500a7.500 7.500 0 0 1 10 0M10 17a3 3 0 0 1 4 0"/>',
    dag: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    andet: '<path d="M12 5v14M5 12h14"/>'
  };
  const icon = id => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICON[id]; return s; };

  /* Flisen, som hver gruppe giver på telefonen. */
  const TILE = {
    energi: { title: 'Strøm lige nu', value: '0,84 kr', extra: 'Batteri 78 %', kind: 'graph' },
    bil: { title: 'Bilen', value: '64 %', extra: 'Klar kl. 7', kind: 'toggle', on: 'Lader, når det er billigst', off: 'Lader ikke' },
    lys: { title: 'Stuen', value: '', kind: 'dim' },
    klima: { title: 'Varme', value: '21,5°', kind: 'temp' },
    gardin: { title: 'Gardiner', kind: 'toggle', on: 'Nede', off: 'Oppe' },
    laas: { title: 'Hoveddør', kind: 'toggle', on: 'Låst', off: 'Åben' },
    kamera: { title: 'Indkørsel', value: 'Alt er roligt', kind: 'cam' },
    robot: { title: 'Robotten', kind: 'toggle', on: 'Kører', off: 'I dock' },
    hvide: { title: 'Opvasker', value: 'Færdig 22:40', kind: 'bar' },
    lyd: { title: 'Musik', kind: 'toggle', on: 'Spiller i stuen', off: 'På pause' },
    styring: { title: 'Sluk alt', kind: 'toggle', on: '3 stik er tændt', off: 'Alt er slukket' },
    net: { title: 'WiFi', value: '14 enheder', kind: 'plain' },
    dag: { title: 'I morgen', value: 'Tandlæge 10:30', kind: 'plain' },
    andet: { title: 'Mere udstyr', value: '', kind: 'plain' }
  };
  const STYLES = [
    { id: 'aurora', name: 'Aurora', text: 'Mørkt glas og levende lys', acc: 0 },
    { id: 'nordisk', name: 'Nordisk', text: 'Lyst, roligt og enkelt', acc: 1 },
    { id: 'panel', name: 'Kontrolpanel', text: 'Alt på én skærm', acc: 3 },
    { id: 'nem', name: 'Nem', text: 'Store knapper og få ord', acc: 1 }
  ];
  const ACCENTS = [['Mint', '#7fe7c0'], ['Blå', '#5b9dff'], ['Violet', '#b79bff'], ['Rav', '#ffb547'], ['Koral', '#ff7f6b']];
  const WIDE = new Set(['energi', 'lys', 'kamera']);
  const PRESETS = {
    sol: ['Growatt', 'Elpriser time for time', 'Tesla', 'Zaptec', 'Mitsubishi MELCloud'],
    hygge: ['Philips Hue', 'Aqara', 'Sonos', 'Velux', 'Samsung-tv'],
    hus: ['Growatt', 'Tesla', 'Philips Hue', 'Daikin', 'Yale', 'Reolink', 'Roborock', 'Bosch Home Connect', 'Sonos', 'Velux', 'UniFi', 'Google Kalender']
  };

  const known = new Map();
  GROUPS.forEach(g => g.items.forEach(([name, status]) => known.set(name, { name, status, group: g.id })));
  MORE.forEach(name => { if (!known.has(name)) known.set(name, { name, status: 'k', group: 'andet' }); });
  const picked = new Set(['Growatt', 'Tesla', 'Philips Hue', 'Daikin', 'Yale', 'Sonos']);
  const own = new Set();
  let style = 'aurora', accent = 0, accentTouched = false;
  const tileState = { bil: true, laas: true, gardin: false, robot: false, lyd: true, styring: true, lys: true, dim: 60, temp: 21.5 };

  /* ---- Udstyr ---- */
  function chip(name) {
    const d = known.get(name), b = el('button', 'sa-chip');
    b.type = 'button'; b.dataset.name = name;
    b.append(el('i', 's-' + d.status), document.createTextNode(T(name)));
    b.setAttribute('aria-pressed', String(picked.has(name)));
    b.setAttribute('aria-label', T(name) + ', ' + T(STATUS[d.status]));
    b.title = T(STATUS[d.status]);
    return b;
  }
  function drawGroups() {
    const wide = matchMedia('(min-width:900px)').matches;
    $('#groups').replaceChildren(...GROUPS.map((g, i) => {
      const d = el('details', 'sa-group'); d.open = wide || i < 2; d.dataset.group = g.id;
      const s = el('summary'); s.append(icon(g.id), el('b', '', T(g.name)), el('span', 'sa-num'));
      const c = el('div', 'sa-chips'); c.append(...g.items.map(([n]) => chip(n)));
      const w = el('ul', 'sa-notes'); w.setAttribute('aria-live', 'polite'); d.append(s, c, w); return d;
    }));
    $('#more-title').textContent = EN ? `See ${MORE.length} more brands from A to Z` : `Se ${MORE.length} mærker mere fra A til Å`;
  }
  $('#more').addEventListener('toggle', () => { if ($('#more').open && !$('#more-list').childElementCount) $('#more-list').append(...MORE.map(chip)); });
  function search() {
    const q = $('#q').value.trim().toLocaleLowerCase('da');
    $('#more').hidden = !!q;
    document.querySelectorAll('.sa-group').forEach(d => {
      let hits = 0;
      d.querySelectorAll('.sa-chip').forEach(b => { const hit = !q || b.dataset.name.toLocaleLowerCase('da').includes(q) || b.textContent.toLocaleLowerCase('da').includes(q); b.hidden = !hit; hits += hit; });
      d.hidden = !hits;
      if (q) { if (d.dataset.was == null) d.dataset.was = d.open ? '1' : ''; d.open = true; }
      else if (d.dataset.was != null) { d.open = !!d.dataset.was; delete d.dataset.was; }
    });
    const box = $('#found'); box.replaceChildren();
    if (!q) return;
    const extra = MORE.filter(n => n.toLocaleLowerCase('da').includes(q)).slice(0, 24);
    if (extra.length) { box.append(el('span', '', T('Gennem Home Assistant:'))); const c = el('span', 'sa-chips'); c.append(...extra.map(chip)); box.append(c); }
    if (!extra.length && ![...document.querySelectorAll('.sa-group')].some(d => !d.hidden)) {
      const raw = $('#q').value.trim().slice(0, 40), b = el('button', 'sa-add', EN ? `Add “${raw}” anyway` : `Skriv “${raw}” på sedlen alligevel`);
      b.type = 'button'; b.addEventListener('click', () => { if (!known.has(raw)) { known.set(raw, { name: raw, status: 't', group: 'andet' }); own.add(raw); } picked.add(raw); $('#q').value = ''; search(); update(); });
      box.append(el('span', '', T('Vi har ikke mærket på listen. Vi undersøger det gerne.')), b);
    }
  }
  $('#q').addEventListener('input', search);
  document.addEventListener('click', e => {
    const b = e.target.closest('.sa-chip'); if (!b) return;
    const n = b.dataset.name; picked.has(n) ? picked.delete(n) : picked.add(n); update(known.get(n).group);
  });
  document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { picked.clear(); PRESETS[b.dataset.preset].forEach(n => picked.add(n)); update(); }));

  /* ---- Telefonen ---- */
  const inGroup = id => [...picked].filter(n => known.get(n).group === id);
  function toggle(id, t) {
    const on = tileState[id], b = el('button', 'sa-switch'); b.type = 'button';
    b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(on)); b.setAttribute('aria-label', T(t.title));
    b.append(el('i')); b.addEventListener('click', () => { tileState[id] = !on; drawPhone(id); }); return b;
  }
  const dec = n => EN ? n.toFixed(1) : n.toFixed(1).replace('.', ',');
  function tile(id, wide) {
    const t = TILE[id], n = el('article', 'sa-tile t-' + id + (wide ? ' wide' : '') + (t.kind === 'toggle' || t.kind === 'dim' ? ' sw' : '')), names = inGroup(id);
    n.dataset.tile = id;
    const head = el('div', 'sa-th'); head.append(icon(id), el('b', '', T(t.title))); n.append(head);
    const val = el('p', 'sa-val'); n.append(val);
    if (t.kind === 'toggle') { const on = tileState[id]; n.classList.toggle('on', on); val.textContent = t.value || T(on ? t.on : t.off); if (t.value) n.append(el('p', 'sa-ex', T(on ? t.on : t.off))); head.append(toggle(id, t)); }
    else if (t.kind === 'dim') {
      const on = tileState.lys; n.classList.toggle('on', on); val.textContent = on ? tileState.dim + ' %' : T('Slukket'); head.append(toggle('lys', t));
      const r = el('input'); r.type = 'range'; r.min = 5; r.max = 100; r.value = tileState.dim; r.style.setProperty('--v', tileState.dim + '%'); r.setAttribute('aria-label', T('Lysstyrke'));
      r.addEventListener('input', () => { tileState.dim = +r.value; tileState.lys = true; r.style.setProperty('--v', r.value + '%'); val.textContent = r.value + ' %'; n.classList.add('on'); n.querySelector('.sa-switch').setAttribute('aria-checked', 'true'); }); n.append(r);
    } else if (t.kind === 'temp') {
      val.textContent = dec(tileState.temp) + '°'; const w = el('div', 'sa-pm');
      [['−', -.5, 'Skru ned'], ['+', .5, 'Skru op']].forEach(([s, d, l]) => { const b = el('button', '', s); b.type = 'button'; b.setAttribute('aria-label', T(l)); b.addEventListener('click', () => { tileState.temp = Math.min(26, Math.max(16, tileState.temp + d)); val.textContent = dec(tileState.temp) + '°'; }); w.append(b); }); n.append(w);
    } else if (t.kind === 'graph') {
      val.textContent = EN ? 'DKK 0.84' : t.value; n.append(el('p', 'sa-ex', EN ? 'Battery 78%' : t.extra));
      const g = el('div', 'sa-graph'); g.setAttribute('aria-hidden', 'true'); [38, 30, 24, 22, 28, 46, 78, 92, 70, 48, 36, 30, 28, 34, 52, 80, 100, 88, 60, 44].forEach((h, i) => { const b = el('i', i === 3 ? 'low' : ''); b.style.height = h + '%'; g.append(b); }); n.append(g);
    } else if (t.kind === 'cam') { val.textContent = T(t.value); const c = el('div', 'sa-camview'); c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<svg viewBox="0 0 200 84" preserveAspectRatio="xMidYMid slice"><rect width="200" height="84" fill="#22323b"/><circle cx="160" cy="16" r="6" fill="#f1ead2"/><path d="M0 50h200v34H0z" fill="#33454c"/><path d="M84 84 98 50h14l34 34z" fill="#55686f"/><path d="M22 52V28l24-14 24 14v24z" fill="#8d9c9a"/><path d="M17 30 46 12l29 18" fill="none" stroke="#1a252b" stroke-width="4"/><rect x="33" y="33" width="10" height="10" fill="#ffd98a"/><rect x="50" y="35" width="10" height="17" fill="#3d2d25"/><path d="M116 62c1-6 5-9 11-9h9c5 0 8 3 11 7l7 2v7h-38z" fill="#b9c6c9"/><circle cx="125" cy="69" r="4" fill="#12191d"/><circle cx="147" cy="69" r="4" fill="#12191d"/></svg>'; n.append(c); }
    else if (t.kind === 'bar') { val.textContent = T(t.value); const b = el('div', 'sa-prog'); b.append(el('i')); n.append(b); }
    else val.textContent = id === 'andet' ? names.slice(0, 3).join(', ') : T(t.value);
    const src = el('p', 'sa-src', names.length > 2 ? names.slice(0, 2).map(T).join(', ') + ' +' + (names.length - 2) : names.map(T).join(EN ? ' and ' : ' og ')); if (id !== 'andet') n.append(src);
    return n;
  }
  function drawPhone(changed) {
    const ids = [...GROUPS.map(g => g.id), 'andet'].filter(id => inGroup(id).length), box = $('#p-tiles');
    /* Brede fliser først i hver række. Er der et ulige antal smalle, bliver den sidste bred, så der ikke er huller. */
    const small = ids.filter(id => !WIDE.has(id)), last = small.length % 2 ? small[small.length - 1] : null;
    const order = []; let row = [];
    ids.forEach(id => { if (WIDE.has(id) || id === last) { if (row.length) { (order.held ||= []).push(id); } else order.push(id); } else { row.push(id); if (row.length === 2) { order.push(...row, ...(order.held || [])); order.held = null; row = []; } } });
    order.push(...row, ...(order.held || []));
    box.replaceChildren(...order.map(id => tile(id, WIDE.has(id) || id === last)));
    if (!ids.length) box.append(el('p', 'sa-empty', T('Vælg det første stykke udstyr, så dukker det op her.')));
    if (changed) { const t = box.querySelector(`[data-tile="${changed}"]`); if (t) { t.classList.add('new'); const top = t.offsetTop - 60; if (top < box.scrollTop || t.offsetTop + t.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top; } }
  }

  /* ---- Design ---- */
  function drawStyles() {
    $('#styles').replaceChildren(...STYLES.map(s => {
      const b = el('button', 'sa-style st-' + s.id); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.style = s.id;
      const pic = el('span', 'sa-mini'); pic.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 5; i++) pic.append(el('i'));
      b.append(pic, el('b', '', T(s.name)), el('span', '', T(s.text)));
      b.addEventListener('click', () => { style = s.id; if (!accentTouched) accent = s.acc; update(); }); return b;
    }));
    $('#accents').replaceChildren(...ACCENTS.map(([n, c], i) => { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', T(n)); b.style.setProperty('--c', c); b.addEventListener('click', () => { accent = i; accentTouched = true; update(); }); return b; }));
    [['#styles', '[role=radio]'], ['#accents', '[role=radio]']].forEach(([g, r]) => $(g).addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault();
      const all = [...$(g).querySelectorAll(r)], next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length]; next.focus(); next.click();
    }));
  }
  $('#app-name').value = T('Vores hjem');
  $('#app-name').addEventListener('input', () => update());

  /* ---- Ønskeseddel ---- */
  const appName = () => $('#app-name').value.trim() || T('Vores hjem');
  const styleName = () => T(STYLES.find(s => s.id === style).name) + ', ' + T(ACCENTS[accent][0]).toLocaleLowerCase('da');
  const devices = () => [...GROUPS.map(g => g.id), 'andet'].flatMap(inGroup);
  const unsure = () => devices().filter(n => known.get(n).status === 't');
  const noteLines = list => list.filter(note).map(n => T(n) + ': ' + note(n));
  function text() {
    const w = $('#wish').value.trim(), L = [T('Ønskeseddel til en special-app'), '', T('Appens navn') + ': ' + appName(), T('Design') + ': ' + styleName(), '', T('Udstyr') + ':'];
    [...GROUPS, { id: 'andet', name: 'Mere udstyr' }].forEach(g => { const n = inGroup(g.id); if (n.length) L.push('- ' + T(g.name) + ': ' + n.map(T).join(', ')); });
    if (noteLines(devices()).length) L.push('', T('Godt at vide om dit valg') + ':', ...noteLines(devices()).map(s => '- ' + s));
    if (unsure().length) L.push('', T('Tjekkes først') + ': ' + unsure().map(T).join(', '));
    L.push('', T('Hvad skal appen kunne?'), w || '-'); return L.join('\n');
  }
  const say = s => { $('#send-status').textContent = T(s); };
  $('#send').addEventListener('click', () => {
    if (!devices().length) return say('Vælg mindst ét stykke udstyr først.');
    location.href = 'mailto:' + MAIL_TO + '?subject=' + encodeURIComponent(T('Special-app') + ': ' + appName()) + '&body=' + encodeURIComponent(text().replace(/\n/g, '\r\n'));
    say('Din mail åbner nu. Den er først sendt, når du trykker send i mailen.');
  });
  $('#copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(text()); say('Teksten er kopieret.'); } catch { say('Kunne ikke kopiere. Markér teksten på siden i stedet.'); } });

  /* ---- Fælles opdatering ---- */
  function update(changed) {
    document.querySelectorAll('.sa-chip').forEach(b => b.setAttribute('aria-pressed', String(picked.has(b.dataset.name))));
    document.querySelectorAll('.sa-group').forEach(d => { const c = inGroup(d.dataset.group).length, n = d.querySelector('.sa-num'), all = d.querySelectorAll('.sa-chip').length; n.textContent = c ? (EN ? `${c} selected` : `${c} valgt`) : String(all); n.classList.toggle('on', !!c); const w = d.querySelector('.sa-notes'); w.replaceChildren(...inGroup(d.dataset.group).filter(note).map(x => { const li = el('li'); li.append(el('b', '', T(x) + ': '), note(x)); return li; })); w.hidden = !w.childElementCount; });
    document.querySelectorAll('.sa-style').forEach(b => { const on = b.dataset.style === style; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    document.querySelectorAll('#accents button').forEach((b, i) => { b.setAttribute('aria-checked', String(i === accent)); b.tabIndex = i === accent ? 0 : -1; });
    const p = $('#phone'); p.dataset.style = style; p.style.setProperty('--acc', ACCENTS[accent][1]);
    const n = devices().length, h = new Date().getHours();
    $('#p-hello').textContent = T(h < 5 ? 'Godnat' : h < 10 ? 'Godmorgen' : h < 18 ? 'Goddag' : 'Godaften');
    $('#p-name').textContent = appName();
    $('#p-count').textContent = EN ? `${n} connected` : `${n} ting er koblet på`;
    $('#bar-count').textContent = EN ? `${n} selected` : `${n} valgt`;
    $('#slip-devices').textContent = n ? devices().map(T).join(', ') : T('Du har ikke valgt noget udstyr endnu.');
    $('#slip-style').textContent = appName() + '. ' + T('Design') + ': ' + styleName() + '.';
    $('#slip-check').textContent = unsure().length ? T('Tjekkes først') + ': ' + unsure().map(T).join(', ') + '.' : ''; $('#slip-check').hidden = !unsure().length;
    const ln = devices().filter(note), box = $('#slip-notes'); box.replaceChildren(...ln.map(x => { const li = el('li'); li.append(el('b', '', T(x) + ': '), note(x)); return li; })); $('#slip-notes-wrap').hidden = !ln.length;
    drawPhone(changed);
  }
  const clock = () => { $('#p-clock').textContent = new Date().toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' }).replace('.', ':'); };

  document.querySelectorAll('[data-mail=on]').forEach(n => { n.hidden = !MAIL_READY; });
  document.querySelectorAll('[data-mail=off]').forEach(n => { n.hidden = MAIL_READY; });
  $('#copy').className = MAIL_READY ? 'button dark' : 'button lime';
  drawGroups(); drawStyles(); update(); clock(); setInterval(clock, 20000);
  /* Bjælken nederst på mobil er kun fremme, når telefonen er ude af syne. */
  if ('IntersectionObserver' in window) { const seen = new Map(), io = new IntersectionObserver(es => { es.forEach(e => seen.set(e.target, e.isIntersecting)); $('#bar').classList.toggle('show', !seen.get($('#telefon')) && !!seen.get($('.sa-steps'))); }, { rootMargin: '-80px 0px -80px 0px' }); io.observe($('#telefon')); io.observe($('.sa-steps')); }

  /* ---- Menu ---- */
  const mt = $('.menu-toggle'), nav = $('#main-nav');
  const menu = open => { mt.setAttribute('aria-expanded', String(open)); mt.setAttribute('aria-label', T(open ? 'Luk menu' : 'Åbn menu')); mt.textContent = open ? '✕' : '☰'; nav.classList.toggle('open', open); };
  mt.addEventListener('click', () => menu(mt.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && mt.getAttribute('aria-expanded') === 'true') { menu(false); mt.focus(); } });
})();
