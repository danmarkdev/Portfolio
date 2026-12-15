;(function () {
  var hero = document.querySelector('.hero.hx');
  var stage = document.getElementById('photoStage');
  var portrait = hero && hero.querySelector('.portrait-img');
  if (!hero || !stage || !portrait) return;

  var CY = 0.52;
  var RX = 0.58;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var RINGS = [
    { r: 1, tilt: 0.2, roll: -0.05, speed: 0.22, names: ['HTML5', 'CSS3', 'JavaScript', 'PHP', 'Node.js', 'React'] },
    { r: 0.78, tilt: 0.27, roll: 0.07, speed: -0.3, names: ['Java', 'MySQL', 'Git', 'Tailwind CSS'] }
  ];

  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  function iconOf(name) {
    var boxes = document.querySelectorAll('#expertise .tech-icon-box');
    for (var i = 0; i < boxes.length; i++) {
      var n = boxes[i].querySelector('.tech-tip-name');
      if (!n || n.textContent.trim() !== name) continue;
      var holder = boxes[i].querySelector(':scope > .fb-icon');
      var node = holder && holder.querySelector('img, svg');
      if (!node) return null;
      var c = node.cloneNode(true);
      c.removeAttribute('width');
      c.removeAttribute('height');
      c.removeAttribute('style');
      if (c.tagName === 'IMG') {
        c.loading = 'eager';
        c.draggable = false;
        c.alt = '';
      }
      return c;
    }
    return null;
  }

  var old = document.getElementById('heroGL');
  if (old) old.remove();

  var back = el('div', 'hr-layer hr-back');
  var front = el('div', 'hr-layer hr-front');
  var cb = el('canvas');
  var cf = el('canvas');
  back.appendChild(cb);
  front.appendChild(cf);
  back.setAttribute('aria-hidden', 'true');
  front.setAttribute('aria-hidden', 'true');

  var z = parseInt(getComputedStyle(stage).zIndex, 10);
  if (isNaN(z)) z = 0;
  back.style.zIndex = z;
  front.style.zIndex = z;
  hero.insertBefore(back, stage);
  hero.insertBefore(front, stage.nextSibling);

  var cbx = cb.getContext('2d');
  var cfx = cf.getContext('2d');

  var chips = [];
  RINGS.forEach(function (ring, ri) {
    var nodes = ring.names.map(iconOf).filter(Boolean);
    nodes.forEach(function (node, i) {
      var chip = el('div', 'hr-chip');
      chip.appendChild(node);
      front.appendChild(chip);
      chips.push({ el: chip, ri: ri, phase: (i / nodes.length) * Math.PI * 2 + ri * 0.6, host: front });
    });
  });

  var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0;
  var t = 0, last = 0, visible = true, px = 0, py = 0;

  function size(w, h) {
    W = w;
    H = h;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    [cb, cf].forEach(function (c) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    });
  }

  function place(ring, th, tilt, roll) {
    var r = R * ring.r;
    var s = Math.sin(th);
    var x1 = r * Math.cos(th);
    var y1 = r * s * Math.sin(tilt);
    var z1 = r * s * Math.cos(tilt);
    var c = Math.cos(roll), sn = Math.sin(roll);
    var x2 = x1 * c - y1 * sn;
    var y2 = x1 * sn + y1 * c;
    var k = 1100 / (1100 - z1);
    return { x: cx + x2 * k, y: cy + y2 * k, z: z1 / r, k: k };
  }

  function stroke(ctx, isFront, ring) {
    var N = 180;
    var pen = false;
    ctx.beginPath();
    for (var i = 0; i <= N; i++) {
      var p = place(ring, (i / N) * Math.PI * 2, ring.cur.tilt, ring.cur.roll);
      var ok = isFront ? p.z >= -0.05 : p.z <= 0.05;
      if (ok) {
        if (pen) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
        pen = true;
      } else {
        pen = false;
      }
    }
    ctx.stroke();
  }

  function draw() {
    var hr = hero.getBoundingClientRect();
    var pr = portrait.getBoundingClientRect();
    if (!pr.width || !hr.width) return;
    if (Math.round(hr.width) !== W || Math.round(hr.height) !== H) size(Math.round(hr.width), Math.round(hr.height));

    cx = pr.left - hr.left + pr.width / 2;
    cy = pr.top - hr.top + pr.height * CY;
    R = Math.min(pr.height * RX, cx - 10, W - cx - 10);
    if (R < 40) R = 40;

    cbx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cfx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cbx.clearRect(0, 0, W, H);
    cfx.clearRect(0, 0, W, H);
    cbx.lineWidth = 1.5;
    cbx.strokeStyle = 'rgba(255,255,255,.6)';
    cfx.lineWidth = 1.6;
    cfx.strokeStyle = 'rgba(255,255,255,.85)';
    cfx.shadowColor = 'rgba(255,255,255,.55)';
    cfx.shadowBlur = 8;

    RINGS.forEach(function (ring) {
      ring.cur = { tilt: ring.tilt - py * 0.05, roll: ring.roll + px * 0.04 };
      stroke(cbx, false, ring);
      stroke(cfx, true, ring);
    });

    chips.forEach(function (c) {
      var ring = RINGS[c.ri];
      var p = place(ring, c.phase + t * ring.speed, ring.cur.tilt, ring.cur.roll);
      var depth = (p.z + 1) / 2;
      var sc = p.k * (0.92 + 0.12 * depth);
      var host = p.z >= 0 ? front : back;
      if (c.host !== host) {
        host.appendChild(c.el);
        c.host = host;
      }
      c.el.style.opacity = '1';
      c.el.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
    });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(48, last ? now - last : 16);
    last = now;
    if (!visible || document.hidden) return;
    if (!reduce) t += dt / 1000;
    var p = window.HERO_POINTER || { x: 0, y: 0 };
    px += (p.x - px) * 0.06;
    py += (p.y - py) * 0.06;
    draw();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
    }, { threshold: 0 }).observe(hero);
  }

  requestAnimationFrame(frame);
})();

