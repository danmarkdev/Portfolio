;(function () {
  var section = document.getElementById('certificates');
  if (!section) return;

  var SKIP = ['Techtalk'];

  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var seen = {}, items = [];
  Array.prototype.forEach.call(section.querySelectorAll('.cert-item'), function (it) {
    var img = it.querySelector('img');
    if (!img) return;
    var src = img.getAttribute('src');
    if (seen[src]) return;
    seen[src] = 1;
    var t = it.querySelector('h4'), p = it.querySelector('p');
    items.push({
      el: it,
      src: src,
      title: t ? t.textContent.trim() : 'Certificate',
      prov: p ? p.textContent.trim() : '',
      skip: SKIP.some(function (s) { return src.indexOf(s) > -1; })
    });
  });
  var shown = items.filter(function (i) { return !i.skip; });
  if (!shown.length) return;

  Array.prototype.slice.call(section.children).forEach(function (c) {
    if (c.classList.contains('container') || c.classList.contains('cert-marquee-row') || c.classList.contains('cx')) return;
    section.removeChild(c);
  });

  var root = el('div', 'cx');
  var head = el('div', 'cx-head');
  head.appendChild(el('h2', '', 'Programming Certifications'));
  head.appendChild(el('p', '', 'Drag, swipe or tap a certificate to view it.'));
  root.appendChild(head);

  var half = Math.ceil(shown.length / 2);
  var rows = [
    makeRow(shown.slice(0, half), 1),
    makeRow(shown.slice(half), -1)
  ];
  rows.forEach(function (r) { root.appendChild(r.node); });
  section.appendChild(root);

  function makeRow(list, dir) {
    var node = el('div', 'cx-row');
    var track = el('div', 'cx-track');
    node.appendChild(track);

    function card(it, clone) {
      var b = el('button', 'cx-card');
      b.type = 'button';
      b.__it = it;
      var fr = el('span', 'cx-frame');
      var im = document.createElement('img');
      im.src = it.src;
      im.alt = '';
      im.draggable = false;
      im.loading = 'lazy';
      fr.appendChild(im);
      b.appendChild(fr);
      b.appendChild(el('span', 'cx-t', it.title));
      b.appendChild(el('span', 'cx-p', it.prov));
      if (clone) {
        b.classList.add('cx-clone');
        b.tabIndex = -1;
        b.setAttribute('aria-hidden', 'true');
      } else {
        b.setAttribute('aria-label', 'View certificate: ' + it.title);
      }
      return b;
    }

    list.forEach(function (it) { track.appendChild(card(it, false)); });

    var r = { node: node, visible: true };
    var setW = 0, x = 0, vel = 0;
    var drag = false, moved = 0, hover = false;
    var lastX = 0, lastT = 0, pid = null;

    function measure() {
      Array.prototype.slice.call(track.querySelectorAll('.cx-clone')).forEach(function (c) { track.removeChild(c); });
      var n = list.length;
      var first = track.children[0], last = track.children[n - 1];
      var gap = parseFloat(getComputedStyle(track).columnGap) || 16;
      setW = last.offsetLeft + last.offsetWidth - first.offsetLeft + gap;
      var total = setW, need = node.clientWidth + setW;
      while (total < need) {
        list.forEach(function (it) { track.appendChild(card(it, true)); });
        total += setW;
      }
    }

    function wrap() {
      if (!setW) return;
      x = ((x % setW) - setW) % setW;
    }
    function paint() {
      track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
    }

    r.measure = measure;
    r.tick = function (dt) {
      if (drag) return;
      var auto = reduce ? 0 : -dir * 0.045 * (hover ? 0.25 : 1);
      x += (auto + vel) * dt;
      vel *= Math.exp(-dt / 320);
      if (Math.abs(vel) < 0.002) vel = 0;
      wrap();
      paint();
    };

    node.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = true;
      moved = 0;
      vel = 0;
      pid = e.pointerId;
      lastX = e.clientX;
      lastT = e.timeStamp;
    });

    node.addEventListener('pointermove', function (e) {
      if (drag && e.pointerId === pid) {
        var dx = e.clientX - lastX;
        moved += Math.abs(dx);
        if (moved > 6 && !node.classList.contains('drag')) {
          node.classList.add('drag');
          try { node.setPointerCapture(pid); } catch (err) {}
        }
        x += dx;
        var dt = Math.max(1, e.timeStamp - lastT);
        vel = vel * 0.6 + (dx / dt) * 0.4;
        lastX = e.clientX;
        lastT = e.timeStamp;
        wrap();
        paint();
        return;
      }
      if (!fine || e.pointerType !== 'mouse' || reduce) return;
      var c = e.target.closest ? e.target.closest('.cx-card') : null;
      if (!c) return;
      var b = c.getBoundingClientRect();
      c.style.setProperty('--ry', (((e.clientX - b.left) / b.width - 0.5) * 20).toFixed(1) + 'deg');
      c.style.setProperty('--rx', ((0.5 - (e.clientY - b.top) / b.height) * 20).toFixed(1) + 'deg');
    }, { passive: true });

    function end(e) {
      if (!drag || (e && e.pointerId !== pid)) return;
      drag = false;
      node.classList.remove('drag');
      if (e && e.timeStamp - lastT > 80) vel = 0;
    }
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);

    node.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'mouse') hover = true;
    });
    node.addEventListener('pointerleave', function () { hover = false; });
    node.addEventListener('pointerout', function (e) {
      var c = e.target.closest ? e.target.closest('.cx-card') : null;
      if (!c) return;
      c.style.removeProperty('--rx');
      c.style.removeProperty('--ry');
    });

    node.addEventListener('click', function (e) {
      if (moved > 6) { moved = 0; return; }
      var c = e.target.closest ? e.target.closest('.cx-card') : null;
      if (!c || !c.__it || !c.__it.el) return;
      c.__it.el.click();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        r.visible = en[0].isIntersecting;
      }).observe(node);
    }

    return r;
  }

  function measureAll() { rows.forEach(function (r) { r.measure(); }); }
  measureAll();
  var rz = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(measureAll, 150);
  });
  window.addEventListener('load', measureAll);

  var last = 0;
  function frame(t) {
    var dt = Math.min(48, last ? t - last : 16);
    last = t;
    if (!document.hidden) {
      rows.forEach(function (r) { if (r.visible) r.tick(dt); });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
