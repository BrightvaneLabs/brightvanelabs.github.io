/* Brightvane — site behaviour (no dependencies) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const EMAIL = 'brightvanelabs@gmail.com';
  // Web3Forms access key: public by design, it can only deliver form messages to EMAIL
  const FORM_KEY = '5992aadc-8e21-47c0-945d-ecc83dc0ff86';
  const sleep = ms => new Promise(r => setTimeout(r, reduceMotion.matches ? 0 : ms));

  /* ---------- Header ---------- */
  const header = $('#siteHeader');
  const onScroll = () => header && header.classList.toggle('scrolled', scrollY > 8);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mega menu ---------- */
  $$('.has-mega').forEach(item => {
    const trigger = $('.mega-trigger', item);
    let timer;
    const open = v => { item.classList.toggle('open', v); trigger.setAttribute('aria-expanded', v); };
    trigger.addEventListener('click', () => open(!item.classList.contains('open')));
    if (finePointer.matches) {
      item.addEventListener('pointerenter', () => { clearTimeout(timer); open(true); });
      item.addEventListener('pointerleave', () => { timer = setTimeout(() => open(false), 160); });
    }
    item.addEventListener('focusout', e => { if (!item.contains(e.relatedTarget)) open(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && item.classList.contains('open')) { open(false); trigger.focus(); } });
    document.addEventListener('click', e => { if (!item.contains(e.target)) open(false); });
  });

  /* ---------- Mobile drawer ---------- */
  const toggle = $('#menuToggle');
  if (toggle) {
    const setMenu = v => {
      header.classList.toggle('menu-open', v);
      toggle.setAttribute('aria-expanded', v);
      toggle.setAttribute('aria-label', v ? 'Close menu' : 'Open menu');
      document.documentElement.style.overflow = v ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => setMenu(!header.classList.contains('menu-open')));
    $$('#drawer a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    addEventListener('resize', () => { if (innerWidth > 1080) setMenu(false); });
  }

  /* ---------- Reveal fallback ---------- */
  if (!CSS.supports('animation-timeline: view()') && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('in'));
  }

  /* ---------- Card spotlight ---------- */
  if (finePointer.matches) {
    let raf = 0, last;
    document.addEventListener('pointermove', e => {
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const card = last.target.closest && last.target.closest('.card');
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${last.clientX - r.left}px`);
        card.style.setProperty('--my', `${last.clientY - r.top}px`);
      });
    }, { passive: true });
  }

  /* ---------- Particle vane hero ---------- */
  const canvas = $('#vane');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, particles = [], streams = [], raf = 0, visible = true, t0 = performance.now();
    const pointer = { x: -9999, y: -9999 };
    const warm = +new URLSearchParams(location.search).get('warm') || 0;

    const vanePath = g => {
      g.beginPath();
      g.rect(195, 70, 10, 285);
      g.rect(85, 127, 215, 13);
      g.moveTo(294, 102); g.lineTo(364, 133.5); g.lineTo(294, 165); g.closePath();
      g.moveTo(38, 99); g.lineTo(110, 99); g.lineTo(130, 133.5); g.lineTo(110, 168); g.lineTo(38, 168); g.lineTo(60, 133.5); g.closePath();
      g.rect(140, 262, 120, 7);
      g.moveTo(212, 52); g.arc(200, 52, 12, 0, Math.PI * 2);
      g.moveTo(143, 265); g.arc(134, 265, 9, 0, Math.PI * 2);
      g.moveTo(275, 265); g.arc(266, 265, 9, 0, Math.PI * 2);
      g.moveTo(170, 355); g.lineTo(230, 355); g.lineTo(218, 372); g.lineTo(182, 372); g.closePath();
      g.fill();
      g.font = '700 30px Geist, Helvetica, Arial, sans-serif'; g.textAlign = 'center';
      g.fillText('W', 103, 276); g.fillText('E', 297, 276);
    };
    const sample = step => {
      const off = document.createElement('canvas'); off.width = off.height = 400;
      const g = off.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; vanePath(g);
      const d = g.getImageData(0, 0, 400, 400).data, pts = [];
      for (let y = 0; y < 400; y += step) for (let x = 0; x < 400; x += step)
        if (d[(y * 400 + x) * 4 + 3] > 128) pts.push([x + (Math.random() - .5) * 1.6, y + (Math.random() - .5) * 1.6]);
      return pts;
    };
    const newStream = init => ({ x: init ? Math.random() * W : -60, y: Math.random() * H, v: .6 + Math.random() * 2, len: 30 + Math.random() * 90, a: .05 + Math.random() * .14 });
    const color = (h, a) => `rgba(${167 + (34 - 167) * h | 0},${139 + (211 - 139) * h | 0},${250 + (238 - 250) * h | 0},${a})`;

    const layout = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const phone = W < 720, stacked = W < 1080;
      const step = phone ? 5 : stacked ? 4 : 3;
      const size = phone ? Math.min(W * .78, 320) : stacked ? Math.min(W * .5, 420) : Math.min(H * .72, W * .38, 620);
      const cx = stacked ? W / 2 : W * .74;
      const top = stacked ? 80 : H * .52 - size / 2;
      const mobile = stacked;
      const ox = cx - size / 2, poleX = cx;
      particles = sample(step).map(([x, y]) => ({
        tx: ox + x / 400 * size, ty: top + y / 400 * size, hue: x / 400,
        x: Math.random() * W * (mobile ? 1 : .55), y: Math.random() * H,
        vx: 0, vy: 0, r: Math.random() * .9 + .55, delay: Math.random() * 1100, poleX
      }));
      streams = Array.from({ length: mobile ? 26 : 70 }, () => newStream(true));
    };

    const frame = (now, sync) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      for (const s of streams) {
        s.x += s.v; if (s.x - s.len > W) Object.assign(s, newStream(false));
        const g = ctx.createLinearGradient(s.x - s.len, 0, s.x, 0);
        g.addColorStop(0, 'rgba(139,92,246,0)'); g.addColorStop(1, `rgba(139,92,246,${s.a})`);
        ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(s.x - s.len, s.y); ctx.lineTo(s.x, s.y); ctx.stroke();
      }
      const turn = .8 + .2 * Math.cos(t * .5);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of particles) {
        if (now - t0 < p.delay) { p.x += .8; }
        else {
          const tx = p.poleX + (p.tx - p.poleX) * turn + Math.sin(t * 1.8 + p.ty * .05) * .7;
          const ty = p.ty + Math.cos(t * 1.4 + p.tx * .05) * .7;
          let ax = (tx - p.x) * .014, ay = (ty - p.y) * .014;
          const dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
          if (d2 < 10000) { const f = (10000 - d2) / 10000 * 2.4, d = Math.sqrt(d2) || 1; ax += dx / d * f; ay += dy / d * f; }
          p.vx = (p.vx + ax) * .85; p.vy = (p.vy + ay) * .85; p.x += p.vx; p.y += p.vy;
        }
        ctx.fillStyle = color(p.hue, .9);
        ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (!sync) raf = requestAnimationFrame(frame);
    };
    const settle = n => { t0 = -n * 16.7; for (let i = 0; i < n; i++) frame(i * 16.7, true); };
    const run = () => {
      cancelAnimationFrame(raf);
      if (reduceMotion.matches) { settle(420); return; }
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const reset = () => { layout(); if (warm) settle(warm); run(); };
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(reset, 150); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(canvas);
    document.addEventListener('visibilitychange', run);
    reduceMotion.addEventListener('change', run);
    canvas.parentElement.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; });
    canvas.parentElement.addEventListener('pointerleave', () => { pointer.x = pointer.y = -9999; });
    reset();
  }

  /* ---------- Segmented toggle (Business / Technical) ---------- */
  $$('[data-seg]').forEach(seg => {
    const target = document.getElementById(seg.dataset.seg);
    const thumb = $('.seg-thumb', seg);
    const btns = $$('button', seg);
    const select = btn => {
      btns.forEach(b => b.setAttribute('aria-pressed', b === btn));
      target.dataset.mode = btn.dataset.mode;
      thumb.style.width = `${btn.offsetWidth}px`;
      thumb.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
    };
    btns.forEach(b => b.addEventListener('click', () => select(b)));
    const init = () => select(btns.find(b => b.getAttribute('aria-pressed') === 'true') || btns[0]);
    init(); document.fonts && document.fonts.ready.then(init); addEventListener('resize', init);
  });

  /* ---------- Count-up stats ---------- */
  const counters = $$('[data-count]');
  if (counters.length && !reduceMotion.matches && 'IntersectionObserver' in window) {
    const fmt = (el, v) => {
      const dec = +(el.dataset.decimals || 0);
      el.textContent = (el.dataset.prefix || '') + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (el.dataset.suffix || '');
    };
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, start = performance.now(), dur = 1600;
      const tick = now => { const k = Math.min(1, (now - start) / dur), ease = 1 - Math.pow(1 - k, 4); fmt(el, end * ease); if (k < 1) requestAnimationFrame(tick); else fmt(el, end); };
      requestAnimationFrame(tick);
    }), { threshold: .5 });
    counters.forEach(el => { fmt(el, 0); io.observe(el); });
  }

  /* ---------- DAG connector lines ---------- */
  const drawDags = () => $$('.dag[data-edges]').forEach(dag => {
    let svg = $('svg.edges', dag);
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'edges'); svg.setAttribute('aria-hidden', 'true');
      // userSpaceOnUse: an objectBoundingBox gradient paints nothing on perfectly straight (zero-height) edges
      svg.innerHTML = '<defs><linearGradient id="edgeGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100%" y2="0"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>';
      dag.prepend(svg);
    }
    $$('path', svg).forEach(p => p.remove());
    const box = dag.getBoundingClientRect();
    dag.dataset.edges.split(',').forEach(pair => {
      const [a, b, kind] = pair.trim().split(/[>:]/);
      const na = $(`[data-id="${a}"]`, dag), nb = $(`[data-id="${b}"]`, dag);
      if (!na || !nb) return;
      const ra = na.getBoundingClientRect(), rb = nb.getBoundingClientRect();
      const sameCol = Math.abs(ra.left - rb.left) < 4;
      const x1 = (sameCol ? ra.left + ra.width / 2 : ra.right) - box.left, y1 = (sameCol ? ra.bottom : ra.top + ra.height / 2) - box.top;
      const x2 = (sameCol ? rb.left + rb.width / 2 : rb.left) - box.left, y2 = (sameCol ? rb.top : rb.top + rb.height / 2) - box.top;
      const mx = (x1 + x2) / 2;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', sameCol ? `M${x1},${y1} L${x2},${y2}` : `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
      if (kind === 'flow') path.setAttribute('class', 'flow');
      svg.appendChild(path);
    });
  });
  if ($('.dag[data-edges]')) {
    drawDags(); addEventListener('load', drawDags);
    let dt; addEventListener('resize', () => { clearTimeout(dt); dt = setTimeout(drawDags, 120); });
    document.fonts && document.fonts.ready.then(drawDags);
  }

  /* ---------- Interactive AI demo ---------- */
  $$('[data-demo]').forEach(demo => {
    const data = JSON.parse($('script.demo-data', demo).textContent);
    const log = $('.demo-log', demo), prompts = $('.demo-prompts', demo);
    const scroll = () => { log.scrollTop = log.scrollHeight; };
    const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
    data.prompts.forEach((p, i) => {
      const b = el('button', null, p.q); b.type = 'button';
      b.addEventListener('click', () => ask(i));
      prompts.appendChild(b);
    });
    const typeInto = async (node, text, speed = 14) => {
      if (reduceMotion.matches) { node.innerHTML = text; return; }
      const words = text.split(' ');
      node.classList.add('caret');
      for (let i = 0; i < words.length; i++) { node.innerHTML = words.slice(0, i + 1).join(' '); if (i % 2 === 0) scroll(); await sleep(speed + Math.random() * 18); }
      node.classList.remove('caret');
    };
    let busy = false;
    const ask = async i => {
      if (busy) return; busy = true;
      $$('button', prompts).forEach(b => b.disabled = true);
      const p = data.prompts[i];
      const intro = $('.demo-intro', log); if (intro) intro.remove();
      log.appendChild(el('div', 'msg user', p.q)); scroll();
      const bot = el('div', 'msg bot'); log.appendChild(bot);
      const thinking = el('div', 'thinking'); bot.appendChild(thinking);
      for (const s of p.steps) { const line = el('div', null, s + '…'); thinking.appendChild(line); scroll(); await sleep(520); line.className = 'done'; line.textContent = s; }
      if (p.sql) { const code = el('div', 'code', p.sql); bot.appendChild(code); scroll(); await sleep(350); }
      const ans = el('p'); ans.style.marginTop = '10px'; bot.appendChild(ans);
      await typeInto(ans, p.answer);
      if (p.bars) {
        const max = Math.max(...p.bars.map(b => Math.abs(b.value))) || 1;
        const wrap = el('div', 'mini-bars');
        p.bars.forEach(b => { const row = el('div', 'mini-bar', `<span>${b.label}</span><span class="ui-meter${b.value < 0 ? ' neg' : ''}"><i style="width:0"></i></span><b>${b.display}</b>`); wrap.appendChild(row); });
        bot.appendChild(wrap); scroll();
        await sleep(60);
        $$('.ui-meter i', wrap).forEach((m, k) => { m.style.transition = 'width .9s cubic-bezier(.2,.7,.2,1)'; m.style.width = `${Math.max(4, Math.abs(p.bars[k].value) / max * 100)}%`; });
      }
      if (p.sources) { const s = el('div', 'srcs'); p.sources.forEach(x => s.appendChild(el('span', 'src', '↳ ' + x))); bot.appendChild(s); }
      scroll();
      busy = false;
      $$('button', prompts).forEach((b, k) => { b.disabled = k === i; });
    };
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      const auto = new IntersectionObserver(([e]) => { if (e.isIntersecting) { auto.disconnect(); setTimeout(() => ask(0), 600); } }, { threshold: .55 });
      auto.observe(demo);
    }
  });

  /* ---------- Readiness quiz ---------- */
  $$('[data-quiz]').forEach(quiz => {
    const data = JSON.parse($('script.quiz-data', quiz).textContent);
    const stage = $('.quiz-stage', quiz), bar = $('.quiz-progress i', quiz);
    let idx = 0, total = 0;
    const max = data.questions.reduce((s, q) => s + Math.max(...q.options.map(o => o.score)), 0);
    const render = () => {
      bar.style.width = `${idx / data.questions.length * 100}%`;
      if (idx === data.questions.length) return result();
      const q = data.questions[idx];
      stage.innerHTML = `<div class="quiz-meta"><span class="mono-label">Question ${idx + 1} of ${data.questions.length}</span><span class="mono-label">${q.topic || ''}</span></div>
        <p class="quiz-q">${q.q}</p><div class="quiz-options">${q.options.map((o, k) => `<button type="button" data-k="${k}">${o.label}</button>`).join('')}</div>`;
      $$('.quiz-options button', stage).forEach(b => b.addEventListener('click', () => { total += q.options[+b.dataset.k].score; idx++; render(); }));
      const first = $('.quiz-options button', stage); if (first && idx > 0) first.focus({ preventScroll: true });
    };
    const result = () => {
      const pct = Math.round(total / max * 100);
      const r = data.results.find(x => pct >= x.min) || data.results[data.results.length - 1];
      stage.innerHTML = `<div class="quiz-result"><p class="mono-label">Your data &amp; AI readiness</p><p class="score gradient-text">${pct}<span style="font-size:.4em">/100</span></p>
        <h3>${r.title}</h3><p>${r.text}</p><div class="btn-row"><a class="btn btn-primary" href="${r.cta.href}">${r.cta.label} <span class="arr">→</span></a><button class="btn btn-secondary" type="button" data-restart>Retake the check</button></div></div>`;
      $('[data-restart]', stage).addEventListener('click', () => { idx = 0; total = 0; render(); });
    };
    render();
  });

  /* ---------- Filters ---------- */
  $$('[data-filters]').forEach(group => {
    const items = $$(`[data-filter-item]`, document.getElementById(group.dataset.filters));
    $$('button', group).forEach(btn => btn.addEventListener('click', () => {
      $$('button', group).forEach(b => b.setAttribute('aria-pressed', b === btn));
      const f = btn.dataset.filter;
      items.forEach(it => it.classList.toggle('is-hidden', f !== 'all' && !it.dataset.tags.split(' ').includes(f)));
    }));
  });

  /* ---------- Contact form → Web3Forms → brand inbox ---------- */
  $$('[data-contact-form]').forEach(form => {
    const note = $('.form-note', form), btn = $('button[type="submit"]', form), btnHtml = btn.innerHTML;
    const say = (nodes, isError) => { note.replaceChildren(...nodes); note.classList.toggle('error', !!isError); };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (btn.disabled) return;
      const fd = new FormData(form);
      const name = (fd.get('name') || '').trim(), email = form.elements.email, company = (fd.get('company') || '').trim();
      const missing = !name ? form.elements.name : (!email.value || !email.checkValidity()) ? email : !company ? form.elements.company : null;
      if (missing) { say(['Please add your name, a valid work email and your company.'], true); missing.focus(); return; }

      const needs = fd.getAll('need').join(', ') || 'Not sure yet', path = fd.get('path') || 'Book a call', nda = !!fd.get('nda');
      const fields = {
        Name: name, Email: email.value, Company: company, Role: fd.get('role') || '—', 'Help with': needs,
        Timeline: fd.get('timeline') || '—', 'How to start': path, 'NDA first': nda ? 'Yes, send our NDA' : 'No',
        Message: (fd.get('message') || '').trim() || '—'
      };
      const showDone = () => {
        const done = document.createElement('div');
        done.setAttribute('role', 'status'); done.tabIndex = -1;
        const list = document.createElement('ul'); list.className = 'check-list';
        const li = document.createElement('li'), b = document.createElement('strong');
        b.textContent = `Thanks, ${name.split(' ')[0]}. It's with us.`;
        li.append(b, ` An engineer will reply to ${email.value} within 1 business day${nda ? ', with our NDA attached' : ''}.`);
        list.append(li); done.append(list); form.replaceChildren(done); done.focus();
      };
      if (fd.get('botcheck')) { showDone(); return; }   // honeypot ticked: a bot, so pretend and send nothing

      btn.disabled = true; btn.textContent = 'Sending…'; say([]);
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST', signal: stop.signal,
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ access_key: FORM_KEY, subject: `Website enquiry — ${company} (${path})`,
            from_name: 'Brightvane website', replyto: email.value, botcheck: false, ...fields })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) throw new Error(data.message || `HTTP ${res.status}`);
        showDone();
      } catch (err) {
        const body = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n');
        const a = document.createElement('a');
        a.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Website enquiry — ${company}`)}&body=${encodeURIComponent(body)}`;
        a.textContent = EMAIL;
        say(["Sorry, that didn't send. Your message is still here. Try again, or email us at ", a, '.'], true);
        btn.disabled = false; btn.innerHTML = btnHtml;
      } finally { clearTimeout(timer); }
    });
  });

  /* ---------- Small things ---------- */
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = b.dataset.copy; }
  }));
  $$('[data-year]').forEach(y => { y.textContent = new Date().getFullYear(); });
})();
