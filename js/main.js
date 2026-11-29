/* ============================================================
   MAGMAX SYSTEMS — interactions
   ============================================================ */

/* ── preloader: o planeta carrega no centro e voa até o hero ──
   Aparece uma vez por sessão; depois a home abre direto. */
(function () {
  const pre = document.getElementById('preloader');
  const fill = document.getElementById('preloaderFill');
  const hero = document.getElementById('hero');
  if (!pre || !fill) return; // páginas internas não têm preloader

  const showHero = () => { if (hero) hero.classList.add('in'); };

  let seen = false;
  try { seen = sessionStorage.getItem('mmxIntro') === '1'; } catch (e) {}
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (seen || reduce) {
    pre.classList.add('done');
    showHero();
    return;
  }

  document.body.style.overflow = 'hidden';
  const from = document.getElementById('preloaderPlanet');
  const to = document.getElementById('heroPlanet');

  const enter = () => {
    try { sessionStorage.setItem('mmxIntro', '1'); } catch (e) {}
    pre.classList.add('leaving');
    document.body.style.overflow = '';
    if (from && to) {
      // FLIP: leva o planeta do centro da tela até a posição dele no hero
      const a = from.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      const s = b.width / a.width;
      from.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${s})`;
      from.addEventListener('transitionend', () => {
        showHero();
        pre.classList.add('done');
      }, { once: true });
    } else {
      showHero();
      setTimeout(() => pre.classList.add('done'), 900);
    }
  };

  let p = 0;
  const timer = setInterval(() => {
    p += Math.random() * 2.4 + 1.5;
    if (p >= 100) {
      clearInterval(timer);
      fill.style.width = '100%';
      setTimeout(enter, 350);
      return;
    }
    fill.style.width = p + '%';
  }, 120);
})();

/* ── hero: o palco do planeta inclina levemente seguindo o mouse ── */
(function () {
  const stage = document.getElementById('heroStage');
  if (!stage) return;
  const isCoarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (isCoarse) return;

  window.addEventListener('mousemove', (e) => {
    const mx = e.clientX / window.innerWidth - 0.5;
    const my = e.clientY / window.innerHeight - 0.5;
    stage.style.setProperty('--tx', (mx * 10).toFixed(2) + 'deg');
    stage.style.setProperty('--ty', (-my * 10).toFixed(2) + 'deg');
  }, { passive: true });
})();

/* ── custom cursor ── */
(function () {
  const isCoarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (isCoarse) return;

  const dot = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');
  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let rx = mx, ry = my;

  window.addEventListener('mousemove', (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
    dot.classList.add('active');
    ring.classList.add('active');
  }, { passive: true, once: false });

  function loop() {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  }
  loop();

  document.querySelectorAll('[data-cursor], a, button').forEach((el) => {
    el.addEventListener('mouseenter', () => ring.classList.add('hover'));
    el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
  });
})();

/* ── nav scroll state ── */
(function () {
  const nav = document.getElementById('nav');
  if (!nav) return;
  function onScroll() {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* ── mobile menu ── */
(function () {
  const burger = document.getElementById('navBurger');
  const menu = document.getElementById('mobileMenu');
  if (!burger || !menu) return;
  burger.addEventListener('click', () => {
    menu.classList.toggle('open');
    burger.classList.toggle('open');
  });
  menu.querySelectorAll('a').forEach((a) =>
    a.addEventListener('click', () => menu.classList.remove('open'))
  );
})();

/* ── scroll reveal ── */
(function () {
  const items = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  items.forEach((el) => io.observe(el));
})();

/* ── contact form → mailto fallback (no backend yet) ── */
(function () {
  const form = document.getElementById('contactForm');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = document.getElementById('cfNome').value.trim();
    const email = document.getElementById('cfEmail').value.trim();
    const msg = document.getElementById('cfMsg').value.trim();
    const body = encodeURIComponent(`${msg}\n\n— ${nome} (${email})`);
    window.location.href = `mailto:atendimento@magmaxsystems.com.br?subject=${encodeURIComponent(
      'Contato via site — ' + nome
    )}&body=${body}`;
  });
})();
