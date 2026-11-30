/* ============================================================
   MAGMAX SYSTEMS — home "experiência"
   Cena 3D em canvas (piso de circuito + código flutuando),
   títulos com glitch, intro com carregamento e slider.
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }

  /* ── versão: se o HTML veio de um cache antigo, recarrega a página nova ──
     tools/versionar.py grava a versão do site no <meta name="build-version">
     e em /version.json; aqui as duas são comparadas sem usar cache. */
  (function checkVersion() {
    var meta = document.querySelector('meta[name="build-version"]');
    if (!meta || !window.fetch || !window.URL) return;
    var here = new URL(location.href);
    if (here.searchParams.get('v') === meta.content) {   // já atualizou: limpa o ?v= da barra
      here.searchParams.delete('v');
      history.replaceState(history.state, '', here.pathname + here.search + here.hash);
    }
    fetch('/version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.v || d.v === meta.content) return;
        var key = 'mmxReload:' + d.v;   // no máximo uma tentativa por versão, para nunca entrar em loop
        try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (e) { return; }
        here.searchParams.set('v', d.v);   // URL diferente = o Cloudflare e o navegador buscam o HTML de novo
        location.replace(here.toString());
      })
      .catch(function () {});
  })();
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ──────────────────────────────────────────────────────────
     CENA: piso de circuito em perspectiva, riscos de luz
     vindo na direção da câmera e trechos de código no ar
     ────────────────────────────────────────────────────────── */
  var scene = (function () {
    var canvas = $('scene');
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, DPR = 1, F = 1, HY = 0;
    var speed = 1.6, target = 1.6;
    var camX = 0, mouseX = 0;
    var FAR = 42, FLOOR = 1.5;
    var COLORS = ['#ff8a2a', '#ff8a2a', '#ff8a2a', '#f472b6', '#22d3ee'];
    var CODE = ['const', 'async', 'await', '=>', '{ }', '</>', 'deploy()', 'git push', 'return', 'import',
      'npm run build', '200 OK', 'SELECT *', 'useState()', 'if (ok)', '0x1F', 'fn()', '[ ]', '&&', 'export',
      'new Promise', 'commit', 'API', 'iOS', 'Android', 'Next.js', 'TypeScript', '// TODO', 'true', '404 → 200'];
    var streaks = [], tokens = [], stars = [];

    function spawnStreak(s, far) {
      s.x = rand(-14, 14);
      s.z = far ? rand(FAR * 0.6, FAR) : rand(1, FAR);
      s.len = rand(0.4, 3.2);
      s.dir = Math.random() < 0.72 ? 'z' : 'x';
      s.c = pick(COLORS);
      s.split = Math.random() < 0.25;
      return s;
    }
    function spawnToken(t, far) {
      t.x = rand(-9, 9);
      t.y = rand(-3.2, 0.9);
      t.z = far ? rand(FAR * 0.5, FAR) : rand(3, FAR);
      t.text = pick(CODE);
      t.c = Math.random() < 0.7 ? '200,210,240' : (Math.random() < 0.5 ? '255,138,42' : '34,211,238');
      return t;
    }
    function spawnStar(p, far) {
      p.x = rand(-20, 20); p.y = rand(-8, 1.2);
      p.z = far ? rand(FAR * 0.5, FAR) : rand(1, FAR);
      return p;
    }

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * DPR; canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      F = Math.max(W, H) * 0.62;
      HY = H * 0.56;
    }

    function init() {
      resize();
      var nS = W < 700 ? 150 : 280;
      for (var i = 0; i < nS; i++) streaks.push(spawnStreak({}, false));
      for (var j = 0; j < (W < 700 ? 16 : 34); j++) tokens.push(spawnToken({}, false));
      for (var k = 0; k < 220; k++) stars.push(spawnStar({}, false));
      window.addEventListener('resize', resize);
      window.addEventListener('mousemove', function (e) { mouseX = (e.clientX / W - 0.5) * 2; }, { passive: true });
    }

    function px(x, z) { return W / 2 + (x - camX) / z * F; }
    function py(y, z) { return HY + y / z * F; }
    function fade(z) { var a = 1 - z / FAR; return a * a; }

    function drawFloorGrid(t) {
      ctx.lineWidth = 1;
      // linhas que vão até o horizonte
      for (var x = -16; x <= 16; x += 2) {
        ctx.strokeStyle = 'rgba(120,140,210,.07)';
        ctx.beginPath();
        ctx.moveTo(px(x, 0.6), py(FLOOR, 0.6));
        ctx.lineTo(px(x, FAR), py(FLOOR, FAR));
        ctx.stroke();
      }
      // linhas transversais andando na direção da câmera
      var off = (t * speed) % 2;
      for (var z = 2 - off; z < FAR; z += 2) {
        if (z < 0.6) continue;
        ctx.strokeStyle = 'rgba(120,140,210,' + (0.09 * fade(z)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(px(-16, z), py(FLOOR, z));
        ctx.lineTo(px(16, z), py(FLOOR, z));
        ctx.stroke();
      }
    }

    function drawStreak(s) {
      var z2 = s.dir === 'z' ? s.z + s.len : s.z;
      var x2 = s.dir === 'x' ? s.x + s.len : s.x;
      var a = fade(s.z);
      if (a <= 0.01) return;
      var x1p = px(s.x, s.z), y1p = py(FLOOR, s.z), x2p = px(x2, z2), y2p = py(FLOOR, z2);
      ctx.globalAlpha = Math.min(1, a * 1.4);
      ctx.strokeStyle = s.c;
      ctx.lineWidth = Math.max(0.6, 2.4 / s.z);
      ctx.beginPath(); ctx.moveTo(x1p, y1p); ctx.lineTo(x2p, y2p); ctx.stroke();
      if (s.split) { // separação RGB, como nos riscos da referência
        ctx.globalAlpha = a * 0.7;
        ctx.strokeStyle = '#22d3ee';
        ctx.beginPath(); ctx.moveTo(x1p + 2, y1p + 1); ctx.lineTo(x2p + 2, y2p + 1); ctx.stroke();
        ctx.strokeStyle = '#f43f5e';
        ctx.beginPath(); ctx.moveTo(x1p - 2, y1p - 1); ctx.lineTo(x2p - 2, y2p - 1); ctx.stroke();
      }
    }

    var last = 0, t = 0;
    function frame(now) {
      var dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      speed += (target - speed) * Math.min(1, dt * 2.2);
      if (target > 1.6) target += (1.6 - target) * Math.min(1, dt * 1.6);
      camX += (mouseX * 1.2 - camX) * Math.min(1, dt * 2);
      t += dt;
      var dz = speed * dt;

      ctx.clearRect(0, 0, W, H);

      // brilho do horizonte
      var g = ctx.createLinearGradient(0, HY - H * 0.25, 0, HY + H * 0.2);
      g.addColorStop(0, 'rgba(5,6,13,0)');
      g.addColorStop(0.55, 'rgba(60,40,120,.16)');
      g.addColorStop(1, 'rgba(5,6,13,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // estrelas / partículas
      ctx.fillStyle = '#ffd2a8';
      for (var k = 0; k < stars.length; k++) {
        var p = stars[k];
        p.z -= dz * 0.6;
        if (p.z < 0.8) spawnStar(p, true);
        var sa = fade(p.z);
        ctx.globalAlpha = sa * 0.9;
        var r = Math.max(0.5, 1.6 / p.z * 2);
        ctx.fillRect(px(p.x, p.z), py(p.y, p.z), r, r);
      }

      drawFloorGrid(t);

      for (var i = 0; i < streaks.length; i++) {
        var s = streaks[i];
        s.z -= dz;
        if (s.z < 0.7) spawnStreak(s, true);
        drawStreak(s);
      }

      // código flutuando
      ctx.textAlign = 'center';
      for (var j = 0; j < tokens.length; j++) {
        var tk = tokens[j];
        tk.z -= dz * 0.8;
        if (tk.z < 1.5) spawnToken(tk, true);
        var ta = fade(tk.z) * Math.min(1, (tk.z - 1.5) / 3);
        if (ta <= 0.01) continue;
        var size = Math.min(30, 70 / tk.z * (W < 700 ? 0.6 : 1));
        ctx.font = '500 ' + size.toFixed(1) + 'px "JetBrains Mono", monospace';
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(' + tk.c + ',' + (ta * 0.55).toFixed(3) + ')';
        ctx.fillText(tk.text, px(tk.x, tk.z), py(tk.y, tk.z));
      }
      ctx.globalAlpha = 1;

      if (!reduce) requestAnimationFrame(frame);
    }

    init();
    requestAnimationFrame(frame);
    return {
      warp: function (v) { target = v || 22; }
    };
  })();

  /* ──────────────────────────────────────────────────────────
     GLITCH: título que se monta letra a letra, com cores
     separadas (rosa / laranja / ciano) até assentar
     ────────────────────────────────────────────────────────── */
  var GLYPHS = '01<>/{}[]#$%&*+=;:_ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function prepGlitch(el) {
    if (el._chars) return;
    var tmp = document.createElement('div');
    var lines = el.innerHTML.split(/<br\s*\/?>/i).map(function (l) { tmp.innerHTML = l; return tmp.textContent; });
    var plain = lines.join(' ');
    var html = '<span class="sr">' + plain + '</span><span aria-hidden="true">' +
      lines.map(function (line) {
        // cada palavra num bloco que não quebra; as letras dentro dela animam separadas
        return line.split(' ').map(function (word) {
          return '<span class="w">' + word.split('').map(function (ch) { return '<span class="ch">' + ch + '</span>'; }).join('') + '</span>';
        }).join(' ');
      }).join('<br>') + '</span>';
    el.innerHTML = html;
    el._chars = Array.prototype.slice.call(el.querySelectorAll('.ch')).map(function (n) {
      return { n: n, ch: n.textContent };
    });
  }
  function glitch(el, dur) {
    prepGlitch(el);
    if (reduce) return;
    dur = dur || 1100;
    var chars = el._chars;
    var start = performance.now();
    var token = (el._tok = (el._tok || 0) + 1);
    chars.forEach(function (c) {
      c.at = rand(0.1, 1) * dur;
      c.n.style.visibility = c.ch === ' ' ? '' : 'hidden';
    });
    function step(now) {
      if (token !== el._tok) return;
      var e = now - start, done = true;
      chars.forEach(function (c) {
        if (c.ch === ' ') return;
        if (e >= c.at) {
          c.n.textContent = c.ch; c.n.className = 'ch'; c.n.style.visibility = '';
        } else {
          done = false;
          if (e > c.at * 0.35) {
            c.n.style.visibility = '';
            if (Math.random() < 0.5) {
              c.n.textContent = Math.random() < 0.55 ? c.ch : pick(GLYPHS);
              c.n.className = 'ch ' + pick(['g', 'g2', 'g3']);
            }
          }
        }
      });
      if (!done) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-glitch]'), prepGlitch);

  /* ── transição em blocos ── */
  var gl = $('glitch');
  for (var b = 0; b < 26; b++) gl.appendChild(document.createElement('i'));
  function blocks() {
    if (reduce) return;
    Array.prototype.forEach.call(gl.children, function (i) {
      i.style.left = rand(0, 92) + '%';
      i.style.top = rand(0, 95) + '%';
      i.style.width = rand(3, 16) + '%';
      i.style.height = rand(1.2, 6) + '%';
      i.style.background = pick(['#0d1730', '#121f40', '#0a1024', '#1b2550', 'rgba(255,138,42,.25)']);
      i.style.animationDelay = rand(0, 0.18) + 's';
    });
    gl.classList.remove('run'); void gl.offsetWidth; gl.classList.add('run');
  }

  /* ──────────────────────────────────────────────────────────
     MENU (todas as páginas)
     ────────────────────────────────────────────────────────── */
  var menu = $('menu'), menuBtn = $('menuBtn');
  function openMenu() {
    blocks();
    menu.classList.add('open'); menu.setAttribute('aria-hidden', 'false');
    menuBtn.setAttribute('aria-expanded', 'true');
  }
  function closeMenu() {
    menu.classList.remove('open'); menu.setAttribute('aria-hidden', 'true');
    menuBtn.setAttribute('aria-expanded', 'false');
  }
  menuBtn.addEventListener('click', openMenu);
  $('menuClose').addEventListener('click', closeMenu);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) closeMenu();
  });
  // na home, o link do Keyu leva ao slide dele em vez de trocar de página
  Array.prototype.forEach.call(menu.querySelectorAll('[data-go]'), function (a) {
    a.addEventListener('click', function (e) {
      if (!intro) return;
      e.preventDefault();
      closeMenu();
      var to = +a.getAttribute('data-go');
      if (!entered) enter(to); else go(to);
    });
  });

  /* ──────────────────────────────────────────────────────────
     FOGO DE ENERGIA em volta do globo: partículas que nascem na
     borda, sobem tremulando e somem (mistura aditiva = brilho)
     ────────────────────────────────────────────────────────── */
  (function energyFire() {
    var halos = Array.prototype.slice.call(document.querySelectorAll('.halo'));
    if (!halos.length || reduce) return;

    // "sprites" de brilho pré-desenhados, um por cor
    function sprite(r, g, b) {
      var s = document.createElement('canvas'); s.width = s.height = 64;
      var x = s.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.25, 'rgba(' + r + ',' + g + ',' + b + ',.9)');
      gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      return s;
    }
    var SPR = [sprite(34, 211, 238), sprite(34, 211, 238), sprite(120, 240, 255), sprite(244, 114, 182), sprite(139, 92, 246)];

    halos.forEach(function (halo) {
      var cv = document.createElement('canvas');
      halo.appendChild(cv);
      var ctx = cv.getContext('2d');
      var parts = [], S = 0, last = 0, acc = 0, prevSpawn = 0;

      function size() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        S = cv.clientWidth;
        cv.width = cv.height = Math.round(S * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      function visible() {
        var slide = halo.closest('.slide');
        if (slide) return slide.classList.contains('active');
        var it = halo.closest('.intro');
        return !it || it.style.visibility !== 'hidden';
      }
      function spawn() {
        // borda do globo; mais chamas na metade de cima (a de baixo fica atrás da base)
        // de cima até a altura do texto (±135°), às vezes em volta inteira
        var a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * (Math.random() < 0.8 ? 1.5 : 2);
        var R = S * 0.222;  // raio do globo dentro do canvas (o halo é ~68% da arte, o canvas 190% do halo)
        var RX = R * 1.22;  // mais largo que o globo: vai do começo de "MAGMAX" ao fim de "SYSTEMS"
        // nasce em qualquer ponto entre a borda do globo (por trás dele) e a elipse larga,
        // preenchendo a faixa sem deixar vão escuro entre o globo e as chamas
        var t = Math.random();
        var rx = R * 0.9 + (RX * 1.02 - R * 0.9) * t, ry = R * (0.9 + 0.12 * t);
        // velocidades foram ajustadas para um canvas de ~700px; em telas menores
        // (celular) escalam junto, senão as chamas se espalham e abrem buracos
        var f = Math.max(0.35, S / 700);
        parts.push({
          x: S / 2 + Math.cos(a) * rx,
          y: S / 2 + Math.sin(a) * ry,
          vx: Math.cos(a) * rand(10, 36) * f, vy: (Math.sin(a) * rand(8, 28) - rand(32, 85)) * f, f: f,
          life: 0, max: rand(0.9, 2.1), sz: rand(S * 0.018, S * 0.06),
          w: rand(0, Math.PI * 2), spr: SPR[(Math.random() * SPR.length) | 0]
        });
      }
      function frame(now) {
        requestAnimationFrame(frame);
        var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
        if (!visible() || document.hidden) return;
        if (cv.clientWidth !== S) size();
        acc += Math.min(0.1, (now - (prevSpawn || now)) / 1000) * 680; prevSpawn = now;
        while (acc > 1) { spawn(); acc--; }
        ctx.clearRect(0, 0, S, S);
        ctx.globalCompositeOperation = 'lighter';
        for (var i = parts.length - 1; i >= 0; i--) {
          var p = parts[i];
          p.life += dt;
          if (p.life >= p.max) { parts.splice(i, 1); continue; }
          var k = p.life / p.max;
          p.w += dt * 9;
          p.x += (p.vx + Math.sin(p.w) * 20 * p.f) * dt;   // tremula de um lado pro outro, como chama
          p.y += p.vy * dt;
          p.vy -= 34 * p.f * dt;                            // acelera pra cima
          var sz = p.sz * (1 - k * 0.7);
          ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, k * 1.4)) * 0.8;
          ctx.drawImage(p.spr, p.x - sz, p.y - sz, sz * 2, sz * 2);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      size();
      window.addEventListener('resize', size);
      requestAnimationFrame(frame);
    });
  })();

  var intro = $('intro'), slider = $('slider');
  if (!intro) { initInner(); return; }

  /* ──────────────────────────────────────────────────────────
     PÁGINAS INTERNAS: revelar blocos ao rolar (títulos com glitch)
     e formulário de contato
     ────────────────────────────────────────────────────────── */
  function initInner() {
    var nav = document.querySelector('.hud-top');
    function onScroll() { if (nav) nav.classList.toggle('solid', window.scrollY > 30); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (en.target.hasAttribute('data-glitch')) glitch(en.target, 1100);
        io.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    Array.prototype.forEach.call(document.querySelectorAll('.rv, [data-glitch]'), function (el) { io.observe(el); });

    var form = $('contactForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nome = $('cfNome').value.trim(), email = $('cfEmail').value.trim(), msg = $('cfMsg').value.trim();
      var body = encodeURIComponent(msg + '\n\n— ' + nome + ' (' + email + ')');
      window.location.href = 'mailto:atendimento@magmaxsystems.com.br?subject=' +
        encodeURIComponent('Contato via site — ' + nome) + '&body=' + body;
    });
  }

  /* ──────────────────────────────────────────────────────────
     INTRO: contagem 000 → 100, depois título e "Entrar"
     ────────────────────────────────────────────────────────── */
  var loaderNum = $('loaderNum'), loader = $('loader');
  var entered = false;

  requestAnimationFrame(function () { intro.classList.add('loaded'); });
  (function count() {
    var dur = reduce ? 10 : 2600, t0 = performance.now();
    function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      var v = Math.round(e * 100);
      loaderNum.textContent = ('00' + v).slice(-3);
      loader.style.setProperty('--p', v + '%');
      if (k < 1) requestAnimationFrame(step);
      else {
        intro.classList.add('ready');
        glitch(intro.querySelector('[data-glitch]'), 1500);
      }
    }
    requestAnimationFrame(step);
  })();

  function enter(then) {
    if (entered) { if (then) then(); return; }
    entered = true;
    blocks();
    scene.warp(30);
    intro.classList.add('leaving');
    intro.style.transition = 'opacity .5s';
    intro.style.opacity = '0';
    setTimeout(function () {
      intro.style.visibility = 'hidden';
      slider.classList.add('on');
      go(typeof then === 'number' ? then : 0, true);
    }, 380);
  }
  $('enterBtn').addEventListener('click', function () { enter(); });

  /* ──────────────────────────────────────────────────────────
     SLIDER
     ────────────────────────────────────────────────────────── */
  var slides = Array.prototype.slice.call(slider.querySelectorAll('.slide'));
  var N = slides.length, cur = -1;
  var cNow = $('cNow'), cNext = $('cNext');
  var lastNav = 0;

  function go(i, force) {
    i = (i + N) % N;
    if (i === cur && !force) return;
    var now = performance.now();
    if (!force && now - lastNav < 650) return; // evita trocas em rajada (roda do mouse)
    lastNav = now;
    if (cur >= 0) { blocks(); scene.warp(18); }
    slides.forEach(function (s, k) { s.classList.toggle('active', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    cur = i;
    try { sessionStorage.setItem('mmxSlide', String(i)); } catch (e) {}
    cNow.textContent = pad(i + 1);
    cNext.textContent = pad(((i + 1) % N) + 1);
    var t = slides[i].querySelector('[data-glitch]');
    if (t) glitch(t, 1100);
    onSlide(i);
  }
  function next() { go(cur + 1); }
  function prev() { go(cur - 1); }
  $('next').addEventListener('click', next);
  $('prev').addEventListener('click', prev);

  // Abrir ou atualizar a home sempre mostra a intro. Só o "Voltar" das internas
  // (/#explorar) pula direto para os slides, no slide de onde a pessoa saiu.
  var saved = null;
  try { saved = sessionStorage.getItem('mmxSlide'); } catch (e) {}
  if (location.hash === '#explorar') {
    history.replaceState(null, '', location.pathname + location.search);
    entered = true;
    intro.style.opacity = '0';
    intro.style.visibility = 'hidden';
    slider.classList.add('on');
    go(+saved || 0, true);
  }

  document.addEventListener('keydown', function (e) {
    if (menu.classList.contains('open')) return;
    if (!entered) { if (e.key === 'Enter' && intro.classList.contains('ready')) enter(); return; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') next();
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev();
  });
  window.addEventListener('wheel', function (e) {
    if (!entered || menu.classList.contains('open')) return;
    if (Math.abs(e.deltaY) < 18 && Math.abs(e.deltaX) < 18) return;
    (e.deltaY || e.deltaX) > 0 ? next() : prev();
  }, { passive: true });
  var tx = 0, ty = 0;
  window.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (!entered || menu.classList.contains('open')) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); }
    else if (Math.abs(dy) > 70) { dy < 0 ? next() : prev(); }
  }, { passive: true });

  /* ── conteúdo vivo de cada slide ── */
  var codeEl = $('codeTyping'), termEl = $('termLog');
  var typingTok = 0, termTimer = null;

  // código digitado (slide "Construir"): [classe, texto]; '\n' quebra linha
  var CODE_SRC = [
    ['c', '// produto.ts — do protótipo à produção'], ['', '\n'],
    ['k', 'import'], ['', ' { '], ['f', 'criarApp'], ['', ', '], ['f', 'publicar'], ['', ' } '], ['k', 'from'], ['s', " '@magmax/core'"], ['', ';\n\n'],
    ['k', 'const'], ['', ' app = '], ['f', 'criarApp'], ['', '({\n'],
    ['', '  nome: '], ['s', "'Seu Produto'"], ['', ',\n'],
    ['', '  plataformas: ['], ['s', "'web'"], ['', ', '], ['s', "'ios'"], ['', ', '], ['s', "'android'"], ['', '],\n'],
    ['', '  design: '], ['s', "'centrado no usuário'"], ['', ',\n'],
    ['', '  testes: '], ['n', 'true'], ['', ',\n'],
    ['', '});\n\n'],
    ['k', 'await'], ['', ' app.'], ['f', 'build'], ['', '();          '], ['c', '// ✓ 1.4s'], ['', '\n'],
    ['k', 'await'], ['f', ' publicar'], ['', '(app, { ambiente: '], ['s', "'produção'"], ['', ' });\n'],
    ['c', '// → no ar. agora é evoluir todo dia.'], ['', '\n']
  ];
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function typeCode() {
    var tok = ++typingTok, total = 0;
    CODE_SRC.forEach(function (p) { total += p[1].length; });
    var shown = 0;
    function render() {
      var left = shown, out = '', line = 1;
      out += '<span class="ln">' + line + '</span>';
      for (var i = 0; i < CODE_SRC.length && left > 0; i++) {
        var cls = CODE_SRC[i][0], txt = CODE_SRC[i][1].slice(0, left);
        left -= txt.length;
        var parts = txt.split('\n');
        parts.forEach(function (pt, k) {
          if (k > 0) { line++; out += '\n<span class="ln">' + line + '</span>'; }
          if (pt) out += cls ? '<span class="' + cls + '">' + esc(pt) + '</span>' : esc(pt);
        });
      }
      codeEl.innerHTML = out + '<span class="caret"></span>';
    }
    (function step() {
      if (tok !== typingTok) return;
      shown = Math.min(total, shown + (reduce ? total : 2));
      render();
      if (shown < total) setTimeout(step, 28);
    })();
  }

  var LOGS = [
    ['c', '$ magmax status --prod'],
    ['s', '✓ api ............ 200 OK   38ms'],
    ['s', '✓ web ............ 200 OK   61ms'],
    ['s', '✓ app ios/android  online'],
    ['', '→ deploy #1287 iniciado'],
    ['', '  build ........... 1.4s'],
    ['', '  testes .......... 214 passaram'],
    ['s', '✓ deploy #1287 em produção'],
    ['n', '! alerta: latência +12% (região sa-east)'],
    ['', '→ escalando instâncias 2 → 3'],
    ['s', '✓ latência normalizada'],
    ['f', 'uptime 30d ....... 99.98%'],
    ['', '→ backup diário concluído'],
    ['s', '✓ 0 erros nas últimas 24h']
  ];
  function runTerm() {
    clearInterval(termTimer);
    var lines = [], i = 0;
    function push() {
      var l = LOGS[i % LOGS.length]; i++;
      var ts = new Date().toTimeString().slice(0, 8);
      lines.push('<span class="c">' + ts + '</span>  ' + (l[0] ? '<span class="' + l[0] + '">' + esc(l[1]) + '</span>' : esc(l[1])));
      if (lines.length > 10) lines.shift();
      termEl.innerHTML = lines.join('\n') + '\n<span class="caret"></span>';
    }
    for (var k = 0; k < 4; k++) push();
    termTimer = setInterval(push, reduce ? 99999 : 700);
  }

  function onSlide(i) {
    typingTok++; clearInterval(termTimer);
    if (slides[i].contains(codeEl)) typeCode();
    if (slides[i].contains(termEl)) runTerm();
  }
})();