;(function(){
  var h=document.getElementById('header');
  if(!h||window.matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var raf=0;
  function tilt(e){
    var r=h.getBoundingClientRect();
    var x=(e.clientX-r.left)/r.width;
    var y=(e.clientY-r.top)/r.height;
    cancelAnimationFrame(raf);
    raf=requestAnimationFrame(function(){
      h.style.setProperty('--ry',((x-.5)*10).toFixed(2)+'deg');
      h.style.setProperty('--rx',((.5-y)*8).toFixed(2)+'deg');
      h.style.setProperty('--mx',(x*100).toFixed(1)+'%');
      h.style.setProperty('--my',(y*100).toFixed(1)+'%');
    });
  }
  function reset(){
    cancelAnimationFrame(raf);
    h.classList.remove('touching');
    h.style.setProperty('--rx','0deg');
    h.style.setProperty('--ry','0deg');
    h.style.setProperty('--mx','50%');
    h.style.setProperty('--my','50%');
    var links=h.querySelectorAll('#nav a');
    for(var i=0;i<links.length;i++){
      links[i].style.setProperty('--tx','0px');
      links[i].style.setProperty('--ty','0px');
    }
  }
  h.addEventListener('pointerdown',function(e){
    if(e.pointerType!=='mouse')h.classList.add('touching');
    tilt(e);
  });
  h.addEventListener('pointermove',tilt);
  h.addEventListener('pointerleave',reset);
  h.addEventListener('pointerup',function(e){if(e.pointerType!=='mouse')reset();});
  h.addEventListener('pointercancel',reset);

  var nav=h.querySelector('#nav');
  if(nav){
    nav.addEventListener('pointermove',function(e){
      var a=e.target.closest&&e.target.closest('a');
      if(!a)return;
      var r=a.getBoundingClientRect();
      a.style.setProperty('--tx',((e.clientX-(r.left+r.width/2))*.18).toFixed(1)+'px');
      a.style.setProperty('--ty',((e.clientY-(r.top+r.height/2))*.28).toFixed(1)+'px');
    });
    nav.addEventListener('pointerout',function(e){
      var a=e.target.closest&&e.target.closest('a');
      if(!a)return;
      a.style.setProperty('--tx','0px');
      a.style.setProperty('--ty','0px');
    });
  }
})();

;(function(){
  var links=document.querySelectorAll('#nav a:not(.nav-ext),.mobile-nav a:not(.nav-ext)');
  function hashOf(a){
    var h=a.getAttribute('href')||'';
    var i=h.indexOf('#');
    return i<0?'':h.slice(i+1);
  }
  function setActive(hash){
    for(var i=0;i<links.length;i++){
      links[i].classList.toggle('active',hashOf(links[i])===hash);
      links[i].style.setProperty('--tx','0px');
      links[i].style.setProperty('--ty','0px');
    }
  }
  for(var i=0;i<links.length;i++){
    links[i].addEventListener('click',function(){
      var hash=hashOf(this);
      if(hash)setActive(hash);
      this.blur();
    });
  }
})();

;(function(){
  var reduce=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var sec=null,all=document.querySelectorAll('section');
  for(var i=0;i<all.length;i++){
    if(/Technical Stacks/i.test(all[i].textContent)){sec=all[i];break;}
  }
  if(!sec)return;

  var chips=[],icons=sec.querySelectorAll('img,svg');
  for(var j=0;j<icons.length;j++){
    var n=icons[j].parentElement;
    while(n&&n!==sec){
      var t=(n.textContent||'').trim();
      if(t){
        if(t.length<=24&&n.querySelectorAll('img,svg').length<=2&&chips.indexOf(n)<0)chips.push(n);
        break;
      }
      n=n.parentElement;
    }
  }
  if(!chips.length)return;

  if(!reduce)document.documentElement.classList.add('tx-js');

  function bind(c,idx){
    if(getComputedStyle(c).display==='inline')c.style.display='inline-flex';
    c.classList.add('tx3d');
    c.style.setProperty('--d',(Math.min(idx,24)*0.04).toFixed(2)+'s');
    c.style.setProperty('--f','-'+(Math.random()*5).toFixed(2)+'s');
    if(reduce)return;

    var raf=0,timer=0;
    function move(e){
      var r=c.getBoundingClientRect();
      var x=(e.clientX-r.left)/r.width-.5;
      var y=(e.clientY-r.top)/r.height-.5;
      cancelAnimationFrame(raf);
      raf=requestAnimationFrame(function(){
        c.style.setProperty('--ry',(x*28).toFixed(1)+'deg');
        c.style.setProperty('--rx',(-y*24).toFixed(1)+'deg');
      });
    }
    function reset(){
      cancelAnimationFrame(raf);
      c.classList.remove('tx-hot');
      c.style.setProperty('--rx','0deg');
      c.style.setProperty('--ry','0deg');
    }
    c.addEventListener('pointerenter',function(e){
      clearTimeout(timer);
      c.classList.add('tx-hot');
      move(e);
    });
    c.addEventListener('pointermove',move);
    c.addEventListener('pointerleave',reset);
    c.addEventListener('pointercancel',reset);
    c.addEventListener('pointerup',function(e){
      if(e.pointerType!=='mouse'){
        clearTimeout(timer);
        timer=setTimeout(reset,380);
      }
    });
    c.addEventListener('click',function(){
      c.classList.remove('tx-pop');
      void c.offsetWidth;
      c.classList.add('tx-pop');
      setTimeout(function(){c.classList.remove('tx-pop');},480);
    });
  }

  for(var k=0;k<chips.length;k++)bind(chips[k],k);

  if(!('IntersectionObserver' in window)){
    for(var m=0;m<chips.length;m++)chips[m].classList.add('tx-in');
    return;
  }
  var io=new IntersectionObserver(function(es){
    for(var q=0;q<es.length;q++){
      if(es[q].isIntersecting){
        es[q].target.classList.add('tx-in');
        io.unobserve(es[q].target);
      }
    }
  },{threshold:.15});
  for(var p=0;p<chips.length;p++)io.observe(chips[p]);
})();
