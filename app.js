/* TUBA RELIEF. Every page reads and works without this file.
   Movement itself is defined in motion.css; this script decides when it starts. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const roomy = matchMedia('(min-width: 861px)');

  /* ---------- Header: compact after scrolling ---------- */
  const header = $('.site-header');
  if (header) {
    const stick = () => {
      if (scrollY > 72) header.classList.add('is-stuck');
      else if (scrollY < 32) header.classList.remove('is-stuck');
    };
    addEventListener('scroll', stick, { passive: true });
    stick();
  }

  /* ---------- Mobile menu ----------
     Without this script the browser's own popover opens and closes it. With it, the
     closing is animated too, and focus stays out of the page behind. */
  const menu = $('#menu');
  if (menu && menu.showPopover) {
    const behind = $$('main, .site-footer, .site-header, .status-bar, .skip-link');
    const opener = $('.menu-open');
    menu.popover = 'manual';
    const leave = returnFocus => {
      if (!menu.matches(':popover-open') || menu.classList.contains('is-leaving')) return;
      behind.forEach(el => { el.inert = false; });
      menu.classList.add('is-leaving');
      setTimeout(() => {
        menu.hidePopover();
        menu.classList.remove('is-leaving');
        if (returnFocus) opener.focus({ preventScroll: true });
      }, calm.matches ? 0 : 400);
    };
    menu.addEventListener('toggle', e => {
      if (e.newState !== 'open') return;
      $('.menu-close', menu).focus();
      behind.forEach(el => { el.inert = true; });
    });
    menu.addEventListener('click', e => {
      if (e.target.closest('.menu-close')) { e.preventDefault(); leave(true); }
      else if (e.target.closest('a')) leave(false);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') leave(true); });
    matchMedia('(min-width:1081px)').addEventListener('change', e => { if (e.matches) leave(false); });
  }

  /* ---------- Copy the published email address ---------- */
  const copy = $('.copy-email'), status = $('.copy-status');
  if (copy) {
    const text = $('span', copy), idle = text.textContent;
    copy.hidden = false;
    let timer;
    copy.addEventListener('click', async () => {
      copy.style.minWidth = copy.offsetWidth + 'px';
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText('info@tubarelief.org');
        copy.classList.add('is-copied');
        text.textContent = 'Copied';
        status.textContent = 'The email address is on your clipboard.';
      } catch {
        getSelection().selectAllChildren($('#email'));
        status.textContent = 'Address selected. Press Ctrl or Cmd + C to copy.';
      }
      timer = setTimeout(() => {
        copy.classList.remove('is-copied');
        text.textContent = idle;
        status.textContent = '';
      }, 4000);
    });
  }

  $('.print-button')?.addEventListener('click', () => print());

  /* ---------- Questions ----------
     Native <details> keeps keyboard support and the expanded state; this animates the
     height, and can be reversed part-way. */
  $$('.faq details').forEach(d => {
    const body = $('div', d);
    let run;
    $('summary', d).addEventListener('click', e => {
      if (calm.matches) return;
      e.preventDefault();
      const opening = !d.open || d.classList.contains('is-closing');
      const now = getComputedStyle(body);
      const shut = { height: 0, paddingTop: 0, paddingBottom: 0 };
      const from = d.open ? { height: body.offsetHeight + 'px', paddingTop: now.paddingTop, paddingBottom: now.paddingBottom } : shut;
      run?.cancel();
      if (opening) { d.open = true; d.offsetHeight; d.classList.remove('is-closing'); }
      else d.classList.add('is-closing');
      body.style.overflow = 'hidden';
      const full = { height: body.offsetHeight + 'px', paddingTop: now.paddingTop, paddingBottom: now.paddingBottom };
      run = body.animate(
        [from, opening ? full : shut],
        { duration: 450, easing: 'cubic-bezier(.22,.7,.2,1)', fill: 'forwards' });
      run.onfinish = () => {
        if (!opening) d.open = false;
        d.classList.remove('is-closing');
        body.style.overflow = '';
        run.cancel();
      };
    });
  });

  if (!('IntersectionObserver' in window)) return;

  /* ---------- Current section in the navigation or policy contents ---------- */
  const links = $$('.main-nav a[href^="#"], .policy-side a[href^="#"]');
  const byId = new Map(links.map(a => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    const a = byId.get(e.target.id);
    if (e.isIntersecting) {
      links.forEach(l => l.removeAttribute('aria-current'));
      a?.setAttribute('aria-current', 'true');
    } else a?.removeAttribute('aria-current');
  }), { rootMargin: '-30% 0px -69%' });
  $$('main section[id]').forEach(s => spy.observe(s));

  if (calm.matches) return;

  /* ---------- Hero bird: rest when unseen, lean towards the pointer ---------- */
  const hero = $('.hero');
  if (hero) {
    let seen = true;
    const depth = $('.bird-depth'), toggle = $('.motion-toggle');
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      hero.classList.toggle('is-away', !seen);
    }).observe(hero);
    const tab = () => document.documentElement.classList.toggle('is-hidden', document.hidden);
    document.addEventListener('visibilitychange', tab);
    tab();

    if (matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1081px)').matches) {
      const REACH = 9; // px, the furthest the bird can move
      let tx = 0, ty = 0, x = 0, y = 0, frame = 0;
      const step = () => {
        x += (tx - x) * 0.07; y += (ty - y) * 0.07;
        depth.style.setProperty('--px', x.toFixed(2) + 'px');
        depth.style.setProperty('--py', y.toFixed(2) + 'px');
        frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(step) : 0;
      };
      const aim = (nx, ny) => { tx = nx * REACH; ty = ny * REACH; if (!frame) frame = requestAnimationFrame(step); };
      addEventListener('pointermove', e => {
        if (!seen || hero.classList.contains('is-paused')) return;
        aim((e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2);
      }, { passive: true });
      document.documentElement.addEventListener('pointerleave', () => aim(0, 0));

      /* Anything that keeps moving needs a way to stop it */
      toggle.hidden = false;
      toggle.addEventListener('click', () => {
        const paused = hero.classList.toggle('is-paused');
        toggle.setAttribute('aria-pressed', paused);
        if (paused) aim(0, 0);
      });
    }
  }

  /* ---------- Reveal choreography ----------
     A group starts once, when it enters the screen; its parts follow at the given
     delays (ms). Only groups still below the screen are prepared, so nothing that a
     visitor can already see is ever hidden. */
  const HEAD = [['.label', 'label', 0], ['h2', 'lines', 110], [':scope > p', 'rise', 330]];
  const GROUPS = [
    ['.purpose-text', [['.label', 'label', 0], ['h2', 'lines', 110], ['p:not(.label)', 'rise', 420, 120]]],
    ['.cut-frame', [['.cut-mat', 'cut', 0], ['figcaption', 'rise', 450]]],
    ['.areas-head, .approach-head, .stage-head, .record-head, .connect-head, .questions-head', HEAD],
    ['.areas-note, .stage-note', [[':scope', 'rise', 0]]],
    ['.facts', [['h3', 'step', 0], ['dl > div', 'step', 80, 55]]],
    ['.documents', [['h3', 'step', 0], ['.doc', 'rise', 120, 160], ['.doc-note', 'step', 420]]],
    ['.framework', [[':scope', 'rise', 0], ['li', 'step', 260, 60]]],
    ['.faq', [['details', 'step', 60, 85]]],
    ['.connect-email', [['.email-link', 'email', 0], ['.copy-email', 'rise', 420]]],
    ['.contact-list', [[':scope > div', 'rise', 0, 110]]],
    ['.policy-list', [['li', 'step', 0, 80]]],
    ['.footer-grid', [[':scope > *', 'step', 0, 80]]]
  ];
  /* Each of these watches its own place on the page; neighbours arriving together are staggered */
  const EACH = [['.area-list li', 'row', 130], ['.strands li', 'strand', 260]];
  if (roomy.matches) {
    GROUPS.push(
      ['.meaning-grid', [['h2', 'lines', 0], ['.mark-stage', 'mark', 220], ['.from-bird', 'left', 1150], ['.from-hand', 'right', 1900]]],
      ['.stage-track', [[':scope > div', 'stage', 0, 450]]]);
  } else {
    GROUPS.push(['.meaning h2', [[':scope', 'lines', 0]]], ['.mark-stage', [[':scope', 'mark', 0]]],
      ['.from-bird', [[':scope', 'left', 150]]], ['.from-hand', [[':scope', 'right', 150]]]);
    EACH.push(['.stage-track > div', 'stage', 150]);
  }

  const waiting = new Map();

  /* Wrap words so a headline can rise line by line at any width */
  const splitWords = el => {
    const original = el.innerHTML;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType !== 3) return n.nodeType === 1 && n.tagName !== 'BR' && walk(n);
      const bits = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (!t.trim()) return bits.append(t);
        const outer = document.createElement('span'), inner = document.createElement('span');
        outer.className = 'wd'; inner.textContent = t; outer.append(inner); bits.append(outer);
      });
      n.replaceWith(bits);
    });
    walk(el);
    return () => { el.innerHTML = original; };
  };
  const numberLines = el => {
    let line = -1, top = null;
    $$('.wd', el).forEach(w => {
      if (top === null || Math.abs(w.offsetTop - top) > 8) { line++; top = w.offsetTop; }
      w.style.setProperty('--l', line);
    });
  };

  const prepare = (el, effect, delay) => {
    const undo = effect === 'lines' ? splitWords(el) : null;
    el.classList.add('fx-' + effect);
    el.style.setProperty('--d', delay + 'ms');
    return { el, effect, undo, delay };
  };
  const play = (parts, extra = 0) => parts.forEach(({ el, effect, undo, delay }) => {
    if (effect === 'lines') numberLines(el);
    el.style.setProperty('--d', delay + extra + 'ms');
    el.offsetWidth;
    el.classList.add('in');
    /* When finished, leave the markup exactly as it was */
    setTimeout(() => {
      el.classList.remove('fx-' + effect, 'in');
      el.style.removeProperty('--d');
      if (!el.getAttribute('style')) el.removeAttribute('style');
      undo?.();
    }, delay + extra + 3600);
  });

  const start = (root, extra) => {
    const item = waiting.get(root);
    if (!item) return;
    waiting.delete(root);
    watch.unobserve(root);
    play(item.parts, extra);
  };
  const watch = new IntersectionObserver(entries => {
    const arrived = entries.filter(e => e.isIntersecting && waiting.has(e.target));
    const count = new Map();
    arrived.forEach(e => {
      const gap = waiting.get(e.target).gap || 0, n = count.get(gap) || 0;
      count.set(gap, n + 1);
      start(e.target, gap * n);
    });
  }, { rootMargin: '0px 0px -14%' });

  const below = el => el.getBoundingClientRect().top > innerHeight * 0.92;
  const enlist = (root, parts, gap) => { waiting.set(root, { parts, gap }); watch.observe(root); };

  const plan = [];
  GROUPS.forEach(([sel, spec]) => $$(sel).filter(below).forEach(root => plan.push(() => {
    const parts = spec.flatMap(([s, effect, delay, step = 0]) =>
      (s === ':scope' ? [root] : $$(s, root)).map((el, i) => prepare(el, effect, delay + i * step)));
    enlist(root, parts);
  })));
  EACH.forEach(([sel, effect, gap]) => $$(sel).filter(below).forEach(el => plan.push(() => enlist(el, [prepare(el, effect, 0)], gap))));
  plan.forEach(run => run());

  /* Never leave a keyboard visitor focused on something not yet shown */
  addEventListener('focusin', e => waiting.forEach((_, root) => { if (root.contains(e.target)) start(root, 0); }));
  /* The page's end is always reachable, whatever the screen height */
  addEventListener('scroll', () => {
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) [...waiting.keys()].filter(r => r.getBoundingClientRect().top < innerHeight).forEach(r => start(r, 0));
  }, { passive: true });
})();
