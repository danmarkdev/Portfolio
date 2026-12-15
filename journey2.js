;(function () {
  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function clean(s) {
    return s.replace(/\s*\u2022\s*/g, ', ').replace(/\s*[\u2014\u2013]\s*/g, ' to ').trim();
  }

  function head(title, note) {
    var h = el('div', 'jx-head');
    h.appendChild(el('h2', '', title));
    if (note) h.appendChild(el('p', 'jx-note', note));
    return h;
  }

  function tilt(root) {
    if (!fine || reduce) return;
    root.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var t = e.target.closest ? e.target.closest('[data-tilt]') : null;
      if (!t) return;
      var r = t.getBoundingClientRect();
      var m = parseFloat(t.getAttribute('data-tilt')) || 8;
      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;
      t.style.setProperty('--ry', ((px - 0.5) * m * 2).toFixed(2) + 'deg');
      t.style.setProperty('--rx', ((0.5 - py) * m * 2).toFixed(2) + 'deg');
      t.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      t.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    }, { passive: true });
    root.addEventListener('pointerout', function (e) {
      var t = e.target.closest ? e.target.closest('[data-tilt]') : null;
      if (!t || t.contains(e.relatedTarget)) return;
      t.style.removeProperty('--rx');
      t.style.removeProperty('--ry');
    });
  }

  var origs = Array.prototype.slice.call(document.querySelectorAll('#certificates .cert-item:not(.is-clone)'));
  var talk = origs.filter(function (o) {
    var h = o.querySelector('h4');
    return h && /techtalk/i.test(h.textContent);
  })[0];

  var edu = document.getElementById('education');
  var cols = Array.prototype.slice.call(document.querySelectorAll('#education .edu-col')).reverse();

  if (edu && cols.length) {
    var root = el('div', 'jx');
    root.appendChild(head('Education and Milestones'));
    var jt = el('div', 'jt');
    jt.appendChild(el('span', 'jt-line'));

    var items = cols.map(function (col) {
      var it = el('article', 'jt-it');
      var card = el('div', 'jt-card');
      card.setAttribute('data-tilt', '4');
      var rg = col.querySelector('.edu-range');
      var sc = col.querySelector('.edu-school h3');
      var co = col.querySelector('.edu-course');
      card.appendChild(el('p', 'jt-range', rg ? clean(rg.textContent) : ''));
      card.appendChild(el('h3', '', sc ? sc.textContent.trim() : ''));
      card.appendChild(el('p', 'jt-course', co ? co.textContent.trim() : ''));

      var groups = [];
      Array.prototype.forEach.call(col.querySelectorAll('.edu-item'), function (li) {
        var t = li.querySelector('.edu-item-title');
        var m = li.querySelector('.edu-item-meta');
        var meta = m ? clean(m.textContent) : '';
        var g = groups.filter(function (x) { return x.meta === meta; })[0];
        if (!g) { g = { meta: meta, titles: [] }; groups.push(g); }
        g.titles.push(t ? t.textContent.trim() : '');
      });

      groups.forEach(function (g) {
        var ev = el('div', 'jt-ev');
        if (g.meta) ev.appendChild(el('p', 'jt-meta', g.meta));
        g.titles.forEach(function (title) {
          ev.appendChild(el('p', 'jt-t', title));
          if (talk && /techtalk/i.test(title)) {
            var b = el('button', 'jt-cert', 'View certificate');
            b.type = 'button';
            b.addEventListener('click', function () { talk.click(); });
            ev.appendChild(b);
          }
        });
        card.appendChild(ev);
      });

      it.appendChild(card);
      jt.appendChild(it);
      return it;
    });

    root.appendChild(jt);
    edu.appendChild(root);
    tilt(root);

    var raf = 0;
    function draw() {
      raf = 0;
      var vh = window.innerHeight;
      var r = jt.getBoundingClientRect();
      var p = reduce ? 1 : Math.max(0, Math.min(1, (vh * 0.6 - r.top) / r.height));
      jt.style.setProperty('--p', p.toFixed(3));
      items.forEach(function (it) {
        it.classList.toggle('on', reduce || it.getBoundingClientRect().top < vh * 0.6);
      });
    }
    function queue() { if (!raf) raf = requestAnimationFrame(draw); }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    draw();
  }

  var csec = document.getElementById('certificates');
  var list = origs.filter(function (o) { return o !== talk; });

  if (csec && list.length) {
    var map = {}, order = [];
    list.forEach(function (o) {
      var p = o.querySelector('p');
      var h = o.querySelector('h4');
      var im = o.querySelector('img');
      var prov = p ? p.textContent.trim() : 'Other';
      if (!map[prov]) { map[prov] = []; order.push(prov); }
      map[prov].push({
        o: o,
        title: h ? h.textContent.replace(/\s*Certificate$/i, '').trim() : '',
        src: im ? im.getAttribute('src') : ''
      });
    });

    var croot = el('div', 'jx');
    croot.appendChild(head('Programming Certifications', list.length + ' certificates. Drag to move, tap to view.'));

    var all = [];
    order.forEach(function (prov, gi) {
      var grp = el('div', 'jc-grp');
      var lab = el('p', 'jc-lab', prov);
      lab.appendChild(el('small', '', String(map[prov].length)));
      var wrap = el('div', 'jc-wrap cert-marquee-row');
      var track = el('div', 'jc-track');
      track.id = 'jcTrack' + gi;
      map[prov].forEach(function (c) {
        var idx = all.push(c.o) - 1;
        var b = el('button', 'jc');
        b.type = 'button';
        b.setAttribute('data-tilt', '10');
        b.setAttribute('data-i', idx);
        b.setAttribute('aria-label', 'View ' + c.title + ' certificate');
        var img = el('img');
        img.src = c.src;
        img.alt = '';
        img.draggable = false;
        b.appendChild(img);
        b.appendChild(el('span', 'jc-t', c.title));
        track.appendChild(b);
      });
      wrap.appendChild(track);
      grp.appendChild(lab);
      grp.appendChild(wrap);
      croot.appendChild(grp);
    });

    csec.appendChild(croot);

    croot.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.jc') : null;
      var o = b ? all[b.getAttribute('data-i')] : null;
      if (o) o.click();
    });

    tilt(croot);

    if (reduce || typeof initSwipeMarquee !== 'function') {
      Array.prototype.forEach.call(croot.querySelectorAll('.jc-wrap'), function (w) { w.classList.add('jc-static'); });
    } else {
      order.forEach(function (prov, gi) {
        initSwipeMarquee('jcTrack' + gi, Math.max(24, map[prov].length * 7), gi % 2 ? -1 : 1);
      });
    }
  }

  var tsec = document.getElementById('testimonials');
  var src = Array.prototype.slice.call(document.querySelectorAll('#testimonials .ts-card'));

  if (tsec && src.length) {
    var troot = el('div', 'jx');
    troot.appendChild(head('Testimonials', src.length + ' people. Swipe, click a card, or use the arrow keys.'));

    var tq = el('div', 'tq');
    var stage = el('div', 'tq-stage');
    stage.tabIndex = 0;
    stage.setAttribute('aria-label', 'Testimonials');

    var cards = src.map(function (s, i) {
      var name = s.querySelector('.ts-name');
      var role = s.querySelector('.ts-role');
      var text = s.querySelector('.ts-text');
      var c = el('article', 'tq-c');
      var inn = el('div', 'tq-in');
      inn.appendChild(el('p', 'tq-text', text ? text.textContent.trim() : ''));
      inn.appendChild(el('p', 'tq-name', name ? name.textContent.trim() : ''));
      if (role && role.textContent.trim()) inn.appendChild(el('p', 'tq-role', role.textContent.trim()));
      c.appendChild(inn);
      c.addEventListener('click', function () { if (i !== act) go(i); });
      stage.appendChild(c);
      return c;
    });

    var ctl = el('div', 'tq-ctl');
    var prev = el('button', 'tq-btn', 'Previous');
    var next = el('button', 'tq-btn', 'Next');
    var dots = el('div', 'tq-dots');
    prev.type = next.type = 'button';
    var dotBtns = cards.map(function (c, i) {
      var d = el('button');
      d.type = 'button';
      d.setAttribute('aria-label', 'Testimonial ' + (i + 1));
      d.addEventListener('click', function () { go(i); });
      dots.appendChild(d);
      return d;
    });
    ctl.appendChild(prev);
    ctl.appendChild(dots);
    ctl.appendChild(next);

    tq.appendChild(stage);
    tq.appendChild(ctl);
    troot.appendChild(tq);
    tsec.appendChild(troot);
    tilt(troot);

    var act = 0;

    function render() {
      cards.forEach(function (c, i) {
        var o = i - act;
        c.style.setProperty('--o', o);
        c.style.setProperty('--a', Math.abs(o));
        c.classList.toggle('on', o === 0);
        c.classList.toggle('far', Math.abs(o) > 1);
        c.setAttribute('aria-hidden', o === 0 ? 'false' : 'true');
        var inn = c.firstChild;
        if (o === 0) inn.setAttribute('data-tilt', '5');
        else { inn.removeAttribute('data-tilt'); inn.style.removeProperty('--rx'); inn.style.removeProperty('--ry'); }
        dotBtns[i].setAttribute('aria-current', o === 0 ? 'true' : 'false');
      });
      prev.disabled = act === 0;
      next.disabled = act === cards.length - 1;
    }

    function go(i) {
      act = Math.max(0, Math.min(cards.length - 1, i));
      render();
      try { if (window.SFX) window.SFX.shuffle(); } catch (e) {}
    }

    function size() {
      var max = 0;
      cards.forEach(function (c) { max = Math.max(max, c.offsetHeight); });
      stage.style.setProperty('--h', (max + 8) + 'px');
    }

    prev.addEventListener('click', function () { go(act - 1); });
    next.addEventListener('click', function () { go(act + 1); });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(act - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(act + 1); }
    });

    var sx = null, sy = null;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    window.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      sx = sy = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(act + (dx < 0 ? 1 : -1));
    });
    window.addEventListener('pointercancel', function () { sx = sy = null; });

    var lw = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lw) return;
      lw = window.innerWidth;
      size();
    });
    window.addEventListener('load', size);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    render();
    size();
  }
})();

;(function () {
  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var grid = document.getElementById('fbGrid');
  if (!grid || !fine || reduce) return;

  var cur = null;

  function reset(c) {
    if (!c) return;
    c.style.removeProperty('transform');
    c.style.removeProperty('transition');
  }

  grid.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var c = e.target.closest ? e.target.closest('#fbGrid > *') : null;
    if (c !== cur) { reset(cur); cur = c; }
    if (!c) return;
    var r = c.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - 0.5;
    var y = (e.clientY - r.top) / r.height - 0.5;
    c.style.transition = 'transform .15s ease-out';
    c.style.transform = 'perspective(900px) rotateX(' + (-y * 8).toFixed(2) + 'deg) rotateY(' + (x * 8).toFixed(2) + 'deg)';
  }, { passive: true });

  grid.addEventListener('pointerleave', function () {
    reset(cur);
    cur = null;
  });
})();
