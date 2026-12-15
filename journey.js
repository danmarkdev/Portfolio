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

  var section = document.getElementById('projects');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.pc-card'));

  if (section && cards.length) {
    var gitSrc = document.querySelector('.pc-git');
    var root = el('div', 'pj');
    var head = el('div', 'pj-head');
    var side = el('p', 'pj-side', cards.length + ' projects');
    var list = el('div', 'pj-list');

    head.appendChild(el('h2', '', 'Selected Works'));
    if (gitSrc) {
      var git = el('a', 'pj-git', 'More on GitHub');
      git.href = gitSrc.href;
      git.target = '_blank';
      git.rel = 'noopener';
      side.appendChild(git);
    }
    head.appendChild(side);

    var peek = null, pimg = null;
    var cur = null, on = false;
    var tx = 0, ty = 0, x = 0, y = 0, rx = 0, ry = 0, raf = 0, placed = false;

    function hidePeek() {
      on = false;
      cur = null;
      if (peek) peek.classList.remove('on');
    }

    if (fine) {
      peek = el('figure', 'pj-peek');
      pimg = el('img');
      pimg.alt = '';
      pimg.draggable = false;
      peek.appendChild(pimg);
      document.body.appendChild(peek);
    }

    function loop() {
      raf = 0;
      var dx = tx - x, dy = ty - y;
      var k = reduce ? 1 : 0.16;
      x += dx * k;
      y += dy * k;
      var tRy = reduce ? 0 : Math.max(-14, Math.min(14, dx * 0.5));
      var tRx = reduce ? 0 : Math.max(-14, Math.min(14, -dy * 0.5));
      ry += (tRy - ry) * 0.2;
      rx += (tRx - rx) * 0.2;
      peek.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) perspective(800px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      if (on || Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3 || Math.abs(rx) > 0.05 || Math.abs(ry) > 0.05) {
        raf = requestAnimationFrame(loop);
      }
    }

    cards.forEach(function (c) {
      var img = c.querySelector('img');
      var more = c.querySelector('.pc-more');
      var titleEl = c.querySelector('h3');
      var title = titleEl ? titleEl.textContent.trim() : 'Project';
      var row = el('button', 'pj-row');
      row.type = 'button';
      row.setAttribute('aria-label', 'Open details of ' + title);
      row.__src = img ? img.getAttribute('src') : '';

      var th = el('img', 'pj-thumb');
      th.src = row.__src;
      th.alt = '';
      th.loading = 'lazy';
      th.draggable = false;

      var tags = el('span', 'pj-tags');
      Array.prototype.forEach.call(c.querySelectorAll('.pc-tags span'), function (t) {
        tags.appendChild(el('span', '', t.textContent.trim()));
      });

      row.appendChild(th);
      row.appendChild(el('span', 'pj-title', title));
      row.appendChild(tags);
      row.appendChild(el('span', 'pj-go', 'Details'));
      row.addEventListener('click', function () {
        hidePeek();
        if (more) more.click();
      });
      list.appendChild(row);
    });

    root.appendChild(head);
    root.appendChild(list);
    section.appendChild(root);

    if (peek) {
      list.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var row = e.target.closest ? e.target.closest('.pj-row') : null;
        if (!row) { hidePeek(); return; }
        var w = peek.offsetWidth || 340;
        var h = peek.offsetHeight || 212;
        var vw = document.documentElement.clientWidth;
        tx = e.clientX + 36 + w > vw - 12 ? e.clientX - 36 - w : e.clientX + 36;
        ty = Math.max(12, Math.min(window.innerHeight - h - 12, e.clientY - h / 2));
        if (row !== cur) {
          cur = row;
          pimg.src = row.__src;
        }
        if (!on) {
          on = true;
          if (!placed || !peek.classList.contains('on')) { x = tx; y = ty; placed = true; }
          peek.classList.add('on');
        }
        if (!raf) raf = requestAnimationFrame(loop);
      }, { passive: true });
      list.addEventListener('pointerleave', hidePeek);
      window.addEventListener('scroll', hidePeek, { passive: true });
      window.addEventListener('blur', hidePeek);
    }
  }
})();

;(function () {
  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var section = document.getElementById('expertise');
  var panel = section && section.querySelector('.tech-panel');
  var boxes = panel ? Array.prototype.slice.call(panel.querySelectorAll('.tech-icon-box')) : [];
  if (!boxes.length) return;

  var GROUPS = [
    ['Frontend', 'What the visitor sees and uses', ['HTML5', 'CSS3', 'JavaScript', 'Bootstrap', 'Tailwind CSS', 'React']],
    ['Backend and apps', 'Servers, logic and cross-platform apps', ['PHP', 'Laravel', 'Node.js', 'Java', 'C#', '.NET MAUI', 'ASP.NET']],
    ['Databases', 'Where the data lives', ['MySQL', 'SQLite', 'MongoDB', 'Supabase']],
    ['Hosting', 'Where the projects run', ['Vercel', 'Netlify', 'Render', 'InfinityFree', 'AeonFree', 'XAMPP']],
    ['Tools', 'Daily workflow and environment', ['Git', 'GitHub', 'VS Code', 'NetBeans', 'Visual Studio', 'Windows 10', 'MX Linux']]
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var where = {};
  GROUPS.forEach(function (g, i) {
    g[2].forEach(function (n) { where[n] = i; });
  });

  var root = el('div', 'stk');
  var head = el('div', 'stk-head');
  head.appendChild(el('h2', '', 'Technical Stacks'));
  head.appendChild(el('p', 'stk-hint', boxes.length + ' tools. Hover or tap one for details.'));
  root.appendChild(head);

  var lists = GROUPS.map(function (g) {
    var row = el('div', 'stk-grp');
    var lab = el('p', 'stk-lab', g[0]);
    lab.appendChild(el('small', '', g[1]));
    var list = el('div', 'stk-list');
    row.appendChild(lab);
    row.appendChild(list);
    root.appendChild(row);
    return list;
  });

  boxes.forEach(function (b) {
    var n = b.querySelector('.tech-tip-name');
    var name = n ? n.textContent.trim() : '';
    var i = where[name];
    if (i === undefined) i = GROUPS.length - 1;
    b.removeAttribute('style');
    b.appendChild(el('span', 'stk-name', name));
    lists[i].appendChild(b);
  });

  lists.forEach(function (l) {
    if (!l.children.length && l.parentNode) l.parentNode.remove();
  });

  section.appendChild(root);

  if (fine && !reduce) {
    root.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var b = e.target.closest ? e.target.closest('.tech-icon-box') : null;
      if (!b) return;
      var r = b.getBoundingClientRect();
      b.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 18).toFixed(1) + 'deg');
      b.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 18).toFixed(1) + 'deg');
    }, { passive: true });
    root.addEventListener('pointerout', function (e) {
      var b = e.target.closest ? e.target.closest('.tech-icon-box') : null;
      if (!b) return;
      b.style.removeProperty('--rx');
      b.style.removeProperty('--ry');
    });
  }
})();
