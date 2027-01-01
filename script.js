(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); };

  /* ---------- theme ---------- */
  $('#theme').onclick = () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
    document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#0b0f1a' : '#f6f7fb';
  };

  /* ---------- mobile menu ---------- */
  const nav = $('#nav'), burger = $('#burger');
  burger.onclick = () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); };
  $$('#menu a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

  /* ---------- scroll progress + active link ---------- */
  const bar = $('#progress');
  addEventListener('scroll', () => {
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
  }, { passive: true });
  const links = $$('#menu a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* ---------- reveal + counters ---------- */
  const count = (el) => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '';
    // "48h → 1h": count down the first number but keep the suffix as written
    if (reduced) { el.textContent = end + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const tick = (t) => {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('[data-count]', e.target).forEach(count);
    if (e.target.dataset.count) count(e.target);
    io.unobserve(e.target);
  }), { threshold: .15 });
  $$('.reveal').forEach(el => io.observe(el));
  $$('.hero-stats b').forEach(el => io.observe(el));

  /* ---------- typed roles ---------- */
  const words = ['cloud data platforms.', 'Medallion lakehouses.', 'real-time streaming pipelines.', 'FinOps-aware BigQuery.', 'reliable, observable systems.'];
  const typed = $('#typed');
  if (reduced) typed.textContent = words[0];
  else {
    let w = 0, c = 0, del = false;
    (function loop() {
      const word = words[w];
      typed.textContent = word.slice(0, c);
      if (!del && c === word.length) { del = true; return setTimeout(loop, 1600); }
      if (del && c === 0) { del = false; w = (w + 1) % words.length; return setTimeout(loop, 350); }
      c += del ? -1 : 1;
      setTimeout(loop, del ? 25 : 55);
    })();
  }

  /* ---------- spotlight ---------- */
  addEventListener('pointermove', e => {
    document.documentElement.style.setProperty('--mx', e.clientX + 'px');
    document.documentElement.style.setProperty('--my', e.clientY + 'px');
  }, { passive: true });

  /* ---------- animated background: drifting data nodes ---------- */
  const cv = $('#bg'), ctx = cv.getContext('2d');
  let W, H, pts = [], mouse = { x: -999, y: -999 };
  const resize = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.width = innerWidth * d; H = cv.height = innerHeight * d;
    cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    const n = Math.min(90, Math.floor(innerWidth * innerHeight / 18000));
    pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35 * d, vy: (Math.random() - .5) * .35 * d }));
    cv.dataset.d = d;
  };
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', e => { const d = +cv.dataset.d; mouse.x = e.clientX * d; mouse.y = e.clientY * d; }, { passive: true });
  const draw = () => {
    const d = +cv.dataset.d, light = document.documentElement.dataset.theme === 'light';
    const rgb = light ? '79,70,229' : '129,140,248', link = 140 * d;
    ctx.clearRect(0, 0, W, H);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, md = Math.hypot(dx, dy);
      if (md < 120 * d) { p.x += dx / md * 1.2; p.y += dy / md * 1.2; }
      ctx.fillStyle = `rgba(${rgb},.7)`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.8 * d, 0, 7); ctx.fill();
    }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < link) { ctx.strokeStyle = `rgba(${rgb},${(1 - dist / link) * .25})`; ctx.lineWidth = d; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    if (!reduced) requestAnimationFrame(draw);
  };
  draw();

  /* ---------- savings estimator ---------- */
  const SCAN_RATE = 6.25, STOR_RATE = 20; // $/TB scanned, $/TB-month active logical storage (public list rates)
  const fmt = n => '$' + Math.round(n).toLocaleString('en-US');
  const calc = () => {
    const s = +$('#scan').value, g = +$('#stor').value;
    $('#scanv').textContent = s.toLocaleString(); $('#storv').textContent = g.toLocaleString();
    const a = s * SCAN_RATE * .35, b = g * STOR_RATE * .30;
    $('#o1').textContent = fmt(a); $('#o2').textContent = fmt(b); $('#o3').textContent = fmt((a + b) * 12);
  };
  $('#scan').oninput = $('#stor').oninput = calc; calc();

  /* ---------- architecture explorer ---------- */
  const info = {
    src: ['Sources & ingestion', 'Batch and CDC ingestion from SaaS and databases plus HTTP event collectors.', ['Airbyte & Fivetran ELT with retries and checkpointing', 'Schema contracts at the door (+10% dataset accuracy)', '50GB+/day at 99.9% uptime'], ['Airbyte', 'Fivetran', 'HTTP', 'Python']],
    ingest: ['Pub/Sub', 'Decoupled, durable event transport between producers and consumers.', ['HTTP → Pub/Sub entrypoint for consumer events', 'Backbone for async GDPR/DSR erasure fan-out', 'Replay guards for safe reprocessing'], ['Pub/Sub', 'Cloud Run', 'Cloud Functions']],
    stream: ['Dataflow / Apache Beam', 'Fault-tolerant streaming transforms with memory-tuned workers.', ['Checkpointing and retry strategies', 'FastAvro serialization for CRM payloads'], ['Dataflow', 'Apache Beam', 'FastAvro']],
    lake: ['BigQuery Medallion Lakehouse', 'Bronze → Silver → Gold layers across 45+ tables and 12M+ profiles, zero SLA breaches.', ['35% less scan via partition pruning, clustering and slot profiling', '30% less active storage via TTL/retention jobs', 'CDC merges, dimensional modeling, ARRAY<STRUCT>'], ['BigQuery', 'dbt Core', 'SQL', 'FinOps']],
    serve: ['Activation & serving', 'Getting trusted data to people and downstream tools.', ['Braze Currents ingestion and sync pipeline on Composer 2 with FastAvro', 'Delta-state tracking, 75-object batching and replay guards', 'Prevents duplicate customer outreach'], ['FastAPI', 'Braze', 'Pydantic']],
    orch: ['Cloud Composer 2 (Airflow)', 'Orchestration for batch, validation and sync workloads across regions.', ['Modular DAGs across three markets', 'Backfill-friendly, idempotent task design'], ['Airflow', 'Composer 2', 'Python']],
    dq: ['Quality & observability', 'Detect problems in an hour, not two days.', ['Incident detection from 48h to hourly via Z-score (Z > 2.5) anomaly SQL', 'Mandatory-field schema contracts and error-bucket quarantine on UK e-commerce feeds', '40% lower incident resolution time with Prometheus, Grafana and Cloud Monitoring alerts (non-profit platform)'], ['Great Expectations', 'Grafana', 'Prometheus', 'Data Contracts']],
    priv: ['Privacy & governance', 'Compliance automated rather than audited by hand.', ['Async erasure and rectification handler on Cloud Run fanning out to BigQuery, OneTrust, Braze and Lytics', 'Passed UAT and the internal compliance release', 'Field-level tokenisation, column masking and least-privilege IAM'], ['GDPR / DSR', 'asyncio', 'PII masking']],
    iac: ['IaC & CI/CD', 'Everything reproducible, gated and reviewed.', ['Modular Terraform on GCP: 30% faster rollouts', 'Pytest and SQLFluff gates in GitLab CI / GitHub Actions', 'Docker-packaged services'], ['Terraform', 'GitLab CI', 'GitHub Actions', 'Docker']]
  };
  const detail = $('#detail');
  const nodes = $$('.node');
  const renderDetail = (k) => {
    const [t, d, bullets, tags] = info[k];
    nodes.forEach(n => n.classList.toggle('active', n.dataset.k === k));
    detail.innerHTML = `<h3></h3><p></p><ul></ul><div class="tags"></div>`;
    $('h3', detail).textContent = t; $('p', detail).textContent = d;
    bullets.forEach(b => { const li = document.createElement('li'); li.textContent = b; $('ul', detail).append(li); });
    tags.forEach(x => { const s = document.createElement('span'); s.className = 'tag'; s.textContent = x; $('.tags', detail).append(s); });
  };
  // keep the panel the same height for every node: size it to the tallest content
  const sizeDetail = () => {
    const keep = $('.node.active')?.dataset.k || 'lake';
    detail.style.minHeight = '0px';
    let max = 0;
    Object.keys(info).forEach(k => { renderDetail(k); max = Math.max(max, detail.offsetHeight); });
    detail.style.minHeight = max + 'px';
    renderDetail(keep);
  };
  let swapTimer = 0, current = 'lake';
  const show = (k) => {
    if (k === current && detail.dataset.ready) return;
    current = k; nodes.forEach(n => n.classList.toggle('active', n.dataset.k === k));
    if (reduced || !detail.dataset.ready) { renderDetail(k); return; }
    clearTimeout(swapTimer);
    const out = detail.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6px)' }], { duration: 140, easing: 'ease-in', fill: 'forwards' });
    swapTimer = setTimeout(() => {
      out.cancel(); renderDetail(k);
      detail.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
      $$('h3,p,li,.tag', detail).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(i * 28, 280), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    }, 140);
  };
  renderDetail('lake'); sizeDetail(); detail.dataset.ready = '1';
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(sizeDetail, 150); });
  document.fonts && document.fonts.ready.then(sizeDetail);
  const phone = matchMedia('(max-width:860px)');
  const reveal = el => { const r = el.getBoundingClientRect(); if (r.top < 130 || r.bottom > innerHeight - 10) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); };
  nodes.forEach(n => n.onclick = () => { show(n.dataset.k); $('.arch').classList.add('explored'); if (phone.matches) setTimeout(() => reveal(detail), 60); });

  let firing = false;
  $('#fire').onclick = async () => {
    if (firing) return; firing = true;
    const seq = $$('#flow > *'); const st = $('#fire-status');
    if (matchMedia('(max-width:860px)').matches) { const f = $('#flow').getBoundingClientRect(); if (f.top < 140 || f.bottom > innerHeight) $('#flow').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); }
    const msgs = ['Event received over HTTP', 'Published to Pub/Sub', 'Transformed in Dataflow', 'Landed in BigQuery (Bronze → Gold)', 'Synced to downstream CRM in <1 min'];
    seq.forEach(x => x.classList.remove('lit'));
    for (let i = 0; i < seq.length; i++) {
      seq[i].classList.add('lit');
      if (i % 2 === 0) st.textContent = msgs[i / 2];
      await new Promise(r => setTimeout(r, reduced ? 0 : 450));
    }
    st.textContent = 'Delivered';
    setTimeout(() => { seq.forEach(x => x.classList.remove('lit')); st.textContent = 'Idle'; firing = false; }, 1600);
  };

  /* ---------- experience accordion ---------- */
  $$('.job-head').forEach(h => h.onclick = () => {
    const job = h.parentElement, o = job.classList.toggle('open');
    h.setAttribute('aria-expanded', o);
  });

  /* ---------- skills ---------- */
  const skills = {
    gcp: ['GCP', 'BigQuery', 'Procedural SQL', 'Storage Read API', 'Partitioning & Clustering', 'Slot / FinOps Profiling', 'ARRAY<STRUCT>', 'Cloud Composer 2', 'Cloud Dataflow', 'Pub/Sub', 'Cloud Run', 'Cloud Functions', 'GCS', 'Medallion Lakehouse', 'CDC Merges', 'Dimensional Modeling'],
    eng: ['Python', 'Asyncio', 'FastAPI', 'Pydantic', 'SQLAlchemy', 'SQL', 'Window Functions', 'CTEs', 'dbt Core', 'Apache Beam', 'Airbyte', 'Fivetran', 'FastAvro', 'Flutter / Dart'],
    ops: ['Terraform', 'Docker', 'GitLab CI/CD', 'GitHub Actions', 'Pytest', 'SQLFluff', 'Great Expectations', 'Data Contracts', 'Prometheus', 'Grafana', 'GDPR / DSR'],
    ai: ['Claude Code', 'Antigravity', 'Cursor']
  };
  const cloud = $('#cloud');
  Object.entries(skills).forEach(([g, list]) => list.forEach(n => {
    const s = document.createElement('span'); s.className = 'skill'; s.dataset.g = g; s.textContent = n; cloud.append(s);
  }));
  $('#filters').onclick = e => {
    const b = e.target.closest('.chip'); if (!b) return;
    $$('.chip').forEach(c => { c.classList.toggle('active', c === b); c.setAttribute('aria-pressed', c === b); });
    $$('.skill').forEach(s => s.classList.toggle('dim', b.dataset.f !== 'all' && s.dataset.g !== b.dataset.f));
    if (matchMedia('(max-width:860px)').matches) { const first = $('.skill:not(.dim)'); if (first) { const r = first.getBoundingClientRect(); if (r.top > innerHeight - 80 || r.top < 120) first.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); } }
  };

  /* ---------- case-study viewer: zoom from card, one at a time ---------- */
  const dlg = $('#case'), panel = $('#case-panel'), body = $('#case-body');
  const cards = $$('.project');
  let cur = -1, busy = false;
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  const fill = i => {
    const c = cards[i];
    body.innerHTML = '';
    const k = document.createElement('p'); k.className = 'kicker'; k.textContent = $('.kicker', c).textContent;
    const h = document.createElement('h3'); h.id = 'case-title'; h.textContent = $('h3', c).textContent;
    const r = $('.result', c).cloneNode(true), t = $('.tags', c).cloneNode(true);
    const d = document.createElement('div'); d.className = 'case-detail'; d.innerHTML = $('.case-content', c).innerHTML;
    body.append(k, h, r, t, d);
    $('#case-count').textContent = (i + 1) + ' / ' + cards.length;
    body.scrollTop = 0;
  };
  const flip = (from, to, opts) => {
    const dx = from.left - to.left, dy = from.top - to.top, sx = from.width / to.width, sy = from.height / to.height;
    return panel.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, opacity: .4, borderRadius: '28px' }, { transform: 'none', opacity: 1, borderRadius: '28px' }], opts);
  };
  const openCase = i => {
    if (busy) return; cur = i; fill(i);
    dlg.showModal(); document.documentElement.style.overflow = 'hidden';
    if (reduced) return;
    busy = true;
    const from = cards[i].getBoundingClientRect(), to = panel.getBoundingClientRect();
    dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    flip(from, to, { duration: 460, easing: ease }).finished.then(() => busy = false, () => busy = false);
    $$('#case-body > *').forEach((el, n) => el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 160 + n * 45, easing: ease, fill: 'backwards' }));
  };
  const closeCase = async () => {
    if (busy || !dlg.open) return;
    const card = cards[cur];
    if (!reduced) {
      busy = true;
      card.scrollIntoView({ block: 'nearest' });
      const from = panel.getBoundingClientRect(), to = card.getBoundingClientRect();
      const dx = to.left - from.left, dy = to.top - from.top;
      dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
      await panel.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${to.width / from.width},${to.height / from.height})`, opacity: .2 }], { duration: 360, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished.catch(() => {});
      busy = false;
    }
    dlg.getAnimations().forEach(a => a.cancel()); panel.getAnimations().forEach(a => a.cancel());
    dlg.close();
  };
  const step = dir => {
    if (busy) return; cur = (cur + dir + cards.length) % cards.length;
    const els = $$('#case-body, .case-count'); 
    body.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-24 * dir}px)` }], { duration: reduced ? 0 : 160, easing: 'ease-in' }).finished.then(() => {
      fill(cur);
      body.animate([{ opacity: 0, transform: `translateX(${24 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: reduced ? 0 : 260, easing: ease });
    });
  };
  cards.forEach((c, i) => {
    c.addEventListener('click', e => { if (e.target.closest('a')) return; openCase(i); });
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCase(i); } });
  });
  $('#case-back').onclick = closeCase;
  $('#case-prev').onclick = () => step(-1);
  $('#case-next').onclick = () => step(1);
  dlg.addEventListener('cancel', e => { e.preventDefault(); closeCase(); });           // Esc
  dlg.addEventListener('click', e => { if (e.target === dlg) closeCase(); });            // backdrop
  dlg.addEventListener('close', () => { document.documentElement.style.overflow = ''; if (cards[cur]) cards[cur].focus({ preventScroll: true }); });
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); });

  /* ---------- keyboard: arrow keys inside groups, Esc closes menu ---------- */
  const rove = (container, sel) => container.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    const items = $$(sel, container), i = items.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    items[n].focus();
  });
  rove($('#filters'), '.chip');
  rove($('#flow'), '.node');
  rove($('.flow.lower'), '.node');
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); burger.focus(); }
  });
  // job accordions: link button to panel for assistive tech
  $$('.job').forEach((j, i) => { const b = $('.job-head', j), p = $('.job-body', j); p.id = 'job-' + i; b.setAttribute('aria-controls', p.id); });
  // current section in nav
  const spy2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(l => l.toggleAttribute('aria-current', l.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(x => spy2.observe(x));

  /* ---------- contact (mailto, no backend) ---------- */
  $('#form').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const body = `${f.get('msg')}\n\n— ${f.get('name')} (${f.get('email')})`;
    location.href = `mailto:achintyashukla@gmail.com?subject=${encodeURIComponent('Portfolio enquiry from ' + f.get('name'))}&body=${encodeURIComponent(body)}`;
    toast('Opening your email app…');
  };
  $('#yr').textContent = new Date().getFullYear();
  $('#top').onclick = () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });

  /* ---------- command palette (Ctrl/⌘ + K, or "/") ---------- */
  const pal = $('#palette'), pq = $('#pq'), pl = $('#plist');
  const cmds = [
    ['Go to About', '#about'], ['Go to Impact', '#impact'], ['Go to Architecture', '#pipeline'],
    ['Go to Experience', '#experience'], ['Go to Toolbox', '#skills'], ['Go to Contact', '#contact'],
    ['Toggle theme', () => $('#theme').click(), 'T'],
    ['Download résumé', () => { const a = document.createElement('a'); a.href = 'assets/Achintya_Shukla_Resume.pdf'; a.download = ''; a.click(); }],
    ['Send an email', 'mailto:achintyashukla@gmail.com'],
    ['Open LinkedIn', 'https://linkedin.com/in/achintyashukla'],
    ['Open GitHub', 'https://github.com/achintyashukla']
  ];
  let sel = 0, shown = cmds;
  const render = () => {
    pl.innerHTML = '';
    shown.forEach((c, i) => { const li = document.createElement('li'); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', i === sel); li.textContent = c[0]; if (c[2]) { const s = document.createElement('small'); s.textContent = c[2]; li.append(s); } if (i === sel) li.classList.add('sel'); li.onclick = () => run(c); pl.append(li); });
  };
  const run = c => {
    close();
    if (typeof c[1] === 'function') c[1]();
    else if (c[1].startsWith('#')) location.hash = c[1];
    else window.open(c[1], c[1].startsWith('mailto') ? '_self' : '_blank', 'noopener');
  };
  let lastFocus = null;
  const open = () => { lastFocus = document.activeElement; pal.hidden = false; pq.value = ''; shown = cmds; sel = 0; render(); pq.focus(); };
  const close = () => { pal.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); };
  $('#palette-open').onclick = open;
  pal.onclick = e => { if (e.target === pal) close(); };
  pq.oninput = () => { const q = pq.value.toLowerCase(); shown = cmds.filter(c => c[0].toLowerCase().includes(q)); sel = 0; render(); };
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? open() : close(); return; }
    if (pal.hidden) return;
    if (e.key === 'Tab') { e.preventDefault(); pq.focus(); }
    else if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % shown.length; render(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % shown.length; render(); }
    else if (e.key === 'Enter' && shown[sel]) run(shown[sel]);
  });
})();
