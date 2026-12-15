(function () {
  var nativeRAF = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) {
    return nativeRAF(function (t) {
      if (window.CERT_DRAGGING && !cb.__keep) {
        window.requestAnimationFrame(cb);
        return;
      }
      cb(t);
    });
  };
})();

var COARSE = false;
var LITE = false;
try {
  COARSE = window.matchMedia('(pointer: coarse)').matches;
  var _reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var _mem = navigator.deviceMemory || 8;
  var _cores = navigator.hardwareConcurrency || 8;
  LITE = false;
} catch (e) {}
if (LITE) document.documentElement.classList.add('lite-mode');

var SCROLL_FNS = [];
var SCROLLING = false;
window.CERT_DRAGGING = false;

var SFX = (function () {
  var audioCtx = null;
  var master = null;
  var audioUnlocked = false;
  var keepAlive = null;
  var lastTick = 0;
  var lastScroll = 0;
  var MUTE_KEY = 'portfolio_sound_muted';
  var muted = false;
  var isTouch = false;

  try { muted = localStorage.getItem(MUTE_KEY) === 'true'; } catch (e) { muted = false; }
  try { isTouch = window.matchMedia('(pointer: coarse)').matches; } catch (e) { isTouch = false; }

  function isMuted() { return muted; }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false'); } catch (e) {}
  }

  function makeSilentWav() {
    var rate = 8000, n = 800;
    var buf = new ArrayBuffer(44 + n);
    var v = new DataView(buf);
    function s(o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVE'); s(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    s(36, 'data'); v.setUint32(40, n, true);
    for (var i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }

  function iosPlayback() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try {
      if (!keepAlive) {
        keepAlive = document.createElement('audio');
        keepAlive.setAttribute('playsinline', '');
        keepAlive.setAttribute('webkit-playsinline', '');
        keepAlive.loop = true;
        keepAlive.src = makeSilentWav();
      }
      if (keepAlive.paused) {
        var p = keepAlive.play();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }

  function init() {
    try {
      if (muted) return;
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        master = audioCtx.createGain();
        master.gain.value = 1;
        master.connect(audioCtx.destination);
        audioCtx.onstatechange = function () {
          if (audioCtx.state === 'running') audioUnlocked = true;
        };
      }
      if (audioCtx.state !== 'running') audioCtx.resume();
      if (!audioUnlocked) {
        var buffer = audioCtx.createBuffer(1, 1, 22050);
        var source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.start(0);
        iosPlayback();
      }
    } catch (e) {}
  }

  function pop(type, f1, f2, dur, vol, offset) {
    try {
      init();
      if (!audioCtx || !master || muted) return;
      var t = audioCtx.currentTime + (offset || 0);
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (err) {}
  }

  return {
    unlock: init,
    isMuted: isMuted,
    setMuted: setMuted,
    isRunning: function () { return !!audioCtx && audioCtx.state === 'running'; },
    hover: function () {
      if (muted) return;
      pop('sine', 2600, 550, 0.012, 0.35, 0);
    },
    click: function () {
      if (muted) return;
      pop('triangle', 1600, 220, 0.035, 0.5, 0);
    },
    tick: function () {
      if (muted) return;
      var now = Date.now();
      if (now - lastTick < 35) return;
      lastTick = now;
      pop('sine', 2800, 800, 0.009, 0.25, 0);
    },
    scroll: function () {
      if (muted) return;
      var now = Date.now();
      if (now - lastScroll < (isTouch ? 160 : 70)) return;
      lastScroll = now;
      pop('sine', 1500, 700, 0.014, 0.14, 0);
    },
    shuffle: function () {
      if (muted) return;
      [0, 0.035, 0.075].forEach(function (offset, idx) {
        pop('triangle', 1800 - idx * 250, 600 - idx * 100, 0.025, 0.35 - idx * 0.08, offset);
      });
    }
  };
})();

(function () {
  var evts = ['pointerdown', 'pointerup', 'pointermove', 'mousemove', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown', 'scroll'];
  function unlock() {
    SFX.unlock();
    if (SFX.isRunning()) {
      evts.forEach(function (evt) {
        window.removeEventListener(evt, unlock, true);
      });
    }
  }
  evts.forEach(function (evt) {
    window.addEventListener(evt, unlock, { passive: true, capture: true });
  });
})();

var SFX_SELECTOR = 'a, button, .hamburger, .tech-icon-box, .stack-badge, .project-card, .cert-item, .testi-card, .edu-node';
var sfxHovered = null;

document.addEventListener('mouseover', function (e) {
  if (window.CERT_DRAGGING) return;
  var c = e.target && e.target.closest ? e.target.closest(SFX_SELECTOR) : null;
  if (c && c !== sfxHovered) {
    sfxHovered = c;
    SFX.hover();
  }
});
document.addEventListener('mouseout', function (e) {
  if (!sfxHovered) return;
  var related = e.relatedTarget;
  if (!related || !sfxHovered.contains(related)) sfxHovered = null;
});

document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest(SFX_SELECTOR) : null;
  if (t) SFX.click();
});

document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest('.edu-item, .edu-school, .edu-year') : null;
  if (t) SFX.tick();
});

(function () {
  var ON_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
    '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  var OFF_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
    '<line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'soundToggle';
  btn.className = 'sound-toggle';

  function paint() {
    var m = SFX.isMuted();
    btn.innerHTML = m ? OFF_ICON : ON_ICON;
    btn.classList.toggle('is-muted', m);
    btn.setAttribute('aria-pressed', m ? 'true' : 'false');
    btn.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off');
    btn.title = m ? 'Sound off' : 'Sound on';
  }

  btn.addEventListener('click', function () {
    SFX.setMuted(!SFX.isMuted());
    paint();
  });

  paint();
  document.body.appendChild(btn);
})();

(function () {
  var st = document.createElement('style');
  st.textContent =
    '.btn-primary.is-pressed,.contact-form button.is-pressed{' +
      'background:#ffffff !important;color:#050507 !important;' +
      'box-shadow:0 10px 24px rgba(255,255,255,.22) !important;' +
      'transform:scale(.97) !important;border-color:#ffffff !important}' +
    '.back-home.is-pressed{color:#ffffff !important;font-weight:700 !important}';
  document.head.appendChild(st);

  var PRESS_SEL = '.btn-primary, .contact-form button, .back-home';
  var timers = new WeakMap();

  function flash(el) {
    el.classList.add('is-pressed');
    clearTimeout(timers.get(el));
    timers.set(el, setTimeout(function () { el.classList.remove('is-pressed'); }, 1200));
  }

  document.addEventListener('pointerdown', function (e) {
    var el = e.target && e.target.closest ? e.target.closest(PRESS_SEL) : null;
    if (el) flash(el);
  }, true);

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a.btn-primary, a.back-home') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || a.hasAttribute('download')) return;
    e.preventDefault();
    flash(a);
    setTimeout(function () {
      if (href.charAt(0) === '#') {
        var target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        try { history.pushState(null, '', href); } catch (err) {}
      } else {
        window.location.href = href;
      }
    }, 220);
  }, true);
})();

document.querySelectorAll('.fb-icon img').forEach(function (img) {
  img.addEventListener('error', function () {
    var wrap = img.closest('.fb-icon');
    var alt = img.getAttribute('alt') || '?';
    var initials = (alt.replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || '?').toUpperCase();

    var dark = true;
    if (wrap) {
      var bg = getComputedStyle(wrap).backgroundColor;
      var rgb = bg && bg.match(/\d+/g);
      if (rgb && rgb.length >= 3) {
        var lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
        dark = lum > 150;
      }
    }

    var span = document.createElement('span');
    span.textContent = initials;
    span.style.cssText =
      'font-family:var(--font-heading, sans-serif);font-weight:700;' +
      'font-size:.55em;line-height:1;color:' + (dark ? '#12162b' : '#ffffff') + ';';
    img.replaceWith(span);
  }, { once: true });
});

var hbg=document.getElementById('hbg');
var mnav=document.getElementById('mnav');
if(hbg&&mnav){
  hbg.addEventListener('click',function(){
    var isOpen=mnav.classList.toggle('open');
    hbg.classList.toggle('open',isOpen);
    document.body.classList.toggle('menu-open',isOpen);
    hbg.setAttribute('aria-expanded',isOpen?'true':'false');
  });
}
function closeMenu(){
  if(hbg) hbg.classList.remove('open');
  if(mnav) mnav.classList.remove('open');
  document.body.classList.remove('menu-open');
  if(hbg) hbg.setAttribute('aria-expanded','false');
}

var MOBILE_BREAKPOINT = window.matchMedia('(max-width: 960px)');
function handleBreakpointChange(e){
  if(!e.matches) closeMenu();
}
if (MOBILE_BREAKPOINT.addEventListener) {
  MOBILE_BREAKPOINT.addEventListener('change', handleBreakpointChange);
} else if (MOBILE_BREAKPOINT.addListener) {
  MOBILE_BREAKPOINT.addListener(handleBreakpointChange);
}

var sections=document.querySelectorAll('section[id]');
var navLinks=document.querySelectorAll('#nav a:not(.nav-cta)');
var mobileNavLinks=document.querySelectorAll('#mnav a');
var headerEl=document.getElementById('header');
var orbitEl=document.getElementById('photoOrbit');
var sectionCache=[];

function measureSections(){
  var base=window.pageYOffset||document.documentElement.scrollTop||0;
  sectionCache=[];
  Array.prototype.forEach.call(sections,function(s){
    if(s.offsetParent===null&&getComputedStyle(s).position!=='fixed') return;
    var top=s.getBoundingClientRect().top+base;
    sectionCache.push({ id:s.id, top:top });
  });
  sectionCache.sort(function(a,b){ return a.top-b.top; });
}
measureSections();

(function(){
  var lastY=window.scrollY||0;
  var acc=0;
  var queued=false;
  var lastCur=null;

  var scrollEndT;
  function frame(){
    queued=false;
    var y=window.scrollY||0;

    if(COARSE){
      if(!SCROLLING){ SCROLLING=true; if(orbitEl) orbitEl.classList.add('is-scrolling'); }
      clearTimeout(scrollEndT);
      scrollEndT=setTimeout(function(){
        SCROLLING=false;
        if(orbitEl) orbitEl.classList.remove('is-scrolling');
      },160);
    }

    acc+=Math.abs(y-lastY);
    lastY=y;
    if(acc>=(COARSE?120:70)){ acc=0; SFX.scroll(); }

    if(headerEl) headerEl.classList.toggle('scrolled',y>30);

    var cur=sectionCache.length?sectionCache[0].id:'';
    for(var i=0;i<sectionCache.length;i++){
      if(y>=sectionCache[i].top-140) cur=sectionCache[i].id;
    }
    var docH=document.documentElement.scrollHeight;
    if(sectionCache.length&&window.innerHeight+y>=docH-4){
      cur=sectionCache[sectionCache.length-1].id;
    }
    if(cur!==lastCur){
      lastCur=cur;
      navLinks.forEach(function(a){ a.classList.toggle('active',a.getAttribute('href')==='#'+cur); });
      mobileNavLinks.forEach(function(a){ a.classList.toggle('active',a.getAttribute('href')==='#'+cur); });
    }

    for(var j=0;j<SCROLL_FNS.length;j++) SCROLL_FNS[j]();
  }

  window.addEventListener('scroll',function(){
    if(!queued){ queued=true; requestAnimationFrame(frame); }
  },{passive:true});

  window.addEventListener('load',function(){ measureSections(); frame(); });
  var rT;
  window.addEventListener('resize',function(){
    clearTimeout(rT);
    rT=setTimeout(function(){ measureSections(); frame(); },150);
  });
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){ measureSections(); frame(); });
  frame();
})();

var stackTabs = document.getElementById('stackTabs');
if(stackTabs){
  var tabBtns = stackTabs.querySelectorAll('.stack-tab-btn');
  var panels = document.querySelectorAll('.stack-panel');
  stackTabs.addEventListener('click', function(e){
    var btn = e.target.closest('.stack-tab-btn');
    if(!btn) return;
    var target = btn.getAttribute('data-tab');
    tabBtns.forEach(function(b){ b.classList.toggle('active', b===btn); });
    panels.forEach(function(p){ p.classList.toggle('active', p.getAttribute('data-panel')===target); });
  });
}

var obs=new IntersectionObserver(function(entries){
  entries.forEach(function(e,i){
    if(e.isIntersecting){
      setTimeout(function(){ e.target.classList.add('visible'); },i*60);
      obs.unobserve(e.target);
    }
  });
},{threshold:.05,rootMargin:'0px 0px 120px 0px'});
document.querySelectorAll('.reveal').forEach(function(el){ obs.observe(el); });

var MARQUEE_STEPS = [];
var MARQUEE_LAST = null;
var MARQUEE_STARTED = false;

function marqueeLoop(t){
  requestAnimationFrame(marqueeLoop);
  if(MARQUEE_LAST === null) MARQUEE_LAST = t;
  var dt = (t - MARQUEE_LAST) / 1000;
  MARQUEE_LAST = t;
  if(dt > 0.05) dt = 0.05;
  if(document.hidden) return;
  for(var i = 0; i < MARQUEE_STEPS.length; i++) MARQUEE_STEPS[i](dt);
}
marqueeLoop.__keep = true;

function initSwipeMarquee(trackId, loopSeconds, direction){
  direction = direction || 1;
  var track = document.getElementById(trackId);
  var wrap = track ? track.closest('.projects-marquee, .cert-marquee-row') : null;
  if(!track || !wrap) return;

  Array.prototype.slice.call(track.children).forEach(function(k){
    if(k.getAttribute('aria-hidden') === 'true') track.removeChild(k);
  });
  var items = Array.prototype.slice.call(track.children);
  if(!items.length) return;

  var period = 0;
  var pos = 0;
  var speed = 0;
  var lastW = 0;
  var inView = true;

  var dragging = false;
  var moved = false;
  var startX = 0;
  var startPos = 0;
  var curDx = 0;
  var lastSoundDx = 0;
  var activePointerId = null;
  var vel = 0;
  var momentum = false;
  var lastX = 0;
  var lastT = 0;
  var lastRendered = null;
  var wheelUntil = 0;
  var MAX_V = 3500;
  var FRICTION = 3.2;

  function prepImgs(root){
    Array.prototype.forEach.call(root.querySelectorAll('img'), function(im){
      im.decoding = 'async';
      im.loading = 'eager';
      im.draggable = false;
      im.style.webkitUserDrag = 'none';
      im.style.webkitTouchCallout = 'none';
    });
  }
  prepImgs(track);

  function makeClone(it){
    var cl = it.cloneNode(true);
    cl.classList.add('is-clone');
    cl.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(cl.querySelectorAll('img'), function(im){ im.alt = ''; });
    prepImgs(cl);
    return cl;
  }

  function wrapPos(p){
    if(period <= 0) return 0;
    p = p % period;
    if(p < 0) p += period;
    return p;
  }

  function build(){
    Array.prototype.slice.call(track.querySelectorAll('.is-clone')).forEach(function(n){
      track.removeChild(n);
    });
    var probe = makeClone(items[0]);
    track.appendChild(probe);
    var p = probe.offsetLeft - items[0].offsetLeft;
    track.removeChild(probe);
    if(p <= 0) return false;
    period = p;

    var vw = wrap.clientWidth || window.innerWidth;
    var sets = Math.max(2, Math.ceil(1 + vw / period) + 1);
    for(var c = 1; c < sets; c++){
      items.forEach(function(it){ track.appendChild(makeClone(it)); });
    }
    speed = (period / loopSeconds) * direction;
    return true;
  }

  function render(){
    if(lastRendered !== null && Math.abs(pos - lastRendered) < 0.02) return;
    lastRendered = pos;
    track.style.transform = 'translate3d(' + (-pos).toFixed(2) + 'px,0,0)';
  }

  function rebuild(first){
    var frac = (!first && period) ? wrapPos(pos) / period : 0;
    if(!build()) return;
    lastW = wrap.clientWidth;
    pos = frac * period;
    lastRendered = null;
    render();
  }

  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      inView = entries[0].isIntersecting;
    },{ rootMargin:'120px' }).observe(wrap);
  }

  track.style.animation = 'none';
  track.style.userSelect = 'none';
  track.style.webkitUserSelect = 'none';
  track.style.webkitTouchCallout = 'none';
  track.style.willChange = 'transform';
  track.style.backfaceVisibility = 'hidden';
  track.style.touchAction = 'pan-y';
  wrap.style.touchAction = 'pan-y';
  wrap.style.overscrollBehaviorX = 'contain';

  var rT;
  function onResize(){
    clearTimeout(rT);
    rT = setTimeout(function(){
      if(wrap.clientWidth !== lastW) rebuild(false);
    }, 150);
  }

  function step(dt){
    if(!period) return;
    if(!dragging && !inView) return;

    if(dragging){
      if(moved) pos = wrapPos(startPos - curDx);
    } else if(momentum){
      pos = wrapPos(pos + vel * dt);
      vel *= Math.pow(1 / (1 + FRICTION), dt);
      if(Math.abs(vel) < 40){
        momentum = false;
        vel = 0;
      }
    } else if(performance.now() >= wheelUntil){
      pos = wrapPos(pos + speed * dt);
    }
    render();
  }

  function setDragging(on){
    track.classList.toggle('dragging', on);
    document.body.classList.toggle('cert-dragging', on);
    window.CERT_DRAGGING = on;
  }

  function pointerDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    moved = false;
    momentum = false;
    vel = 0;
    curDx = 0;
    startX = e.clientX;
    startPos = pos;
    lastX = e.clientX;
    lastT = performance.now();
    lastSoundDx = 0;
    activePointerId = e.pointerId;
  }

  function pointerMove(e){
    if(!dragging) return;
    var dx = e.clientX - startX;
    if(!moved && Math.abs(dx) > 12){
      moved = true;
      setDragging(true);
      SFX.tick();
      startX = e.clientX;
      startPos = pos;
      lastX = e.clientX;
      lastT = performance.now();
      lastSoundDx = 0;
      dx = 0;
      if(track.setPointerCapture){
        try{ track.setPointerCapture(activePointerId); }catch(err){}
      }
    }
    if(!moved) return;

    curDx = dx;

    var now = performance.now();
    var dtm = now - lastT;
    if(dtm > 0){
      var inst = -(e.clientX - lastX) / dtm * 1000;
      vel = vel * 0.6 + inst * 0.4;
      lastX = e.clientX;
      lastT = now;
    }

    if(Math.abs(dx - lastSoundDx) > 90){
      SFX.tick();
      lastSoundDx = dx;
    }
  }

  function pointerUp(e){
    if(!dragging) return;
    if(e && e.pointerId !== undefined && activePointerId !== null && e.pointerId !== activePointerId) return;
    dragging = false;
    if(moved){
      setDragging(false);
      if(track.releasePointerCapture){
        try{ track.releasePointerCapture(activePointerId); }catch(err){}
      }
      if(performance.now() - lastT > 80) vel = 0;
      vel = Math.max(-MAX_V, Math.min(MAX_V, vel));
      if(Math.abs(vel) > 40) momentum = true;
    }
  }

  wrap.addEventListener('wheel', function(e){
    if(Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    momentum = false;
    vel = 0;
    pos = wrapPos(pos + e.deltaX);
    wheelUntil = performance.now() + 900;
  }, { passive:false });

  track.addEventListener('pointerdown', pointerDown);
  track.addEventListener('pointermove', pointerMove, { passive:true });
  track.addEventListener('lostpointercapture', function(e){
    if(e.target !== track) return;
    pointerUp(e);
  });
  window.addEventListener('pointerup', pointerUp);
  window.addEventListener('pointercancel', pointerUp);
  window.addEventListener('blur', pointerUp);

  track.addEventListener('click', function(e){
    if(moved){ e.preventDefault(); e.stopPropagation(); }
  }, true);

  window.addEventListener('resize', onResize);
  window.addEventListener('load', function(){ rebuild(false); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ rebuild(false); });
  rebuild(true);

  MARQUEE_STEPS.push(step);
  if(!MARQUEE_STARTED){
    MARQUEE_STARTED = true;
    requestAnimationFrame(marqueeLoop);
  }
}

initSwipeMarquee('certTrack', 75, 1);
initSwipeMarquee('certTrack2', 75, -1);

var PAGE_LOADED = Date.now();

function sendMsg(){
  var val=function(id){ var el=document.getElementById(id); return el?el.value.trim():''; };
  var name=val('cf-name'), email=val('cf-email'), subject=val('cf-subject'), msg=val('cf-msg');
  var status=document.getElementById('cf-status');
  var btn=document.getElementById('cf-btn');
  if(!status||!btn) return;

  if(!name||!email||!msg){ status.style.color='#ff6b6b'; status.textContent='Please fill in all required fields.'; return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ status.style.color='#ff6b6b'; status.textContent='Please enter a valid email address.'; return; }

  btn.disabled=true; btn.textContent='Sending...';
  status.style.color='#a4a7b8'; status.textContent='Sending your message\u2026';

  var formData = new URLSearchParams();
  formData.append('name', name);
  formData.append('email', email);
  formData.append('subject', subject || 'New message from Portfolio');
  formData.append('message', msg);
  formData.append('website', val('cf-website'));
  formData.append('elapsed', Date.now() - PAGE_LOADED);

  fetch('https://script.google.com/macros/s/AKfycbzFKLKp7Z-6tA3BH80f1bpkj9ORJrDVIL4dOi7WMWazKDgszjCdHUoMo1_8FNY0eec/exec', { method:'POST', body: formData })
    .then(function(res){ return res.text(); })
    .then(function(txt){
      var data=null;
      try{ data=JSON.parse(txt); }catch(e){}
      if(data && data.ok){
        status.style.color='#22c55e'; status.textContent='Message Sent!';
        ['cf-name','cf-email','cf-subject','cf-msg'].forEach(function(id){
          var el=document.getElementById(id); if(el) el.value='';
        });
      } else if(data && data.error==='rate'){
        status.style.color='#ff6b6b'; status.textContent='Too many messages. Please try again later.';
      } else {
        status.style.color='#ff6b6b'; status.textContent='Failed to send. Please try again.';
      }
    })
    .catch(function(){
      status.style.color='#ff6b6b'; status.textContent='Failed to send. Please try again.';
    })
    .then(function(){
      btn.textContent='SEND MESSAGE'; btn.disabled=false;
    });
}

function isEditable(t){
  return !!(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"], .fb-dialog'));
}
document.addEventListener('copy',function(e){ if(!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('cut',function(e){ if(!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('contextmenu',function(e){ if(!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('keydown',function(e){
  if(e.key==='F12'||(e.ctrlKey&&e.shiftKey&&['i','j'].includes(e.key.toLowerCase()))) e.preventDefault();
  if(isEditable(e.target)) return;
  if((e.ctrlKey||e.metaKey)&&['c','x','u','s','a'].includes(e.key.toLowerCase())) e.preventDefault();
});

(function () {
  var deck = document.getElementById('testiDeck');
  if (!deck) return;

  var cards = Array.prototype.slice.call(deck.querySelectorAll('.testi-card'));
  if (!cards.length) return;

  var dotsWrap = document.getElementById('testiDots');
  if (dotsWrap) dotsWrap.style.display = 'none';

  var SHORT_TEXT = {
    'Josh Aguilera':    'Danmark did a great job on the HealthSync Clinic Management System. It\u2019s simple, organized, and easy to use, with features that are practical for daily clinic tasks.',
    'Julia Sardalla':   'The AI Danmark created for me is easy to use and has a creative design. It helped me with my tasks and improved the quality of my work.',
    'Clark Zablan':     'Danmark is a highly skilled developer and a reliable, great friend who genuinely helped me solve my programming problems when I needed it most.',
    'Shanell Jamandre': 'Danmark gave me a hugeee help in creating the minigame I desired for my activity simulation for practice teaching. It went to success as he resolved the issues in my minigame program.'
  };

  var MAX_CHARS = 170;
  function shorten(t) {
    t = t.replace(/\s+/g, ' ').trim();
    var parts = t.replace(/([.!?])\s+/g, '$1|').split('|');
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var next = (out ? out + ' ' : '') + parts[i];
      if (i > 0 && next.length > MAX_CHARS) break;
      out = next;
    }
    return out;
  }

  cards.forEach(function (c) {
    if (c.querySelector('.testi-head')) return;
    var top = c.querySelector('.testi-card-top');
    var footer = c.querySelector('.testi-footer');
    var text = c.querySelector('.testi-text');
    var quote = top && top.querySelector('.testi-quote-icon');
    var rating = top && top.querySelector('.testi-rating');
    var avatar = footer && footer.querySelector('.testi-avatar');
    var name = footer && footer.querySelector('.testi-name');

    var personName = name ? name.textContent.trim() : '';

    var head = document.createElement('div');
    head.className = 'testi-head';
    if (avatar) head.appendChild(avatar);
    if (name) head.appendChild(name);
    if (rating) head.appendChild(rating);

    if (text) {
      text.textContent = SHORT_TEXT[personName] || shorten(text.textContent);
    }

    c.innerHTML = '';
    c.appendChild(head);
    if (quote) c.appendChild(quote);
    if (text) c.appendChild(text);
  });

  var n = cards.length;
  var active = 0;

  function isMobile() {
    return window.matchMedia('(max-width:700px)').matches;
  }

  function sizeDeck() {
    var max = 0;
    cards.forEach(function (c) { c.style.height = 'auto'; });
    cards.forEach(function (c) { max = Math.max(max, c.offsetHeight); });
    cards.forEach(function (c) { c.style.height = max + 'px'; });
    var extra = isMobile() ? 2 * 46 + 24 : 3 * 26 + 30;
    deck.style.height = (max + extra) + 'px';
  }

  function render() {
    var half = Math.floor(n / 2);
    var maxShown = Math.max(3, half);
    cards.forEach(function (c, i) {
      var o = ((i - active + n + half) % n) - half;
      var r = (i - active + n) % n;
      c.style.setProperty('--o', o);
      c.style.setProperty('--a', Math.abs(o));
      c.style.setProperty('--r', r);
      c.classList.toggle('testi-active', i === active);
      c.classList.toggle('testi-far', r > 2);
      c.classList.toggle('testi-out', Math.abs(o) > maxShown);
    });
  }

  function goTo(i) {
    var next = (i + n) % n;
    if (next !== active) SFX.shuffle();
    active = next;
    render();
  }

  cards.forEach(function (card, i) {
    card.addEventListener('click', function () {
      if (i !== active) goTo(i);
    });
  });

  var sx = null, sy = null;
  deck.addEventListener('touchstart', function (e) {
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
  }, { passive: true });
  deck.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    var dy = e.changedTouches[0].clientY - sy;
    sx = sy = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      goTo(active + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  var lastW = window.innerWidth;
  var resizeT;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(resizeT);
    resizeT = setTimeout(sizeDeck, 120);
  });
  window.addEventListener('load', sizeDeck);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeDeck);

  sizeDeck();
  render();
})();

function computeTipShift(box){
  var tip = box.querySelector('.tech-tip');
  if(!tip) return;
  var margin = 12;

  box.classList.remove('tip-flip');
  box.style.setProperty('--tip-shift','0px');

  var boxRect = box.getBoundingClientRect();

  var tipHeight = tip.offsetHeight;
  var spaceAbove = boxRect.top;
  if (spaceAbove < tipHeight + 14 + 20) {
    box.classList.add('tip-flip');
  }

  var tipWidth = tip.offsetWidth;
  var vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
  var centerX = boxRect.left + boxRect.width / 2;
  var tipLeft = centerX - tipWidth / 2;
  var tipRight = centerX + tipWidth / 2;

  var shift = 0;
  if (tipLeft < margin) {
    shift = margin - tipLeft;
  } else if (tipRight > vw - margin) {
    shift = (vw - margin) - tipRight;
  }
  box.style.setProperty('--tip-shift', shift + 'px');
}

document.querySelectorAll('.tech-icon-box').forEach(function(box){
  box.addEventListener('mouseenter', function(){ computeTipShift(box); });
  box.addEventListener('touchstart', function(){ computeTipShift(box); }, { passive:true });
  box.addEventListener('focus', function(){ computeTipShift(box); }, true);
});

function adjustAllTechTips(){
  document.querySelectorAll('.tech-icon-box').forEach(computeTipShift);
}
(function(){
  var lastW = window.innerWidth;
  var t;
  function later(){
    clearTimeout(t);
    t = setTimeout(adjustAllTechTips, 200);
  }
  window.addEventListener('load', adjustAllTechTips);
  window.addEventListener('resize', function(){
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    later();
  });
  window.addEventListener('orientationchange', later);
})();

(function () {
  function fixTextNode(node) {
    var text = node.nodeValue;
    if (text.indexOf('-') === -1) return;
    var parts = text.split(/(\S+-\S+)/g);
    var frag = document.createDocumentFragment();
    parts.forEach(function (part, i) {
      if (i % 2 === 1) {
        var span = document.createElement('span');
        span.style.whiteSpace = 'nowrap';
        span.textContent = part;
        frag.appendChild(span);
      } else if (part) {
        frag.appendChild(document.createTextNode(part));
      }
    });
    node.parentNode.replaceChild(frag, node);
  }

  function fix(el) {
    if (el.getAttribute('data-nohyphen') === '1') return;
    var nodes = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; });
    nodes.forEach(fixTextNode);
    el.setAttribute('data-nohyphen', '1');
  }

  var HIGHLIGHTS = ['web based capstone system'];

  function highlight(el) {
    HIGHLIGHTS.forEach(function (phrase) {
      var lower = phrase.toLowerCase();
      var nodes = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; });
      nodes.forEach(function (node) {
        var idx = node.nodeValue.toLowerCase().indexOf(lower);
        if (idx === -1) return;
        var text = node.nodeValue;
        var span = document.createElement('span');
        span.className = 'hl-white';
        span.style.color = '#ffffff';
        span.style.fontWeight = '700';
        span.textContent = text.substr(idx, phrase.length);
        var frag = document.createDocumentFragment();
        if (idx > 0) frag.appendChild(document.createTextNode(text.slice(0, idx)));
        frag.appendChild(span);
        if (idx + phrase.length < text.length) frag.appendChild(document.createTextNode(text.slice(idx + phrase.length)));
        node.parentNode.replaceChild(frag, node);
      });
    });
  }

  function run() {
    document.querySelectorAll('.project-card-desc').forEach(function (el) {
      highlight(el);
      fix(el);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();

(function(){
  var overlay=document.createElement('div');
  overlay.className='cert-viewer';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-hidden','true');
  overlay.innerHTML='<button type="button" class="cert-viewer-close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button><figure class="cert-viewer-figure"><img class="cert-viewer-img" alt=""/><figcaption class="cert-viewer-caption"></figcaption></figure>';
  document.body.appendChild(overlay);

  var img=overlay.querySelector('.cert-viewer-img');
  var cap=overlay.querySelector('.cert-viewer-caption');
  var closeBtn=overlay.querySelector('.cert-viewer-close');
  var down=false;
  var moved=false;
  var startX=0;
  var startY=0;

  function openViewer(item){
    var thumb=item.querySelector('img');
    if(!thumb)return;
    var title=item.querySelector('h4');
    var source=item.querySelector('p');
    var text=[];
    if(title)text.push(title.textContent.trim());
    if(source)text.push(source.textContent.trim());
    var nextSrc=thumb.currentSrc||thumb.src;
    clearTimeout(clearT);
    img.style.transition='none';
    img.style.opacity='0';
    img.onload=function(){
      img.style.transition='opacity .2s ease';
      img.style.opacity='1';
    };
    img.onerror=function(){
      img.style.transition='opacity .2s ease';
      img.style.opacity='1';
    };
    img.removeAttribute('src');
    img.alt=title?title.textContent.trim():'Certificate';
    cap.textContent=text.join(' - ');
    img.src=nextSrc;
    if(img.complete&&img.naturalWidth>0){
      img.style.transition='opacity .2s ease';
      img.style.opacity='1';
    }
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden','false');
    document.body.classList.add('cert-open');
  }

  var clearT;
  function closeViewer(){
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden','true');
    document.body.classList.remove('cert-open');
    clearTimeout(clearT);
    clearT=setTimeout(function(){
      if(overlay.classList.contains('open'))return;
      img.style.opacity='0';
      img.removeAttribute('src');
      cap.textContent='';
    },300);
  }

  document.addEventListener('pointerdown',function(e){
    down=true;
    moved=false;
    startX=e.clientX;
    startY=e.clientY;
  },true);

  document.addEventListener('pointermove',function(e){
    if(!down||moved)return;
    if(Math.abs(e.clientX-startX)>6||Math.abs(e.clientY-startY)>6)moved=true;
  },true);

  document.addEventListener('pointerup',function(){down=false},true);
  document.addEventListener('pointercancel',function(){down=false;moved=true},true);

  document.addEventListener('click',function(e){
    if(overlay.classList.contains('open'))return;
    var item=e.target.closest('.cert-item');
    if(!item)return;
    if(moved){moved=false;return}
    openViewer(item);
  });

  closeBtn.addEventListener('click',closeViewer);

  overlay.addEventListener('click',function(e){
    if(e.target===overlay||e.target.classList.contains('cert-viewer-figure'))closeViewer();
  });

  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&overlay.classList.contains('open'))closeViewer();
  });
})();

(function () {
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (reduce || !('IntersectionObserver' in window)) return;

  var st = document.createElement('style');
  st.textContent = [
    '.reveal{',
      'opacity:0;',
      'transform:translateY(42px) scale(.94);',
      'filter:blur(6px) brightness(.75);',
      'transition:opacity 1.1s cubic-bezier(.16,1,.3,1),transform 1.1s cubic-bezier(.16,1,.3,1),filter 1.1s ease;',
      'will-change:opacity,transform,filter',
    '}',
    '.reveal.visible{',
      'opacity:1;',
      'transform:none;',
      'filter:none;',
      'will-change:auto',
    '}'
  ].join('');
  document.head.appendChild(st);

  try {
    if (window.obs && typeof window.obs.disconnect === 'function') window.obs.disconnect();
  } catch (e) {}

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      e.target.classList.toggle('visible', e.isIntersecting);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
})();

(function () {
  if (!window.matchMedia('(hover: hover)').matches) return;
  var root = document.documentElement;
  var raf = 0, x = 0, y = 0;
  document.addEventListener('pointermove', function (e) {
    if (window.CERT_DRAGGING) return;
    x = e.clientX;
    y = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      root.style.setProperty('--mx', x + 'px');
      root.style.setProperty('--my', y + 'px');
    });
  }, { passive: true });
})();

(function () {
  var lock = null;
  var links = document.querySelectorAll('#nav a, #mnav a');
  var secs = Array.prototype.slice.call(document.querySelectorAll('section[id]'));

  function paint(id) {
    links.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + id);
    });
  }

  function current() {
    var y = window.scrollY || 0;
    var list = secs.filter(function (s) { return s.offsetParent !== null; });
    var cur = list.length ? list[0].id : '';
    list.forEach(function (s) {
      if (y >= s.getBoundingClientRect().top + y - 140) cur = s.id;
    });
    if (list.length && window.innerHeight + y >= document.documentElement.scrollHeight - 4) {
      cur = list[list.length - 1].id;
    }
    return cur;
  }

  links.forEach(function (a) {
    a.addEventListener('click', function () {
      var h = a.getAttribute('href');
      if (h && h.charAt(0) === '#') {
        lock = h.slice(1);
        paint(lock);
      }
    });
  });

  ['wheel', 'touchstart', 'keydown'].forEach(function (evt) {
    window.addEventListener(evt, function () {
      lock = null;
    }, { passive: true });
  });

  SCROLL_FNS.push(function () {
    paint(lock || current());
  });
})();

(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var style = document.createElement('style');
  style.textContent =
    'html body .reveal:not(.visible){transform:perspective(1200px) rotateX(16deg) translateY(60px)}';
  document.head.appendChild(style);

  if (!fine) return;

  var current = null;
  function reset() {
    if (current) current.style.removeProperty('transform');
    current = null;
  }
  document.addEventListener('pointermove', function (e) {
    var card = e.target.closest
      ? e.target.closest('.project-card, .testi-card, .cert-item')
      : null;
    if (card !== current) reset();
    if (!card || window.CERT_DRAGGING) return;
    current = card;
    var r = card.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - 0.5;
    var y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty('transform',
      'perspective(800px) rotateY(' + (x * 10) + 'deg) rotateX(' + (-y * 10) + 'deg)',
      'important');
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', reset);
})();

;(function () {
  var style = document.createElement('style');
  style.textContent =
    '#progress3d{position:fixed;top:0;left:0;width:100%;height:3px;background:#fff;transform-origin:0 50%;transform:scaleX(0);z-index:2000;pointer-events:none}';
  document.head.appendChild(style);

  var bar = document.createElement('div');
  bar.id = 'progress3d';
  document.body.appendChild(bar);

  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();

(function () {
  var root = document.documentElement;
  var timer;
  window.addEventListener('scroll', function () {
    if (!root.classList.contains('is-scrolling')) root.classList.add('is-scrolling');
    clearTimeout(timer);
    timer = setTimeout(function () {
      root.classList.remove('is-scrolling');
    }, 140);
  }, { passive: true });
})();

(function () {
  var el = document.getElementById('hxTime');
  if (!el) return;
  function tick() {
    el.textContent = new Date().toLocaleTimeString('en-US', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      minute: '2-digit'
    });
  }
  tick();
  setInterval(tick, 30000);
})();

;(function () {
  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var SIZE = 520, HALF = SIZE / 2, CELL = 48, TILE = SIZE + CELL;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  var fx = document.createElement('div');
  fx.id = 'glowFx';
  fx.setAttribute('aria-hidden', 'true');

  var canvas = document.createElement('canvas');
  canvas.width = SIZE * dpr;
  canvas.height = SIZE * dpr;
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:block';
  fx.appendChild(canvas);
  document.body.appendChild(fx);
  var ctx = canvas.getContext('2d');

  var tile = document.createElement('canvas');
  tile.width = TILE * dpr;
  tile.height = TILE * dpr;
  var tctx = tile.getContext('2d');
  tctx.fillStyle = 'rgba(255,255,255,.32)';
  for (var i = 0; i <= TILE; i += CELL) {
    tctx.fillRect(i * dpr, 0, dpr, TILE * dpr);
    tctx.fillRect(0, i * dpr, TILE * dpr, dpr);
  }

  var mask = document.createElement('canvas');
  mask.width = SIZE * dpr;
  mask.height = SIZE * dpr;
  var mctx = mask.getContext('2d');
  var grad = mctx.createRadialGradient(HALF * dpr, HALF * dpr, 0, HALF * dpr, HALF * dpr, HALF * dpr);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  mctx.fillStyle = grad;
  mctx.fillRect(0, 0, mask.width, mask.height);

  var tx = 0, ty = 0, cx = 0, cy = 0;
  var raf = 0, last = 0, shown = false, hideT = 0;

  function paint() {
    var ox = Math.round(cx - HALF);
    var oy = Math.round(cy - HALF);
    var gx = ((ox % CELL) + CELL) % CELL;
    var gy = ((oy % CELL) + CELL) % CELL;
    fx.style.transform = 'translate3d(' + ox + 'px,' + oy + 'px,0)';
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(tile, gx * dpr, gy * dpr, SIZE * dpr, SIZE * dpr, 0, 0, SIZE * dpr, SIZE * dpr);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
  }

  function frame(now) {
    raf = 0;
    var dt = Math.min(now - last, 50);
    last = now;
    var k = reduce ? 1 : 1 - Math.exp(-dt / 55);
    cx += (tx - cx) * k;
    cy += (ty - cy) * k;
    var settled = Math.abs(tx - cx) < 0.2 && Math.abs(ty - cy) < 0.2;
    if (settled) { cx = tx; cy = ty; }
    paint();
    if (!settled) raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function show() {
    if (shown) return;
    shown = true;
    fx.style.opacity = '1';
  }

  function hide() {
    shown = false;
    fx.style.opacity = '0';
  }

  function pulse() {
    if (reduce || !canvas.animate) return;
    canvas.animate(
      [
        { transform: 'scale(.82)', opacity: .55 },
        { transform: 'scale(1)', opacity: 1 }
      ],
      { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' }
    );
  }

  function setTarget(e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!shown) {
      cx = tx;
      cy = ty;
      show();
      paint();
    }
    kick();
  }

  window.addEventListener('pointermove', function (e) {
    if (window.CERT_DRAGGING) return;
    if (e.pointerType === 'touch' && !shown) return;
    setTarget(e);
  }, { passive: true });

  window.addEventListener('pointerdown', function (e) {
    if (window.CERT_DRAGGING) return;
    clearTimeout(hideT);
    setTarget(e);
    pulse();
  }, { passive: true });

  function release(e) {
    if (e.pointerType !== 'touch') return;
    clearTimeout(hideT);
    hideT = setTimeout(hide, 450);
  }

  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
})();

;(function () {
  var seen = false;
  try { seen = sessionStorage.getItem('welcome_seen') === '1'; } catch (e) {}
  if (seen) return;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var hr = 12;
  try {
    hr = parseInt(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', hour12: false }), 10) % 24;
  } catch (e) {}
  var greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';

  var STEPS = [
    { cmd: 'whoami', out: 'danmark.rosalejos' },
    { cmd: 'cat role.txt', out: 'Full-Stack Web Developer / AI Systems Builder' },
    { cmd: 'ls stack/', out: 'html  css  javascript  php  node  mysql  supabase' },
    { cmd: 'npm run build', progress: true }
  ];

  var css =
    '#welcome{position:fixed;inset:0;z-index:5000;color:#fff;font-family:"JetBrains Mono",monospace;overflow:hidden;-webkit-user-select:none;user-select:none}' +
    '#welcome .wl-panel{position:absolute;left:0;right:0;height:50.6%;background-color:#000;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:48px 48px;transition:transform 1.05s cubic-bezier(.76,0,.24,1);will-change:transform}' +
    '#welcome .wl-top{top:0;background-position:center bottom}' +
    '#welcome .wl-bot{bottom:0;background-position:center top}' +
    '#welcome .wl-ui{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(1rem,3vw,2.2rem);transition:opacity .35s ease}' +
    '#welcome .wl-ui.out{opacity:0}' +
    '#welcome .wl-bar{display:flex;align-items:center;justify-content:space-between;gap:1rem;font-size:.74rem;letter-spacing:.04em;color:#a4a7b8}' +
    '#welcome .wl-bar b{color:#fff;font-weight:700}' +
    '#welcome .wl-right{display:flex;align-items:center;gap:1rem}' +
    '#welcome .wl-clock{color:#fff;font-variant-numeric:tabular-nums}' +
    '#welcome .wl-skip{background:none;border:1px solid rgba(255,255,255,.35);color:#fff;font:inherit;padding:.35rem .8rem;cursor:pointer;transition:background .2s ease,color .2s ease}' +
    '#welcome .wl-skip:hover{background:#fff;color:#000}' +
    '#welcome .wl-mid{display:flex;align-items:center;justify-content:center}' +
    '#welcome .wl-term{position:relative;width:min(680px,100%);background:rgba(0,0,0,.88);border:1px solid rgba(255,255,255,.3);box-shadow:0 30px 80px -20px rgba(0,0,0,.95)}' +
    '#welcome .wl-term::before,#welcome .wl-term::after{content:"";position:absolute;width:12px;height:12px;border:1px solid #fff}' +
    '#welcome .wl-term::before{top:-1px;left:-1px;border-right:0;border-bottom:0}' +
    '#welcome .wl-term::after{bottom:-1px;right:-1px;border-left:0;border-top:0}' +
    '#welcome .wl-tbar{display:flex;align-items:center;gap:.5rem;padding:.65rem .9rem;border-bottom:1px solid rgba(255,255,255,.2);font-size:.7rem;color:#a4a7b8}' +
    '#welcome .wl-sq{width:9px;height:9px;border:1px solid rgba(255,255,255,.55)}' +
    '#welcome .wl-sq:first-child{background:#fff}' +
    '#welcome .wl-tname{margin-left:.5rem}' +
    '#welcome .wl-body{padding:1.2rem 1.2rem 1.4rem;font-size:.86rem;line-height:1.75;min-height:290px}' +
    '#welcome .wl-row{display:flex;flex-wrap:wrap;gap:.6rem;word-break:break-word}' +
    '#welcome .wl-dim{color:#70748a}' +
    '#welcome .wl-prompt{color:#22c55e;font-weight:700}' +
    '#welcome .wl-out{color:#d6d9e4;padding-left:1.15rem;opacity:0;transform:translateY(4px);transition:opacity .35s ease,transform .35s ease}' +
    '#welcome .wl-out.show{opacity:1;transform:none}' +
    '#welcome .wl-typing .wl-cmd::after{content:"";display:inline-block;width:.55em;height:1.05em;margin-left:2px;vertical-align:-.18em;background:#fff;animation:wlBlink 1s steps(1) infinite}' +
    '#welcome .wl-ok{color:#22c55e;font-weight:700}' +
    '#welcome .wl-bar-prog{color:#fff;letter-spacing:.02em}' +
    '#welcome .wl-enter-wrap{margin-top:1.3rem;display:flex;flex-direction:column;align-items:flex-start;gap:.7rem;opacity:0;transform:translateY(8px);transition:opacity .5s ease,transform .5s cubic-bezier(.16,1,.3,1);pointer-events:none}' +
    '#welcome .wl-ready .wl-enter-wrap{opacity:1;transform:none;pointer-events:auto}' +
    '#welcome .wl-enter{position:relative;background:#fff;color:#000;border:0;font-family:"JetBrains Mono",monospace;font-weight:700;font-size:.9rem;padding:.85rem 1.6rem;cursor:pointer;transition:transform .2s ease}' +
    '#welcome .wl-enter:hover{transform:translateY(-2px)}' +
    '#welcome .wl-hint{font-size:.7rem;color:#70748a}' +
    '#welcome .wl-foot{display:flex;align-items:center;justify-content:space-between;gap:1rem;font-size:.7rem;color:#70748a}' +
    '#welcome .wl-track{flex:1;height:2px;background:rgba(255,255,255,.16)}' +
    '#welcome .wl-fill{height:100%;background:#fff;transform:scaleX(0);transform-origin:left center;box-shadow:0 0 12px rgba(255,255,255,.7)}' +
    '#welcome .wl-flare{position:absolute;left:0;top:50%;width:100%;height:2px;background:#fff;z-index:3;opacity:0;transform:translateY(-50%) scaleX(0);box-shadow:0 0 28px 4px rgba(255,255,255,.75);transition:transform .38s cubic-bezier(.16,1,.3,1),opacity .2s ease}' +
    '#welcome .wl-flare.on{opacity:1;transform:translateY(-50%) scaleX(1)}' +
    '#welcome.open .wl-top{transform:translateY(-101%)}' +
    '#welcome.open .wl-bot{transform:translateY(101%)}' +
    '#welcome.open .wl-flare{opacity:0;transition:opacity .35s .12s ease}' +
    '@keyframes wlBlink{50%{opacity:0}}' +
    '@media(hover:none){#welcome .wl-hint{display:none}}' +
    '@media(max-width:600px){#welcome .wl-bar{font-size:.64rem}#welcome .wl-body{font-size:.74rem;min-height:260px;padding:1rem}#welcome .wl-foot{font-size:.62rem}}' +
    '@media(prefers-reduced-motion:reduce){#welcome .wl-panel,#welcome .wl-flare{transition:none}#welcome .wl-typing .wl-cmd::after{animation:none}}';

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var root = document.createElement('div');
  root.id = 'welcome';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Welcome');
  root.innerHTML =
    '<div class="wl-panel wl-top"></div>' +
    '<div class="wl-panel wl-bot"></div>' +
    '<div class="wl-ui" id="wlUi">' +
      '<div class="wl-bar">' +
        '<span><b>Dan.Dev</b> / portfolio</span>' +
        '<span class="wl-right"><span class="wl-clock" id="wlClock">--:--:--</span><button type="button" class="wl-skip" id="wlSkip">Skip</button></span>' +
      '</div>' +
      '<div class="wl-mid">' +
        '<div class="wl-term" id="wlTerm">' +
          '<div class="wl-tbar"><span class="wl-sq"></span><span class="wl-sq"></span><span class="wl-sq"></span><span class="wl-tname">danmark@portfolio: ~</span></div>' +
          '<div class="wl-body" id="wlBody">' +
            '<div class="wl-row wl-dim">// ' + greet + ', visitor. Booting portfolio...</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="wl-foot"><span id="wlStatus">status: booting</span><div class="wl-track"><div class="wl-fill" id="wlFill"></div></div><span id="wlNum">000%</span></div>' +
    '</div>' +
    '<div class="wl-flare" id="wlFlare"></div>';
  document.body.appendChild(root);
  document.documentElement.style.overflow = 'hidden';

  var ui = document.getElementById('wlUi');
  var body = document.getElementById('wlBody');
  var clock = document.getElementById('wlClock');
  var flare = document.getElementById('wlFlare');
  var skip = document.getElementById('wlSkip');
  var fill = document.getElementById('wlFill');
  var num = document.getElementById('wlNum');
  var status = document.getElementById('wlStatus');

  var leaving = false;
  var ready = false;
  var timers = [];
  var rafId = 0;

  function later(fn, ms) {
    var id = setTimeout(fn, reduce ? 0 : ms);
    timers.push(id);
    return id;
  }

  function setProgress(p) {
    var pct = Math.round(p * 100);
    fill.style.transform = 'scaleX(' + p + ')';
    num.textContent = ('00' + pct).slice(-3) + '%';
  }

  function tickClock() {
    try {
      clock.textContent = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', second: '2-digit' }) + ' PHT';
    } catch (e) {}
  }
  tickClock();
  var clockTimer = setInterval(tickClock, 1000);

  function addRow() {
    var row = document.createElement('div');
    row.className = 'wl-row';
    body.appendChild(row);
    return row;
  }

  function addOut(text) {
    var o = document.createElement('div');
    o.className = 'wl-out';
    o.textContent = text;
    body.appendChild(o);
    later(function () { o.classList.add('show'); }, 30);
    return o;
  }

  function typeInto(el, text, done) {
    if (reduce) { el.textContent = text; done(); return; }
    var i = 0;
    function next() {
      if (leaving) return;
      i++;
      el.textContent = text.slice(0, i);
      if (i < text.length) later(next, 38 + Math.random() * 40);
      else done();
    }
    next();
  }

  function finish() {
    if (leaving) return;
    status.textContent = 'status: ready';
    var row = addRow();
    row.innerHTML = '<span class="wl-ok">&#10003; Compiled successfully. Portfolio is ready.</span>';

    var wrap = document.createElement('div');
    wrap.className = 'wl-enter-wrap';
    wrap.innerHTML =
      '<button type="button" class="wl-enter" id="wlEnter">$ ./enter-portfolio</button>' +
      '<span class="wl-hint">or press Enter</span>';
    body.appendChild(wrap);

    later(function () {
      body.classList.add('wl-ready');
      ready = true;
      var enterBtn = document.getElementById('wlEnter');
      enterBtn.addEventListener('click', leave);
      try { enterBtn.focus({ preventScroll: true }); } catch (e) {}
    }, 250);
  }

  function runProgress(done) {
    var row = addRow();
    row.className = 'wl-row wl-bar-prog';
    var TOTAL = 22;
    var start = performance.now();
    var dur = reduce ? 1 : 1300;
    function frame(now) {
      if (leaving) return;
      var t = Math.min(1, (now - start) / dur);
      var filled = Math.round(t * TOTAL);
      var bar = new Array(filled + 1).join('\u2588') + new Array(TOTAL - filled + 1).join('\u2591');
      row.textContent = '[' + bar + '] ' + Math.round(t * 100) + '%';
      if (t < 1) rafId = requestAnimationFrame(frame);
      else done();
    }
    rafId = requestAnimationFrame(frame);
  }

  function runStep(i) {
    if (leaving) return;
    if (i >= STEPS.length) { setProgress(1); finish(); return; }
    setProgress(i / STEPS.length);
    status.textContent = 'status: running ' + STEPS[i].cmd;

    var step = STEPS[i];
    var row = addRow();
    row.classList.add('wl-typing');
    var prompt = document.createElement('span');
    prompt.className = 'wl-prompt';
    prompt.textContent = '$';
    var cmd = document.createElement('span');
    cmd.className = 'wl-cmd';
    row.appendChild(prompt);
    row.appendChild(cmd);

    typeInto(cmd, step.cmd, function () {
      row.classList.remove('wl-typing');
      if (step.progress) {
        later(function () {
          runProgress(function () {
            later(function () { runStep(i + 1); }, 250);
          });
        }, 200);
      } else {
        later(function () {
          addOut(step.out);
          later(function () { runStep(i + 1); }, 320);
        }, 160);
      }
    });
  }

  function remove() {
    timers.forEach(function (t) { clearTimeout(t); });
    cancelAnimationFrame(rafId);
    clearInterval(clockTimer);
    document.removeEventListener('keydown', onKey, true);
    if (root.parentNode) root.parentNode.removeChild(root);
    if (st.parentNode) st.parentNode.removeChild(st);
    document.documentElement.style.overflow = '';
  }

  function leave() {
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem('welcome_seen', '1'); } catch (e) {}
    try { if (window.SFX) window.SFX.click(); } catch (e) {}
    if (reduce) {
      root.style.transition = 'opacity .3s ease';
      root.style.opacity = '0';
      setTimeout(remove, 320);
      return;
    }
    ui.classList.add('out');
    setTimeout(function () { flare.classList.add('on'); }, 360);
    setTimeout(function () { root.classList.add('open'); }, 700);
    setTimeout(remove, 1900);
  }

  function onKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      leave();
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && ready) {
      e.preventDefault();
      leave();
    }
  }

  skip.addEventListener('click', leave);
  document.addEventListener('keydown', onKey, true);

  later(function () { runStep(0); }, 500);
})();

;(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var wrap = document.querySelector('#photoStage .photo-wrap');
  if (!wrap) return;
  var raf = 0, x = 0, y = 0;

  window.addEventListener('pointermove', function (e) {
    x = e.clientX;
    y = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var r = wrap.getBoundingClientRect();
      wrap.style.setProperty('--px', (x - r.left) + 'px');
      wrap.style.setProperty('--py', (y - r.top) + 'px');
      wrap.classList.add('spot-on');
    });
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', function () {
    wrap.classList.remove('spot-on');
  });
})();

;(function () {
  var section = document.getElementById('projects');
  var old = section && section.querySelector('.projects-marquee');
  if (!old) return;

  var TAGS = [
    ['PHP', 'MySQL', 'JavaScript'],
    ['Node.js', 'AI'],
    ['Node.js', 'Tailwind CSS'],
    ['Node.js', 'GitHub Actions', 'Supabase']
  ];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var projects = Array.prototype.map.call(
    old.querySelectorAll('.project-card:not([aria-hidden="true"])'),
    function (c, i) {
      var img = c.querySelector('img');
      var link = c.querySelector('.project-link-icon');
      return {
        title: c.querySelector('.project-card-title').textContent.trim(),
        desc: c.querySelector('.project-card-desc').textContent.trim(),
        src: img.getAttribute('src'),
        alt: img.alt,
        url: link && !link.classList.contains('project-link-locked') ? link.href : '',
        tags: TAGS[i] || []
      };
    }
  );

  function picture(p) {
    var img = el('img');
    img.src = p.src;
    img.alt = p.alt;
    img.draggable = false;
    return img;
  }

  function tagList(p) {
    var box = el('div', 'pc-tags');
    p.tags.forEach(function (t) { box.appendChild(el('span', '', t)); });
    return box;
  }

  function button(cls, text, label) {
    var b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    return b;
  }

  var dialog = el('dialog', 'pc-dialog');
  document.body.appendChild(dialog);
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) dialog.close();
  });

  function openDetails(p) {
    dialog.textContent = '';
    dialog.setAttribute('aria-label', p.title);
    var close = button('pc-close', '×', 'Close');
    close.onclick = function () { dialog.close(); };
    var body = el('div', 'pc-body');
    body.appendChild(el('h3', '', p.title));
    body.appendChild(el('p', '', p.desc));
    body.appendChild(tagList(p));
    if (p.url) {
      var a = el('a', 'pc-live', 'View live site');
      a.href = p.url;
      a.target = '_blank';
      a.rel = 'noopener';
      body.appendChild(a);
    } else {
      body.appendChild(el('span', 'pc-private', 'Private system, not publicly accessible.'));
    }
    dialog.appendChild(close);
    dialog.appendChild(picture(p));
    dialog.appendChild(body);
    dialog.showModal();
  }

  var root = el('div', 'pc');
  var head = el('div', 'pc-head');
  head.appendChild(el('h2', '', 'Selected Works'));
  var git = el('a', 'pc-git');
  git.href = 'https://github.com/DanmarkDev';
  git.target = '_blank';
  git.rel = 'noopener';
  git.innerHTML = '<svg viewBox="0 0 496 512" aria-hidden="true"><use href="#i-gh"/></svg>More on GitHub';
  head.appendChild(git);

  var rail = el('div', 'pc-rail');
  rail.tabIndex = 0;
  rail.setAttribute('aria-label', 'Projects, use left and right arrow keys');

  var cards = projects.map(function (p) {
    var card = el('article', 'pc-card');
    var body = el('div', 'pc-body');
    var more = button('pc-more', 'View details', 'View details of ' + p.title);
    more.onclick = function () { openDetails(p); };
    body.appendChild(el('h3', '', p.title));
    body.appendChild(el('p', 'pc-desc', p.desc));
    body.appendChild(tagList(p));
    body.appendChild(more);
    card.appendChild(picture(p));
    card.appendChild(body);
    rail.appendChild(card);
    return card;
  });

  var nav = el('div', 'pc-nav');
  var prev = button('pc-arrow', '‹', 'Previous project');
  var next = button('pc-arrow', '›', 'Next project');
  var dotBox = el('div', 'pc-dots');
  var dots = projects.map(function (p, i) {
    var d = button('', '', 'Show ' + p.title);
    d.onclick = function () { goTo(i); };
    dotBox.appendChild(d);
    return d;
  });
  nav.appendChild(prev);
  nav.appendChild(dotBox);
  nav.appendChild(next);

  root.appendChild(head);
  root.appendChild(rail);
  root.appendChild(nav);

  var oldHead = section.querySelector(':scope > .container');
  if (oldHead) oldHead.remove();
  old.replaceWith(root);

  var active = 0;

  function center(card) {
    return card.offsetLeft + card.offsetWidth / 2 - rail.clientWidth / 2;
  }

  function goTo(i, instant) {
    i = Math.max(0, Math.min(cards.length - 1, i));
    rail.scrollTo({ left: center(cards[i]), behavior: instant || reduce ? 'instant' : 'smooth' });
  }

  function update() {
    var step = cards[0].offsetWidth + parseFloat(getComputedStyle(rail).columnGap || 0);
    var best = Infinity;
    cards.forEach(function (c, i) {
      var offset = (center(c) - rail.scrollLeft) / step;
      c.style.setProperty('--ry', Math.max(-22, Math.min(22, -offset * 14)) + 'deg');
      if (Math.abs(offset) < best) { best = Math.abs(offset); active = i; }
    });
    dots.forEach(function (d, i) { d.setAttribute('aria-current', i === active); });
    prev.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  prev.onclick = function () { goTo(active - 1); };
  next.onclick = function () { goTo(active + 1); };
  rail.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
  rail.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
  });

  var down = false, moved = false, startX = 0, startLeft = 0;
  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    moved = false;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (Math.abs(dx) > 8) { moved = true; rail.classList.add('drag'); }
    if (moved) rail.scrollLeft = startLeft - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    down = false;
    if (!moved) return;
    update();
    rail.classList.remove('drag');
    goTo(active);
  });
  rail.addEventListener('click', function (e) {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);

  function start() {
    goTo(window.innerWidth > 960 ? 1 : 0, true);
    update();
  }
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    goTo(active, true);
    update();
  });
  window.addEventListener('load', function () {
    start();
    window.dispatchEvent(new Event('resize'));
  });
  start();
})();

;(function () {
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.pc-more')) return;
    var dialog = document.querySelector('.pc-dialog[open]');
    if (!dialog || !document.querySelector('.pm-overlay')) return;

    var img = dialog.querySelector('img');
    var live = dialog.querySelector('.pc-live');
    var card = document.createElement('div');
    card.className = 'project-card';
    card.hidden = true;
    card.innerHTML =
      '<div class="project-img-wrap"><img alt=""></div>' +
      '<h3 class="project-card-title"></h3>' +
      '<p class="project-card-desc"></p>' +
      '<a class="project-link-icon"></a>';

    var shot = card.querySelector('img');
    var link = card.querySelector('a');
    shot.setAttribute('src', img.getAttribute('src'));
    shot.alt = img.alt;
    card.querySelector('h3').textContent = dialog.querySelector('h3').textContent;
    card.querySelector('p').textContent = dialog.querySelector('p').textContent;
    link.setAttribute('href', live ? live.href : '#');
    if (!live) link.classList.add('project-link-locked');

    dialog.close();
    document.body.appendChild(card);
    card.click();
    card.remove();
  });
})();

;(function () {
  var section = document.getElementById('testimonials');
  var old = section && section.querySelector('.testimonial-deck-wrap');
  if (!old) return;

  var ROLES = {
    'Josh Aguilera': 'Capstone Panelist',
    'Julia Sardalla': 'Friend · Julia AI user',
    'Clark Zablan': 'Classmate',
    'Shanell Jamandre': 'Classmate'
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var root = el('div', 'ts');
  var rail = el('div', 'ts-rail');
  var dotBox = el('div', 'ts-dots');
  rail.tabIndex = 0;
  rail.setAttribute('aria-label', 'Testimonials, use left and right arrow keys');

  var cards = Array.prototype.map.call(old.querySelectorAll('.testi-card'), function (c) {
    var name = c.querySelector('.testi-name').textContent.trim();
    var score = parseInt(c.querySelector('.testi-rating').textContent, 10) || 10;
    var card = el('article', 'ts-card');
    var head = el('div', 'ts-head');
    var who = el('div');
    var stars = el('div', 'ts-stars', '★★★★★'.slice(0, Math.round(score / 2)));
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', 'Rated ' + score + ' out of 10');
    who.appendChild(el('h3', 'ts-name', name));
    who.appendChild(el('p', 'ts-role', ROLES[name] || ''));
    head.appendChild(el('span', 'ts-avatar', name.charAt(0)));
    head.appendChild(who);
    card.appendChild(head);
    card.appendChild(stars);
    card.appendChild(el('p', 'ts-text', '“' + c.querySelector('.testi-text').textContent.trim() + '”'));
    rail.appendChild(card);
    return card;
  });

  root.appendChild(rail);
  root.appendChild(dotBox);
  old.replaceWith(root);

  var eyebrow = section.querySelector('.sec-eyebrow');
  if (eyebrow) eyebrow.textContent = 'What people say';

  function step() {
    return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : rail.clientWidth;
  }

  function max() {
    return rail.scrollWidth - rail.clientWidth;
  }

  function current() {
    if (rail.scrollLeft >= max() - 2) return dotBox.children.length - 1;
    return Math.round(rail.scrollLeft / step());
  }

  function goTo(i) {
    i = Math.max(0, Math.min(dotBox.children.length - 1, i));
    var left = i === dotBox.children.length - 1 ? max() : i * step();
    rail.scrollTo({ left: left, behavior: 'smooth' });
  }

  function paint() {
    var now = current();
    Array.prototype.forEach.call(dotBox.children, function (d, i) {
      d.setAttribute('aria-current', i === now);
    });
  }

  function build() {
    var count = max() > 4 ? Math.round(max() / step()) + 1 : 1;
    dotBox.textContent = '';
    dotBox.hidden = count < 2;
    for (var i = 0; i < count; i++) {
      var d = el('button');
      d.type = 'button';
      d.setAttribute('aria-label', 'Testimonials page ' + (i + 1));
      d.onclick = goTo.bind(null, i);
      dotBox.appendChild(d);
    }
    paint();
  }

  rail.addEventListener('scroll', paint, { passive: true });
  rail.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current() - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current() + 1); }
  });

  var down = false, startX = 0, startLeft = 0;
  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
    rail.classList.add('drag');
  });
  window.addEventListener('pointermove', function (e) {
    if (down) rail.scrollLeft = startLeft - (e.clientX - startX);
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    down = false;
    var i = current();
    rail.classList.remove('drag');
    goTo(i);
  });

  window.addEventListener('resize', build);
  window.addEventListener('load', build);
  build();
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  var arrows = document.querySelectorAll('.pc-arrow');
  if (!rail || arrows.length < 2) return;

  var stage = document.createElement('div');
  stage.className = 'pc-stage';
  rail.parentNode.insertBefore(stage, rail);
  stage.appendChild(rail);
  arrows[0].classList.add('pc-prev');
  arrows[1].classList.add('pc-next');
  stage.appendChild(arrows[0]);
  stage.appendChild(arrows[1]);

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && rail.contains(e.target)) e.stopPropagation();
  }, true);
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  if (!rail) return;

  var nav = document.querySelector('.pc-nav');
  if (nav) nav.remove();
  document.querySelectorAll('.pc-arrow').forEach(function (a) { a.remove(); });

  function reset() { rail.scrollLeft = 0; }
  reset();
  window.addEventListener('load', function () { setTimeout(reset, 0); });
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  if (!rail) return;

  var down = false, moved = false, startX = 0, startLeft = 0;

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !rail.contains(e.target)) return;
    down = true;
    moved = false;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
  }, true);

  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      rail.classList.add('drag');
    }
    if (moved) rail.scrollLeft = startLeft - dx;
  });

  function end() {
    if (!down) return;
    down = false;
    rail.classList.remove('drag');
  }
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  rail.addEventListener('click', function (e) {
    if (moved) {
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }
  }, true);
})();

(function () {
  var nativeRAF = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) {
    return nativeRAF(function (t) {
      if (window.CERT_DRAGGING && !cb.__keep) {
        window.requestAnimationFrame(cb);
        return;
      }
      cb(t);
    });
  };
})();

var COARSE = false;
var LITE = false;
try {
  COARSE = window.matchMedia('(pointer: coarse)').matches;
  var _reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var _mem = navigator.deviceMemory || 8;
  var _cores = navigator.hardwareConcurrency || 8;
  LITE = false;
} catch (e) {}
if (LITE) document.documentElement.classList.add('lite-mode');

var SCROLL_FNS = [];
var SCROLLING = false;
window.CERT_DRAGGING = false;

var SFX = (function () {
  var audioCtx = null;
  var master = null;
  var audioUnlocked = false;
  var keepAlive = null;
  var lastTick = 0;
  var lastScroll = 0;
  var MUTE_KEY = 'portfolio_sound_muted';
  var muted = false;
  var isTouch = false;

  try { muted = localStorage.getItem(MUTE_KEY) === 'true'; } catch (e) { muted = false; }
  try { isTouch = window.matchMedia('(pointer: coarse)').matches; } catch (e) { isTouch = false; }

  function isMuted() { return muted; }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false'); } catch (e) {}
  }

  function makeSilentWav() {
    var rate = 8000, n = 800;
    var buf = new ArrayBuffer(44 + n);
    var v = new DataView(buf);
    function s(o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVE'); s(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    s(36, 'data'); v.setUint32(40, n, true);
    for (var i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }

  function iosPlayback() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try {
      if (!keepAlive) {
        keepAlive = document.createElement('audio');
        keepAlive.setAttribute('playsinline', '');
        keepAlive.setAttribute('webkit-playsinline', '');
        keepAlive.loop = true;
        keepAlive.src = makeSilentWav();
      }
      if (keepAlive.paused) {
        var p = keepAlive.play();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }

  function init() {
    try {
      if (muted) return;
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        master = audioCtx.createGain();
        master.gain.value = 1;
        master.connect(audioCtx.destination);
        audioCtx.onstatechange = function () {
          if (audioCtx.state === 'running') audioUnlocked = true;
        };
      }
      if (audioCtx.state !== 'running') audioCtx.resume();
      if (!audioUnlocked) {
        var buffer = audioCtx.createBuffer(1, 1, 22050);
        var source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.start(0);
        iosPlayback();
      }
    } catch (e) {}
  }

  function pop(type, f1, f2, dur, vol, offset) {
    try {
      init();
      if (!audioCtx || !master || muted) return;
      var t = audioCtx.currentTime + (offset || 0);
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (err) {}
  }

  return {
    unlock: init,
    isMuted: isMuted,
    setMuted: setMuted,
    isRunning: function () { return !!audioCtx && audioCtx.state === 'running'; },
    hover: function () {
      if (muted) return;
      pop('sine', 2600, 550, 0.012, 0.35, 0);
    },
    click: function () {
      if (muted) return;
      pop('triangle', 1600, 220, 0.035, 0.5, 0);
    },
    tick: function () {
      if (muted) return;
      var now = Date.now();
      if (now - lastTick < 35) return;
      lastTick = now;
      pop('sine', 2800, 800, 0.009, 0.25, 0);
    },
    scroll: function () {
      if (muted) return;
      var now = Date.now();
      if (now - lastScroll < (isTouch ? 160 : 70)) return;
      lastScroll = now;
      pop('sine', 1500, 700, 0.014, 0.14, 0);
    },
    shuffle: function () {
      if (muted) return;
      [0, 0.035, 0.075].forEach(function (offset, idx) {
        pop('triangle', 1800 - idx * 250, 600 - idx * 100, 0.025, 0.35 - idx * 0.08, offset);
      });
    }
  };
})();

(function () {
  var evts = ['pointerdown', 'pointerup', 'pointermove', 'mousemove', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown', 'scroll'];
  function unlock() {
    SFX.unlock();
    if (SFX.isRunning()) {
      evts.forEach(function (evt) {
        window.removeEventListener(evt, unlock, true);
      });
    }
  }
  evts.forEach(function (evt) {
    window.addEventListener(evt, unlock, { passive: true, capture: true });
  });
})();

var SFX_SELECTOR = 'a, button, .hamburger, .tech-icon-box, .stack-badge, .project-card, .cert-item, .testi-card, .edu-node';
var sfxHovered = null;

document.addEventListener('mouseover', function (e) {
  if (window.CERT_DRAGGING) return;
  var c = e.target && e.target.closest ? e.target.closest(SFX_SELECTOR) : null;
  if (c && c !== sfxHovered) {
    sfxHovered = c;
    SFX.hover();
  }
});
document.addEventListener('mouseout', function (e) {
  if (!sfxHovered) return;
  var related = e.relatedTarget;
  if (!related || !sfxHovered.contains(related)) sfxHovered = null;
});

document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest(SFX_SELECTOR) : null;
  if (t) SFX.click();
});

document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest('.edu-item, .edu-school, .edu-year') : null;
  if (t) SFX.tick();
});

(function () {
  var ON_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
    '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  var OFF_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
    '<line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'soundToggle';
  btn.className = 'sound-toggle';

  function paint() {
    var m = SFX.isMuted();
    btn.innerHTML = m ? OFF_ICON : ON_ICON;
    btn.classList.toggle('is-muted', m);
    btn.setAttribute('aria-pressed', m ? 'true' : 'false');
    btn.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off');
    btn.title = m ? 'Sound off' : 'Sound on';
  }

  btn.addEventListener('click', function () {
    SFX.setMuted(!SFX.isMuted());
    paint();
  });

  paint();
  document.body.appendChild(btn);
})();

(function () {
  var st = document.createElement('style');
  st.textContent =
    '.btn-primary.is-pressed,.contact-form button.is-pressed{' +
      'background:#ffffff !important;color:#050507 !important;' +
      'box-shadow:0 10px 24px rgba(255,255,255,.22) !important;' +
      'transform:scale(.97) !important;border-color:#ffffff !important}' +
    '.back-home.is-pressed{color:#ffffff !important;font-weight:700 !important}';
  document.head.appendChild(st);

  var PRESS_SEL = '.btn-primary, .contact-form button, .back-home';
  var timers = new WeakMap();

  function flash(el) {
    el.classList.add('is-pressed');
    clearTimeout(timers.get(el));
    timers.set(el, setTimeout(function () { el.classList.remove('is-pressed'); }, 1200));
  }

  document.addEventListener('pointerdown', function (e) {
    var el = e.target && e.target.closest ? e.target.closest(PRESS_SEL) : null;
    if (el) flash(el);
  }, true);

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a.btn-primary, a.back-home') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || a.hasAttribute('download')) return;
    e.preventDefault();
    flash(a);
    setTimeout(function () {
      if (href.charAt(0) === '#') {
        var target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        try { history.pushState(null, '', href); } catch (err) {}
      } else {
        window.location.href = href;
      }
    }, 220);
  }, true);
})();

document.querySelectorAll('.fb-icon img').forEach(function (img) {
  img.addEventListener('error', function () {
    var wrap = img.closest('.fb-icon');
    var alt = img.getAttribute('alt') || '?';
    var initials = (alt.replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || '?').toUpperCase();

    var dark = true;
    if (wrap) {
      var bg = getComputedStyle(wrap).backgroundColor;
      var rgb = bg && bg.match(/\d+/g);
      if (rgb && rgb.length >= 3) {
        var lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
        dark = lum > 150;
      }
    }

    var span = document.createElement('span');
    span.textContent = initials;
    span.style.cssText =
      'font-family:var(--font-heading, sans-serif);font-weight:700;' +
      'font-size:.55em;line-height:1;color:' + (dark ? '#12162b' : '#ffffff') + ';';
    img.replaceWith(span);
  }, { once: true });
});

var hbg=document.getElementById('hbg');
var mnav=document.getElementById('mnav');
if(hbg&&mnav){
  hbg.addEventListener('click',function(){
    var isOpen=mnav.classList.toggle('open');
    hbg.classList.toggle('open',isOpen);
    document.body.classList.toggle('menu-open',isOpen);
    hbg.setAttribute('aria-expanded',isOpen?'true':'false');
  });
}
function closeMenu(){
  if(hbg) hbg.classList.remove('open');
  if(mnav) mnav.classList.remove('open');
  document.body.classList.remove('menu-open');
  if(hbg) hbg.setAttribute('aria-expanded','false');
}

var MOBILE_BREAKPOINT = window.matchMedia('(max-width: 960px)');
function handleBreakpointChange(e){
  if(!e.matches) closeMenu();
}
if (MOBILE_BREAKPOINT.addEventListener) {
  MOBILE_BREAKPOINT.addEventListener('change', handleBreakpointChange);
} else if (MOBILE_BREAKPOINT.addListener) {
  MOBILE_BREAKPOINT.addListener(handleBreakpointChange);
}

var sections=document.querySelectorAll('section[id]');
var navLinks=document.querySelectorAll('#nav a:not(.nav-cta)');
var mobileNavLinks=document.querySelectorAll('#mnav a');
var headerEl=document.getElementById('header');
var orbitEl=document.getElementById('photoOrbit');
var sectionCache=[];

function measureSections(){
  var base=window.pageYOffset||document.documentElement.scrollTop||0;
  sectionCache=[];
  Array.prototype.forEach.call(sections,function(s){
    if(s.offsetParent===null&&getComputedStyle(s).position!=='fixed') return;
    var top=s.getBoundingClientRect().top+base;
    sectionCache.push({ id:s.id, top:top });
  });
  sectionCache.sort(function(a,b){ return a.top-b.top; });
}
measureSections();

(function(){
  var lastY=window.scrollY||0;
  var acc=0;
  var queued=false;
  var lastCur=null;

  var scrollEndT;
  function frame(){
    queued=false;
    var y=window.scrollY||0;

    if(COARSE){
      if(!SCROLLING){ SCROLLING=true; if(orbitEl) orbitEl.classList.add('is-scrolling'); }
      clearTimeout(scrollEndT);
      scrollEndT=setTimeout(function(){
        SCROLLING=false;
        if(orbitEl) orbitEl.classList.remove('is-scrolling');
      },160);
    }

    acc+=Math.abs(y-lastY);
    lastY=y;
    if(acc>=(COARSE?120:70)){ acc=0; SFX.scroll(); }

    if(headerEl) headerEl.classList.toggle('scrolled',y>30);

    var cur=sectionCache.length?sectionCache[0].id:'';
    for(var i=0;i<sectionCache.length;i++){
      if(y>=sectionCache[i].top-140) cur=sectionCache[i].id;
    }
    var docH=document.documentElement.scrollHeight;
    if(sectionCache.length&&window.innerHeight+y>=docH-4){
      cur=sectionCache[sectionCache.length-1].id;
    }
    if(cur!==lastCur){
      lastCur=cur;
      navLinks.forEach(function(a){ a.classList.toggle('active',a.getAttribute('href')==='#'+cur); });
      mobileNavLinks.forEach(function(a){ a.classList.toggle('active',a.getAttribute('href')==='#'+cur); });
    }

    for(var j=0;j<SCROLL_FNS.length;j++) SCROLL_FNS[j]();
  }

  window.addEventListener('scroll',function(){
    if(!queued){ queued=true; requestAnimationFrame(frame); }
  },{passive:true});

  window.addEventListener('load',function(){ measureSections(); frame(); });
  var rT;
  window.addEventListener('resize',function(){
    clearTimeout(rT);
    rT=setTimeout(function(){ measureSections(); frame(); },150);
  });
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){ measureSections(); frame(); });
  frame();
})();

var stackTabs = document.getElementById('stackTabs');
if(stackTabs){
  var tabBtns = stackTabs.querySelectorAll('.stack-tab-btn');
  var panels = document.querySelectorAll('.stack-panel');
  stackTabs.addEventListener('click', function(e){
    var btn = e.target.closest('.stack-tab-btn');
    if(!btn) return;
    var target = btn.getAttribute('data-tab');
    tabBtns.forEach(function(b){ b.classList.toggle('active', b===btn); });
    panels.forEach(function(p){ p.classList.toggle('active', p.getAttribute('data-panel')===target); });
  });
}

var obs=new IntersectionObserver(function(entries){
  entries.forEach(function(e,i){
    if(e.isIntersecting){
      setTimeout(function(){ e.target.classList.add('visible'); },i*60);
      obs.unobserve(e.target);
    }
  });
},{threshold:.05,rootMargin:'0px 0px 120px 0px'});
document.querySelectorAll('.reveal').forEach(function(el){ obs.observe(el); });

var MARQUEE_STEPS = [];
var MARQUEE_LAST = null;
var MARQUEE_STARTED = false;

function marqueeLoop(t){
  requestAnimationFrame(marqueeLoop);
  if(MARQUEE_LAST === null) MARQUEE_LAST = t;
  var dt = (t - MARQUEE_LAST) / 1000;
  MARQUEE_LAST = t;
  if(dt > 0.05) dt = 0.05;
  if(document.hidden) return;
  for(var i = 0; i < MARQUEE_STEPS.length; i++) MARQUEE_STEPS[i](dt);
}
marqueeLoop.__keep = true;

function initSwipeMarquee(trackId, loopSeconds, direction){
  direction = direction || 1;
  var track = document.getElementById(trackId);
  var wrap = track ? track.closest('.projects-marquee, .cert-marquee-row') : null;
  if(!track || !wrap) return;

  Array.prototype.slice.call(track.children).forEach(function(k){
    if(k.getAttribute('aria-hidden') === 'true') track.removeChild(k);
  });
  var items = Array.prototype.slice.call(track.children);
  if(!items.length) return;

  var period = 0;
  var pos = 0;
  var speed = 0;
  var lastW = 0;
  var inView = true;

  var dragging = false;
  var moved = false;
  var startX = 0;
  var startPos = 0;
  var curDx = 0;
  var lastSoundDx = 0;
  var activePointerId = null;
  var vel = 0;
  var momentum = false;
  var lastX = 0;
  var lastT = 0;
  var lastRendered = null;
  var wheelUntil = 0;
  var MAX_V = 3500;
  var FRICTION = 3.2;

  function prepImgs(root){
    Array.prototype.forEach.call(root.querySelectorAll('img'), function(im){
      im.decoding = 'async';
      im.loading = 'eager';
      im.draggable = false;
      im.style.webkitUserDrag = 'none';
      im.style.webkitTouchCallout = 'none';
    });
  }
  prepImgs(track);

  function makeClone(it){
    var cl = it.cloneNode(true);
    cl.classList.add('is-clone');
    cl.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(cl.querySelectorAll('img'), function(im){ im.alt = ''; });
    prepImgs(cl);
    return cl;
  }

  function wrapPos(p){
    if(period <= 0) return 0;
    p = p % period;
    if(p < 0) p += period;
    return p;
  }

  function build(){
    Array.prototype.slice.call(track.querySelectorAll('.is-clone')).forEach(function(n){
      track.removeChild(n);
    });
    var probe = makeClone(items[0]);
    track.appendChild(probe);
    var p = probe.offsetLeft - items[0].offsetLeft;
    track.removeChild(probe);
    if(p <= 0) return false;
    period = p;

    var vw = wrap.clientWidth || window.innerWidth;
    var sets = Math.max(2, Math.ceil(1 + vw / period) + 1);
    for(var c = 1; c < sets; c++){
      items.forEach(function(it){ track.appendChild(makeClone(it)); });
    }
    speed = (period / loopSeconds) * direction;
    return true;
  }

  function render(){
    if(lastRendered !== null && Math.abs(pos - lastRendered) < 0.02) return;
    lastRendered = pos;
    track.style.transform = 'translate3d(' + (-pos).toFixed(2) + 'px,0,0)';
  }

  function rebuild(first){
    var frac = (!first && period) ? wrapPos(pos) / period : 0;
    if(!build()) return;
    lastW = wrap.clientWidth;
    pos = frac * period;
    lastRendered = null;
    render();
  }

  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      inView = entries[0].isIntersecting;
    },{ rootMargin:'120px' }).observe(wrap);
  }

  track.style.animation = 'none';
  track.style.userSelect = 'none';
  track.style.webkitUserSelect = 'none';
  track.style.webkitTouchCallout = 'none';
  track.style.willChange = 'transform';
  track.style.backfaceVisibility = 'hidden';
  track.style.touchAction = 'pan-y';
  wrap.style.touchAction = 'pan-y';
  wrap.style.overscrollBehaviorX = 'contain';

  var rT;
  function onResize(){
    clearTimeout(rT);
    rT = setTimeout(function(){
      if(wrap.clientWidth !== lastW) rebuild(false);
    }, 150);
  }

  function step(dt){
    if(!period) return;
    if(!dragging && !inView) return;

    if(dragging){
      if(moved) pos = wrapPos(startPos - curDx);
    } else if(momentum){
      pos = wrapPos(pos + vel * dt);
      vel *= Math.pow(1 / (1 + FRICTION), dt);
      if(Math.abs(vel) < 40){
        momentum = false;
        vel = 0;
      }
    } else if(performance.now() >= wheelUntil){
      pos = wrapPos(pos + speed * dt);
    }
    render();
  }

  function setDragging(on){
    track.classList.toggle('dragging', on);
    document.body.classList.toggle('cert-dragging', on);
    window.CERT_DRAGGING = on;
  }

  function pointerDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    moved = false;
    momentum = false;
    vel = 0;
    curDx = 0;
    startX = e.clientX;
    startPos = pos;
    lastX = e.clientX;
    lastT = performance.now();
    lastSoundDx = 0;
    activePointerId = e.pointerId;
  }

  function pointerMove(e){
    if(!dragging) return;
    var dx = e.clientX - startX;
    if(!moved && Math.abs(dx) > 12){
      moved = true;
      setDragging(true);
      SFX.tick();
      startX = e.clientX;
      startPos = pos;
      lastX = e.clientX;
      lastT = performance.now();
      lastSoundDx = 0;
      dx = 0;
      if(track.setPointerCapture){
        try{ track.setPointerCapture(activePointerId); }catch(err){}
      }
    }
    if(!moved) return;

    curDx = dx;

    var now = performance.now();
    var dtm = now - lastT;
    if(dtm > 0){
      var inst = -(e.clientX - lastX) / dtm * 1000;
      vel = vel * 0.6 + inst * 0.4;
      lastX = e.clientX;
      lastT = now;
    }

    if(Math.abs(dx - lastSoundDx) > 90){
      SFX.tick();
      lastSoundDx = dx;
    }
  }

  function pointerUp(e){
    if(!dragging) return;
    if(e && e.pointerId !== undefined && activePointerId !== null && e.pointerId !== activePointerId) return;
    dragging = false;
    if(moved){
      setDragging(false);
      if(track.releasePointerCapture){
        try{ track.releasePointerCapture(activePointerId); }catch(err){}
      }
      if(performance.now() - lastT > 80) vel = 0;
      vel = Math.max(-MAX_V, Math.min(MAX_V, vel));
      if(Math.abs(vel) > 40) momentum = true;
    }
  }

  wrap.addEventListener('wheel', function(e){
    if(Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    momentum = false;
    vel = 0;
    pos = wrapPos(pos + e.deltaX);
    wheelUntil = performance.now() + 900;
  }, { passive:false });

  track.addEventListener('pointerdown', pointerDown);
  track.addEventListener('pointermove', pointerMove, { passive:true });
  track.addEventListener('lostpointercapture', function(e){
    if(e.target !== track) return;
    pointerUp(e);
  });
  window.addEventListener('pointerup', pointerUp);
  window.addEventListener('pointercancel', pointerUp);
  window.addEventListener('blur', pointerUp);

  track.addEventListener('click', function(e){
    if(moved){ e.preventDefault(); e.stopPropagation(); }
  }, true);

  window.addEventListener('resize', onResize);
  window.addEventListener('load', function(){ rebuild(false); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ rebuild(false); });
  rebuild(true);

  MARQUEE_STEPS.push(step);
  if(!MARQUEE_STARTED){
    MARQUEE_STARTED = true;
    requestAnimationFrame(marqueeLoop);
  }
}

initSwipeMarquee('certTrack', 75, 1);
initSwipeMarquee('certTrack2', 75, -1);

var PAGE_LOADED = Date.now();

function sendMsg(){
  var val=function(id){ var el=document.getElementById(id); return el?el.value.trim():''; };
  var name=val('cf-name'), email=val('cf-email'), subject=val('cf-subject'), msg=val('cf-msg');
  var status=document.getElementById('cf-status');
  var btn=document.getElementById('cf-btn');
  if(!status||!btn) return;

  if(!name||!email||!msg){ status.style.color='#ff6b6b'; status.textContent='Please fill in all required fields.'; return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ status.style.color='#ff6b6b'; status.textContent='Please enter a valid email address.'; return; }

  btn.disabled=true; btn.textContent='Sending...';
  status.style.color='#a4a7b8'; status.textContent='Sending your message\u2026';

  var formData = new URLSearchParams();
  formData.append('name', name);
  formData.append('email', email);
  formData.append('subject', subject || 'New message from Portfolio');
  formData.append('message', msg);
  formData.append('website', val('cf-website'));
  formData.append('elapsed', Date.now() - PAGE_LOADED);

  fetch('https://script.google.com/macros/s/AKfycbzFKLKp7Z-6tA3BH80f1bpkj9ORJrDVIL4dOi7WMWazKDgszjCdHUoMo1_8FNY0eec/exec', { method:'POST', body: formData })
    .then(function(res){ return res.text(); })
    .then(function(txt){
      var data=null;
      try{ data=JSON.parse(txt); }catch(e){}
      if(data && data.ok){
        status.style.color='#22c55e'; status.textContent='Message Sent!';
        ['cf-name','cf-email','cf-subject','cf-msg'].forEach(function(id){
          var el=document.getElementById(id); if(el) el.value='';
        });
      } else if(data && data.error==='rate'){
        status.style.color='#ff6b6b'; status.textContent='Too many messages. Please try again later.';
      } else {
        status.style.color='#ff6b6b'; status.textContent='Failed to send. Please try again.';
      }
    })
    .catch(function(){
      status.style.color='#ff6b6b'; status.textContent='Failed to send. Please try again.';
    })
    .then(function(){
      btn.textContent='SEND MESSAGE'; btn.disabled=false;
    });
}

function isEditable(t){
  return !!(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"], .fb-dialog'));
}
document.addEventListener('copy',function(e){ if(!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('cut',function(e){ if(!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('contextmenu',function(e){ if(!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('keydown',function(e){
  if(e.key==='F12'||(e.ctrlKey&&e.shiftKey&&['i','j'].includes(e.key.toLowerCase()))) e.preventDefault();
  if(isEditable(e.target)) return;
  if((e.ctrlKey||e.metaKey)&&['c','x','u','s','a'].includes(e.key.toLowerCase())) e.preventDefault();
});

(function () {
  var deck = document.getElementById('testiDeck');
  if (!deck) return;

  var cards = Array.prototype.slice.call(deck.querySelectorAll('.testi-card'));
  if (!cards.length) return;

  var dotsWrap = document.getElementById('testiDots');
  if (dotsWrap) dotsWrap.style.display = 'none';

  var SHORT_TEXT = {
    'Josh Aguilera':    'Danmark did a great job on the HealthSync Clinic Management System. It\u2019s simple, organized, and easy to use, with features that are practical for daily clinic tasks.',
    'Julia Sardalla':   'The AI Danmark created for me is easy to use and has a creative design. It helped me with my tasks and improved the quality of my work.',
    'Clark Zablan':     'Danmark is a highly skilled developer and a reliable, great friend who genuinely helped me solve my programming problems when I needed it most.',
    'Shanell Jamandre': 'Danmark gave me a hugeee help in creating the minigame I desired for my activity simulation for practice teaching. It went to success as he resolved the issues in my minigame program.'
  };

  var MAX_CHARS = 170;
  function shorten(t) {
    t = t.replace(/\s+/g, ' ').trim();
    var parts = t.replace(/([.!?])\s+/g, '$1|').split('|');
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var next = (out ? out + ' ' : '') + parts[i];
      if (i > 0 && next.length > MAX_CHARS) break;
      out = next;
    }
    return out;
  }

  cards.forEach(function (c) {
    if (c.querySelector('.testi-head')) return;
    var top = c.querySelector('.testi-card-top');
    var footer = c.querySelector('.testi-footer');
    var text = c.querySelector('.testi-text');
    var quote = top && top.querySelector('.testi-quote-icon');
    var rating = top && top.querySelector('.testi-rating');
    var avatar = footer && footer.querySelector('.testi-avatar');
    var name = footer && footer.querySelector('.testi-name');

    var personName = name ? name.textContent.trim() : '';

    var head = document.createElement('div');
    head.className = 'testi-head';
    if (avatar) head.appendChild(avatar);
    if (name) head.appendChild(name);
    if (rating) head.appendChild(rating);

    if (text) {
      text.textContent = SHORT_TEXT[personName] || shorten(text.textContent);
    }

    c.innerHTML = '';
    c.appendChild(head);
    if (quote) c.appendChild(quote);
    if (text) c.appendChild(text);
  });

  var n = cards.length;
  var active = 0;

  function isMobile() {
    return window.matchMedia('(max-width:700px)').matches;
  }

  function sizeDeck() {
    var max = 0;
    cards.forEach(function (c) { c.style.height = 'auto'; });
    cards.forEach(function (c) { max = Math.max(max, c.offsetHeight); });
    cards.forEach(function (c) { c.style.height = max + 'px'; });
    var extra = isMobile() ? 2 * 46 + 24 : 3 * 26 + 30;
    deck.style.height = (max + extra) + 'px';
  }

  function render() {
    var half = Math.floor(n / 2);
    var maxShown = Math.max(3, half);
    cards.forEach(function (c, i) {
      var o = ((i - active + n + half) % n) - half;
      var r = (i - active + n) % n;
      c.style.setProperty('--o', o);
      c.style.setProperty('--a', Math.abs(o));
      c.style.setProperty('--r', r);
      c.classList.toggle('testi-active', i === active);
      c.classList.toggle('testi-far', r > 2);
      c.classList.toggle('testi-out', Math.abs(o) > maxShown);
    });
  }

  function goTo(i) {
    var next = (i + n) % n;
    if (next !== active) SFX.shuffle();
    active = next;
    render();
  }

  cards.forEach(function (card, i) {
    card.addEventListener('click', function () {
      if (i !== active) goTo(i);
    });
  });

  var sx = null, sy = null;
  deck.addEventListener('touchstart', function (e) {
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
  }, { passive: true });
  deck.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    var dy = e.changedTouches[0].clientY - sy;
    sx = sy = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      goTo(active + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  var lastW = window.innerWidth;
  var resizeT;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(resizeT);
    resizeT = setTimeout(sizeDeck, 120);
  });
  window.addEventListener('load', sizeDeck);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeDeck);

  sizeDeck();
  render();
})();

function computeTipShift(box){
  var tip = box.querySelector('.tech-tip');
  if(!tip) return;
  var margin = 12;

  box.classList.remove('tip-flip');
  box.style.setProperty('--tip-shift','0px');

  var boxRect = box.getBoundingClientRect();

  var tipHeight = tip.offsetHeight;
  var spaceAbove = boxRect.top;
  if (spaceAbove < tipHeight + 14 + 20) {
    box.classList.add('tip-flip');
  }

  var tipWidth = tip.offsetWidth;
  var vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
  var centerX = boxRect.left + boxRect.width / 2;
  var tipLeft = centerX - tipWidth / 2;
  var tipRight = centerX + tipWidth / 2;

  var shift = 0;
  if (tipLeft < margin) {
    shift = margin - tipLeft;
  } else if (tipRight > vw - margin) {
    shift = (vw - margin) - tipRight;
  }
  box.style.setProperty('--tip-shift', shift + 'px');
}

document.querySelectorAll('.tech-icon-box').forEach(function(box){
  box.addEventListener('mouseenter', function(){ computeTipShift(box); });
  box.addEventListener('touchstart', function(){ computeTipShift(box); }, { passive:true });
  box.addEventListener('focus', function(){ computeTipShift(box); }, true);
});

function adjustAllTechTips(){
  document.querySelectorAll('.tech-icon-box').forEach(computeTipShift);
}
(function(){
  var lastW = window.innerWidth;
  var t;
  function later(){
    clearTimeout(t);
    t = setTimeout(adjustAllTechTips, 200);
  }
  window.addEventListener('load', adjustAllTechTips);
  window.addEventListener('resize', function(){
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    later();
  });
  window.addEventListener('orientationchange', later);
})();

(function () {
  function fixTextNode(node) {
    var text = node.nodeValue;
    if (text.indexOf('-') === -1) return;
    var parts = text.split(/(\S+-\S+)/g);
    var frag = document.createDocumentFragment();
    parts.forEach(function (part, i) {
      if (i % 2 === 1) {
        var span = document.createElement('span');
        span.style.whiteSpace = 'nowrap';
        span.textContent = part;
        frag.appendChild(span);
      } else if (part) {
        frag.appendChild(document.createTextNode(part));
      }
    });
    node.parentNode.replaceChild(frag, node);
  }

  function fix(el) {
    if (el.getAttribute('data-nohyphen') === '1') return;
    var nodes = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; });
    nodes.forEach(fixTextNode);
    el.setAttribute('data-nohyphen', '1');
  }

  var HIGHLIGHTS = ['web based capstone system'];

  function highlight(el) {
    HIGHLIGHTS.forEach(function (phrase) {
      var lower = phrase.toLowerCase();
      var nodes = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; });
      nodes.forEach(function (node) {
        var idx = node.nodeValue.toLowerCase().indexOf(lower);
        if (idx === -1) return;
        var text = node.nodeValue;
        var span = document.createElement('span');
        span.className = 'hl-white';
        span.style.color = '#ffffff';
        span.style.fontWeight = '700';
        span.textContent = text.substr(idx, phrase.length);
        var frag = document.createDocumentFragment();
        if (idx > 0) frag.appendChild(document.createTextNode(text.slice(0, idx)));
        frag.appendChild(span);
        if (idx + phrase.length < text.length) frag.appendChild(document.createTextNode(text.slice(idx + phrase.length)));
        node.parentNode.replaceChild(frag, node);
      });
    });
  }

  function run() {
    document.querySelectorAll('.project-card-desc').forEach(function (el) {
      highlight(el);
      fix(el);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();

(function(){
  var overlay=document.createElement('div');
  overlay.className='cert-viewer';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-hidden','true');
  overlay.innerHTML='<button type="button" class="cert-viewer-close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button><figure class="cert-viewer-figure"><img class="cert-viewer-img" alt=""/><figcaption class="cert-viewer-caption"></figcaption></figure>';
  document.body.appendChild(overlay);

  var img=overlay.querySelector('.cert-viewer-img');
  var cap=overlay.querySelector('.cert-viewer-caption');
  var closeBtn=overlay.querySelector('.cert-viewer-close');
  var down=false;
  var moved=false;
  var startX=0;
  var startY=0;

  function openViewer(item){
    var thumb=item.querySelector('img');
    if(!thumb)return;
    var title=item.querySelector('h4');
    var source=item.querySelector('p');
    var text=[];
    if(title)text.push(title.textContent.trim());
    if(source)text.push(source.textContent.trim());
    var nextSrc=thumb.currentSrc||thumb.src;
    clearTimeout(clearT);
    img.style.transition='none';
    img.style.opacity='0';
    img.onload=function(){
      img.style.transition='opacity .2s ease';
      img.style.opacity='1';
    };
    img.onerror=function(){
      img.style.transition='opacity .2s ease';
      img.style.opacity='1';
    };
    img.removeAttribute('src');
    img.alt=title?title.textContent.trim():'Certificate';
    cap.textContent=text.join(' - ');
    img.src=nextSrc;
    if(img.complete&&img.naturalWidth>0){
      img.style.transition='opacity .2s ease';
      img.style.opacity='1';
    }
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden','false');
    document.body.classList.add('cert-open');
  }

  var clearT;
  function closeViewer(){
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden','true');
    document.body.classList.remove('cert-open');
    clearTimeout(clearT);
    clearT=setTimeout(function(){
      if(overlay.classList.contains('open'))return;
      img.style.opacity='0';
      img.removeAttribute('src');
      cap.textContent='';
    },300);
  }

  document.addEventListener('pointerdown',function(e){
    down=true;
    moved=false;
    startX=e.clientX;
    startY=e.clientY;
  },true);

  document.addEventListener('pointermove',function(e){
    if(!down||moved)return;
    if(Math.abs(e.clientX-startX)>6||Math.abs(e.clientY-startY)>6)moved=true;
  },true);

  document.addEventListener('pointerup',function(){down=false},true);
  document.addEventListener('pointercancel',function(){down=false;moved=true},true);

  document.addEventListener('click',function(e){
    if(overlay.classList.contains('open'))return;
    var item=e.target.closest('.cert-item');
    if(!item)return;
    if(moved){moved=false;return}
    openViewer(item);
  });

  closeBtn.addEventListener('click',closeViewer);

  overlay.addEventListener('click',function(e){
    if(e.target===overlay||e.target.classList.contains('cert-viewer-figure'))closeViewer();
  });

  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&overlay.classList.contains('open'))closeViewer();
  });
})();

(function () {
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (reduce || !('IntersectionObserver' in window)) return;

  var st = document.createElement('style');
  st.textContent = [
    '.reveal{',
      'opacity:0;',
      'transform:translateY(42px) scale(.94);',
      'filter:blur(6px) brightness(.75);',
      'transition:opacity 1.1s cubic-bezier(.16,1,.3,1),transform 1.1s cubic-bezier(.16,1,.3,1),filter 1.1s ease;',
      'will-change:opacity,transform,filter',
    '}',
    '.reveal.visible{',
      'opacity:1;',
      'transform:none;',
      'filter:none;',
      'will-change:auto',
    '}'
  ].join('');
  document.head.appendChild(st);

  try {
    if (window.obs && typeof window.obs.disconnect === 'function') window.obs.disconnect();
  } catch (e) {}

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      e.target.classList.toggle('visible', e.isIntersecting);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
})();

(function () {
  if (!window.matchMedia('(hover: hover)').matches) return;
  var root = document.documentElement;
  var raf = 0, x = 0, y = 0;
  document.addEventListener('pointermove', function (e) {
    if (window.CERT_DRAGGING) return;
    x = e.clientX;
    y = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      root.style.setProperty('--mx', x + 'px');
      root.style.setProperty('--my', y + 'px');
    });
  }, { passive: true });
})();

(function () {
  var lock = null;
  var links = document.querySelectorAll('#nav a, #mnav a');
  var secs = Array.prototype.slice.call(document.querySelectorAll('section[id]'));

  function paint(id) {
    links.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + id);
    });
  }

  function current() {
    var y = window.scrollY || 0;
    var list = secs.filter(function (s) { return s.offsetParent !== null; });
    var cur = list.length ? list[0].id : '';
    list.forEach(function (s) {
      if (y >= s.getBoundingClientRect().top + y - 140) cur = s.id;
    });
    if (list.length && window.innerHeight + y >= document.documentElement.scrollHeight - 4) {
      cur = list[list.length - 1].id;
    }
    return cur;
  }

  links.forEach(function (a) {
    a.addEventListener('click', function () {
      var h = a.getAttribute('href');
      if (h && h.charAt(0) === '#') {
        lock = h.slice(1);
        paint(lock);
      }
    });
  });

  ['wheel', 'touchstart', 'keydown'].forEach(function (evt) {
    window.addEventListener(evt, function () {
      lock = null;
    }, { passive: true });
  });

  SCROLL_FNS.push(function () {
    paint(lock || current());
  });
})();

(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var style = document.createElement('style');
  style.textContent =
    'html body .reveal:not(.visible){transform:perspective(1200px) rotateX(16deg) translateY(60px)}';
  document.head.appendChild(style);

  if (!fine) return;

  var current = null;
  function reset() {
    if (current) current.style.removeProperty('transform');
    current = null;
  }
  document.addEventListener('pointermove', function (e) {
    var card = e.target.closest
      ? e.target.closest('.project-card, .testi-card, .cert-item')
      : null;
    if (card !== current) reset();
    if (!card || window.CERT_DRAGGING) return;
    current = card;
    var r = card.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - 0.5;
    var y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty('transform',
      'perspective(800px) rotateY(' + (x * 10) + 'deg) rotateX(' + (-y * 10) + 'deg)',
      'important');
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', reset);
})();

;(function () {
  var style = document.createElement('style');
  style.textContent =
    '#progress3d{position:fixed;top:0;left:0;width:100%;height:3px;background:#fff;transform-origin:0 50%;transform:scaleX(0);z-index:2000;pointer-events:none}';
  document.head.appendChild(style);

  var bar = document.createElement('div');
  bar.id = 'progress3d';
  document.body.appendChild(bar);

  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();

(function () {
  var root = document.documentElement;
  var timer;
  window.addEventListener('scroll', function () {
    if (!root.classList.contains('is-scrolling')) root.classList.add('is-scrolling');
    clearTimeout(timer);
    timer = setTimeout(function () {
      root.classList.remove('is-scrolling');
    }, 140);
  }, { passive: true });
})();

(function () {
  var el = document.getElementById('hxTime');
  if (!el) return;
  function tick() {
    el.textContent = new Date().toLocaleTimeString('en-US', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      minute: '2-digit'
    });
  }
  tick();
  setInterval(tick, 30000);
})();

;(function () {
  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var SIZE = 520, HALF = SIZE / 2, CELL = 48, TILE = SIZE + CELL;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  var fx = document.createElement('div');
  fx.id = 'glowFx';
  fx.setAttribute('aria-hidden', 'true');

  var canvas = document.createElement('canvas');
  canvas.width = SIZE * dpr;
  canvas.height = SIZE * dpr;
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:block';
  fx.appendChild(canvas);
  document.body.appendChild(fx);
  var ctx = canvas.getContext('2d');

  var tile = document.createElement('canvas');
  tile.width = TILE * dpr;
  tile.height = TILE * dpr;
  var tctx = tile.getContext('2d');
  tctx.fillStyle = 'rgba(255,255,255,.32)';
  for (var i = 0; i <= TILE; i += CELL) {
    tctx.fillRect(i * dpr, 0, dpr, TILE * dpr);
    tctx.fillRect(0, i * dpr, TILE * dpr, dpr);
  }

  var mask = document.createElement('canvas');
  mask.width = SIZE * dpr;
  mask.height = SIZE * dpr;
  var mctx = mask.getContext('2d');
  var grad = mctx.createRadialGradient(HALF * dpr, HALF * dpr, 0, HALF * dpr, HALF * dpr, HALF * dpr);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  mctx.fillStyle = grad;
  mctx.fillRect(0, 0, mask.width, mask.height);

  var tx = 0, ty = 0, cx = 0, cy = 0;
  var raf = 0, last = 0, shown = false, hideT = 0;

  function paint() {
    var ox = Math.round(cx - HALF);
    var oy = Math.round(cy - HALF);
    var gx = ((ox % CELL) + CELL) % CELL;
    var gy = ((oy % CELL) + CELL) % CELL;
    fx.style.transform = 'translate3d(' + ox + 'px,' + oy + 'px,0)';
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(tile, gx * dpr, gy * dpr, SIZE * dpr, SIZE * dpr, 0, 0, SIZE * dpr, SIZE * dpr);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
  }

  function frame(now) {
    raf = 0;
    var dt = Math.min(now - last, 50);
    last = now;
    var k = reduce ? 1 : 1 - Math.exp(-dt / 55);
    cx += (tx - cx) * k;
    cy += (ty - cy) * k;
    var settled = Math.abs(tx - cx) < 0.2 && Math.abs(ty - cy) < 0.2;
    if (settled) { cx = tx; cy = ty; }
    paint();
    if (!settled) raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function show() {
    if (shown) return;
    shown = true;
    fx.style.opacity = '1';
  }

  function hide() {
    shown = false;
    fx.style.opacity = '0';
  }

  function pulse() {
    if (reduce || !canvas.animate) return;
    canvas.animate(
      [
        { transform: 'scale(.82)', opacity: .55 },
        { transform: 'scale(1)', opacity: 1 }
      ],
      { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' }
    );
  }

  function setTarget(e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!shown) {
      cx = tx;
      cy = ty;
      show();
      paint();
    }
    kick();
  }

  window.addEventListener('pointermove', function (e) {
    if (window.CERT_DRAGGING) return;
    if (e.pointerType === 'touch' && !shown) return;
    setTarget(e);
  }, { passive: true });

  window.addEventListener('pointerdown', function (e) {
    if (window.CERT_DRAGGING) return;
    clearTimeout(hideT);
    setTarget(e);
    pulse();
  }, { passive: true });

  function release(e) {
    if (e.pointerType !== 'touch') return;
    clearTimeout(hideT);
    hideT = setTimeout(hide, 450);
  }

  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
})();

;(function () {
  var seen = false;
  try { seen = sessionStorage.getItem('welcome_seen') === '1'; } catch (e) {}
  if (seen) return;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var hr = 12;
  try {
    hr = parseInt(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', hour12: false }), 10) % 24;
  } catch (e) {}
  var greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';

  var CODE = [
    '// ' + greet + ', visitor',
    'const dev = {',
    '  name: "Danmark Rosalejos",',
    '  role: "Full-Stack Developer",',
    '  stack: ["PHP", "Node.js", "MySQL"],',
    '  base: "Cavite, PH",',
    '  open: true,',
    '};',
    'dev.hello();'
  ];

  var OUT = [
    { cls: 'wl-say', text: '> Hi, I build web apps and AI systems.' },
    { cls: 'wl-ok', text: '\u2713 portfolio compiled, 0 errors' }
  ];

  var css =
    '#welcome{position:fixed;inset:0;z-index:5000;color:#fff;font-family:"JetBrains Mono",monospace;overflow:hidden;-webkit-user-select:none;user-select:none}' +
    '#welcome .wl-panel{position:absolute;left:0;right:0;height:50.6%;background-color:#000;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:48px 48px;transition:transform 1.05s cubic-bezier(.76,0,.24,1);will-change:transform}' +
    '#welcome .wl-top{top:0;background-position:center bottom}' +
    '#welcome .wl-bot{bottom:0;background-position:center top}' +
    '#welcome .wl-ui{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;padding:clamp(1rem,3vw,2.2rem);transition:opacity .35s ease}' +
    '#welcome .wl-ui.out{opacity:0}' +
    '#welcome .wl-bar{display:flex;align-items:center;justify-content:space-between;gap:1rem;font-size:.74rem;letter-spacing:.04em;color:#a4a7b8}' +
    '#welcome .wl-bar b{color:#fff;font-weight:700}' +
    '#welcome .wl-clock{color:#fff;font-variant-numeric:tabular-nums}' +
    '#welcome .wl-mid{flex:1;display:flex;align-items:center;justify-content:center}' +
    '#welcome .wl-card{position:relative;width:min(560px,100%);background:rgba(0,0,0,.9);border:1px solid rgba(255,255,255,.3);box-shadow:0 30px 80px -20px rgba(0,0,0,.95)}' +
    '#welcome .wl-card::before,#welcome .wl-card::after{content:"";position:absolute;width:12px;height:12px;border:1px solid #fff}' +
    '#welcome .wl-card::before{top:-1px;left:-1px;border-right:0;border-bottom:0}' +
    '#welcome .wl-card::after{bottom:-1px;right:-1px;border-left:0;border-top:0}' +
    '#welcome .wl-tabs{display:flex;align-items:stretch;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.2);font-size:.7rem;color:#70748a}' +
    '#welcome .wl-tab{display:flex;align-items:center;gap:.55rem;padding:.7rem 1rem;color:#fff;border-right:1px solid rgba(255,255,255,.2);border-bottom:2px solid #fff;margin-bottom:-1px;background:rgba(255,255,255,.04)}' +
    '#welcome .wl-tab i{display:block;width:7px;height:7px;background:#ffc53d}' +
    '#welcome .wl-meta{display:flex;align-items:center;padding:0 1rem;letter-spacing:.1em}' +
    '#welcome .wl-code{padding:1rem 1rem .6rem 0;font-size:.8rem;line-height:1.75}' +
    '#welcome .wl-line{display:flex;white-space:pre;min-height:1.75em}' +
    '#welcome .wl-ln{flex:0 0 2.6rem;padding-right:.9rem;text-align:right;color:#4a4d5c;font-variant-numeric:tabular-nums}' +
    '#welcome .wl-line.is-cur .wl-ln{color:#fff}' +
    '#welcome .wl-txt{min-width:0;overflow:hidden}' +
    '#welcome .t-c{color:#70748a}#welcome .t-k{color:#a4a7b8}#welcome .t-s{color:#22c55e}#welcome .t-p{color:#ffffff}#welcome .t-f{color:#ffffff;font-weight:700}#welcome .t-b{color:#ffc53d}' +
    '#welcome .wl-caret{display:inline-block;width:.55em;height:1.1em;margin-left:1px;vertical-align:-.2em;background:#fff;animation:wlBlink 1s steps(1) infinite}' +
    '#welcome .wl-out{padding:.2rem 1rem .8rem 3.5rem;font-size:.8rem;line-height:1.7;min-height:4.4rem}' +
    '#welcome .wl-out div{opacity:0;transform:translateY(4px);transition:opacity .35s ease,transform .35s ease}' +
    '#welcome .wl-out div.show{opacity:1;transform:none}' +
    '#welcome .wl-say{color:#d6d9e4}' +
    '#welcome .wl-ok{color:#22c55e;font-weight:700}' +
    '#welcome .wl-enter-wrap{display:flex;align-items:center;flex-wrap:wrap;gap:.9rem;padding:0 1rem 1.1rem 3.5rem;opacity:0;transform:translateY(8px);transition:opacity .5s ease,transform .5s cubic-bezier(.16,1,.3,1);pointer-events:none}' +
    '#welcome .wl-card.wl-ready .wl-enter-wrap{opacity:1;transform:none;pointer-events:auto}' +
    '#welcome .wl-enter{background:#fff;color:#000;border:0;font-family:"JetBrains Mono",monospace;font-weight:700;font-size:.82rem;padding:.8rem 1.3rem;cursor:pointer;transition:transform .2s ease}' +
    '#welcome .wl-enter:hover{transform:translateY(-2px)}' +
    '#welcome .wl-hint{font-size:.68rem;color:#70748a}' +
    '#welcome .wl-status{border-top:1px solid rgba(255,255,255,.2);padding:.75rem 1rem .85rem}' +
    '#welcome .wl-track{height:2px;background:rgba(255,255,255,.16)}' +
    '#welcome .wl-fill{height:100%;background:#fff;transform:scaleX(0);transform-origin:left center;box-shadow:0 0 12px rgba(255,255,255,.7)}' +
    '#welcome .wl-stat{display:flex;justify-content:space-between;gap:1rem;margin-top:.7rem;font-size:.68rem;letter-spacing:.1em;color:#a4a7b8;font-variant-numeric:tabular-nums}' +
    '#welcome .wl-flare{position:absolute;left:0;top:50%;width:100%;height:2px;background:#fff;z-index:3;opacity:0;transform:translateY(-50%) scaleX(0);box-shadow:0 0 28px 4px rgba(255,255,255,.75);transition:transform .38s cubic-bezier(.16,1,.3,1),opacity .2s ease}' +
    '#welcome .wl-flare.on{opacity:1;transform:translateY(-50%) scaleX(1)}' +
    '#welcome.open .wl-top{transform:translateY(-101%)}' +
    '#welcome.open .wl-bot{transform:translateY(101%)}' +
    '#welcome.open .wl-flare{opacity:0;transition:opacity .35s .12s ease}' +
    '@keyframes wlBlink{50%{opacity:0}}' +
    '@media(hover:none){#welcome .wl-hint{display:none}}' +
    '@media(max-width:600px){#welcome .wl-bar{font-size:.64rem}#welcome .wl-code{font-size:.7rem;padding-top:.8rem}#welcome .wl-ln{flex-basis:2.2rem;padding-right:.7rem}#welcome .wl-out{font-size:.7rem;padding-left:2.9rem}#welcome .wl-enter-wrap{padding-left:2.9rem}#welcome .wl-stat{font-size:.62rem}}' +
    '@media(prefers-reduced-motion:reduce){#welcome .wl-panel,#welcome .wl-flare{transition:none}#welcome .wl-caret{animation:none}}';

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var root = document.createElement('div');
  root.id = 'welcome';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Welcome');
  root.innerHTML =
    '<div class="wl-panel wl-top"></div>' +
    '<div class="wl-panel wl-bot"></div>' +
    '<div class="wl-ui" id="wlUi">' +
      '<div class="wl-bar"><span><b>Dan.Dev</b> / portfolio</span><span class="wl-clock" id="wlClock">--:--:--</span></div>' +
      '<div class="wl-mid">' +
        '<div class="wl-card" id="wlCard">' +
          '<div class="wl-tabs"><span class="wl-tab"><i></i>welcome.js</span><span class="wl-meta">JAVASCRIPT</span></div>' +
          '<div class="wl-code" id="wlCode"></div>' +
          '<div class="wl-out" id="wlOut"></div>' +
          '<div class="wl-enter-wrap"><button type="button" class="wl-enter" id="wlEnter">&#9654; run portfolio()</button><span class="wl-hint">or press Enter</span></div>' +
          '<div class="wl-status"><div class="wl-track"><div class="wl-fill" id="wlFill"></div></div><div class="wl-stat"><span id="wlNum">000%</span><span id="wlPos">Ln 1, Col 1</span></div></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="wl-flare" id="wlFlare"></div>';
  document.body.appendChild(root);
  document.documentElement.style.overflow = 'hidden';

  var ui = document.getElementById('wlUi');
  var card = document.getElementById('wlCard');
  var codeEl = document.getElementById('wlCode');
  var outEl = document.getElementById('wlOut');
  var clock = document.getElementById('wlClock');
  var flare = document.getElementById('wlFlare');
  var fill = document.getElementById('wlFill');
  var num = document.getElementById('wlNum');
  var posEl = document.getElementById('wlPos');
  var enterBtn = document.getElementById('wlEnter');

  var leaving = false;
  var ready = false;
  var timers = [];
  var rows = [];
  var txts = [];
  var typed = 0;
  var TOTAL = CODE.join('').length;

  function later(fn, ms) {
    var id = setTimeout(fn, reduce ? 0 : ms);
    timers.push(id);
    return id;
  }

  function setProgress(p) {
    p = Math.max(0, Math.min(1, p));
    fill.style.transform = 'scaleX(' + p + ')';
    num.textContent = ('00' + Math.round(p * 100)).slice(-3) + '%';
  }

  function tickClock() {
    try {
      clock.textContent = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', second: '2-digit' }) + ' PHT';
    } catch (e) {}
  }
  tickClock();
  var clockTimer = setInterval(tickClock, 1000);

  CODE.forEach(function (_, i) {
    var row = document.createElement('div');
    row.className = 'wl-line';
    var ln = document.createElement('span');
    ln.className = 'wl-ln';
    ln.textContent = i + 1;
    var tx = document.createElement('span');
    tx.className = 'wl-txt';
    row.appendChild(ln);
    row.appendChild(tx);
    codeEl.appendChild(row);
    rows.push(row);
    txts.push(tx);
  });

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function paint(s) {
    return esc(s).replace(
      /(\/\/.*$)|("[^"]*"?)|\b(const|true|false)\b|\b([A-Za-z_]\w*)(?=\s*:)|\b([A-Za-z_]\w*)(?=\()/g,
      function (m, c, str, kw, prop) {
        if (c) return '<span class="t-c">' + m + '</span>';
        if (str) return '<span class="t-s">' + m + '</span>';
        if (kw) return '<span class="' + (m === 'const' ? 't-k' : 't-b') + '">' + m + '</span>';
        if (prop) return '<span class="t-p">' + m + '</span>';
        return '<span class="t-f">' + m + '</span>';
      }
    );
  }

  function typeLine(i, done) {
    var text = CODE[i];
    var tx = txts[i];
    var n = 0;
    rows.forEach(function (r) { r.classList.remove('is-cur'); });
    rows[i].classList.add('is-cur');

    if (reduce) {
      typed += text.length;
      tx.innerHTML = paint(text);
      setProgress(typed / TOTAL * 0.9);
      posEl.textContent = 'Ln ' + (i + 1) + ', Col ' + (text.length + 1);
      done();
      return;
    }

    function step() {
      if (leaving) return;
      n++;
      typed++;
      tx.innerHTML = paint(text.slice(0, n)) + '<span class="wl-caret"></span>';
      setProgress(typed / TOTAL * 0.9);
      posEl.textContent = 'Ln ' + (i + 1) + ', Col ' + (n + 1);
      if (n < text.length) {
        later(step, 16 + Math.random() * 26);
      } else {
        tx.innerHTML = paint(text);
        done();
      }
    }
    step();
  }

  function finish() {
    if (leaving) return;
    setProgress(1);
    card.classList.add('wl-ready');
    ready = true;
    try { enterBtn.focus({ preventScroll: true }); } catch (e) {}
  }

  function showOut(k) {
    if (leaving) return;
    if (k >= OUT.length) { later(finish, 250); return; }
    var d = document.createElement('div');
    d.className = OUT[k].cls;
    d.textContent = OUT[k].text;
    outEl.appendChild(d);
    later(function () { d.classList.add('show'); }, 30);
    setProgress(0.9 + (k + 1) / OUT.length * 0.08);
    later(function () { showOut(k + 1); }, 380);
  }

  function runLine(i) {
    if (leaving) return;
    if (i >= CODE.length) {
      rows.forEach(function (r) { r.classList.remove('is-cur'); });
      later(function () { showOut(0); }, 220);
      return;
    }
    typeLine(i, function () {
      later(function () { runLine(i + 1); }, 140);
    });
  }

  function remove() {
    timers.forEach(function (t) { clearTimeout(t); });
    clearInterval(clockTimer);
    document.removeEventListener('keydown', onKey, true);
    if (root.parentNode) root.parentNode.removeChild(root);
    if (st.parentNode) st.parentNode.removeChild(st);
    document.documentElement.style.overflow = '';
  }

  function leave() {
    if (leaving || !ready) return;
    leaving = true;
    try { sessionStorage.setItem('welcome_seen', '1'); } catch (e) {}
    try { if (window.SFX) window.SFX.click(); } catch (e) {}
    if (reduce) {
      root.style.transition = 'opacity .3s ease';
      root.style.opacity = '0';
      setTimeout(remove, 320);
      return;
    }
    ui.classList.add('out');
    setTimeout(function () { flare.classList.add('on'); }, 360);
    setTimeout(function () { root.classList.add('open'); }, 700);
    setTimeout(remove, 1900);
  }

  function onKey(e) {
    if ((e.key === 'Enter' || e.key === ' ') && ready) {
      e.preventDefault();
      leave();
    }
  }

  enterBtn.addEventListener('click', leave);
  document.addEventListener('keydown', onKey, true);

  later(function () { runLine(0); }, 500);
})();

;(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var wrap = document.querySelector('#photoStage .photo-wrap');
  if (!wrap) return;
  var raf = 0, x = 0, y = 0;

  window.addEventListener('pointermove', function (e) {
    x = e.clientX;
    y = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var r = wrap.getBoundingClientRect();
      wrap.style.setProperty('--px', (x - r.left) + 'px');
      wrap.style.setProperty('--py', (y - r.top) + 'px');
      wrap.classList.add('spot-on');
    });
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', function () {
    wrap.classList.remove('spot-on');
  });
})();

;(function () {
  var section = document.getElementById('projects');
  var old = section && section.querySelector('.projects-marquee');
  if (!old) return;

  var TAGS = [
    ['PHP', 'MySQL', 'JavaScript'],
    ['Node.js', 'AI'],
    ['Node.js', 'Tailwind CSS'],
    ['Node.js', 'GitHub Actions', 'Supabase']
  ];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var projects = Array.prototype.map.call(
    old.querySelectorAll('.project-card:not([aria-hidden="true"])'),
    function (c, i) {
      var img = c.querySelector('img');
      var link = c.querySelector('.project-link-icon');
      return {
        title: c.querySelector('.project-card-title').textContent.trim(),
        desc: c.querySelector('.project-card-desc').textContent.trim(),
        src: img.getAttribute('src'),
        alt: img.alt,
        url: link && !link.classList.contains('project-link-locked') ? link.href : '',
        tags: TAGS[i] || []
      };
    }
  );

  function picture(p) {
    var img = el('img');
    img.src = p.src;
    img.alt = p.alt;
    img.draggable = false;
    return img;
  }

  function tagList(p) {
    var box = el('div', 'pc-tags');
    p.tags.forEach(function (t) { box.appendChild(el('span', '', t)); });
    return box;
  }

  function button(cls, text, label) {
    var b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    return b;
  }

  var dialog = el('dialog', 'pc-dialog');
  document.body.appendChild(dialog);
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) dialog.close();
  });

  function openDetails(p) {
    dialog.textContent = '';
    dialog.setAttribute('aria-label', p.title);
    var close = button('pc-close', '×', 'Close');
    close.onclick = function () { dialog.close(); };
    var body = el('div', 'pc-body');
    body.appendChild(el('h3', '', p.title));
    body.appendChild(el('p', '', p.desc));
    body.appendChild(tagList(p));
    if (p.url) {
      var a = el('a', 'pc-live', 'View live site');
      a.href = p.url;
      a.target = '_blank';
      a.rel = 'noopener';
      body.appendChild(a);
    } else {
      body.appendChild(el('span', 'pc-private', 'Private system, not publicly accessible.'));
    }
    dialog.appendChild(close);
    dialog.appendChild(picture(p));
    dialog.appendChild(body);
    dialog.showModal();
  }

  var root = el('div', 'pc');
  var head = el('div', 'pc-head');
  head.appendChild(el('h2', '', 'Selected Works'));
  var git = el('a', 'pc-git');
  git.href = 'https://github.com/DanmarkDev';
  git.target = '_blank';
  git.rel = 'noopener';
  git.innerHTML = '<svg viewBox="0 0 496 512" aria-hidden="true"><use href="#i-gh"/></svg>More on GitHub';
  head.appendChild(git);

  var rail = el('div', 'pc-rail');
  rail.tabIndex = 0;
  rail.setAttribute('aria-label', 'Projects, use left and right arrow keys');

  var cards = projects.map(function (p) {
    var card = el('article', 'pc-card');
    var body = el('div', 'pc-body');
    var more = button('pc-more', 'View details', 'View details of ' + p.title);
    more.onclick = function () { openDetails(p); };
    body.appendChild(el('h3', '', p.title));
    body.appendChild(el('p', 'pc-desc', p.desc));
    body.appendChild(tagList(p));
    body.appendChild(more);
    card.appendChild(picture(p));
    card.appendChild(body);
    rail.appendChild(card);
    return card;
  });

  var nav = el('div', 'pc-nav');
  var prev = button('pc-arrow', '‹', 'Previous project');
  var next = button('pc-arrow', '›', 'Next project');
  var dotBox = el('div', 'pc-dots');
  var dots = projects.map(function (p, i) {
    var d = button('', '', 'Show ' + p.title);
    d.onclick = function () { goTo(i); };
    dotBox.appendChild(d);
    return d;
  });
  nav.appendChild(prev);
  nav.appendChild(dotBox);
  nav.appendChild(next);

  root.appendChild(head);
  root.appendChild(rail);
  root.appendChild(nav);

  var oldHead = section.querySelector(':scope > .container');
  if (oldHead) oldHead.remove();
  old.replaceWith(root);

  var active = 0;

  function center(card) {
    return card.offsetLeft + card.offsetWidth / 2 - rail.clientWidth / 2;
  }

  function goTo(i, instant) {
    i = Math.max(0, Math.min(cards.length - 1, i));
    rail.scrollTo({ left: center(cards[i]), behavior: instant || reduce ? 'instant' : 'smooth' });
  }

  function update() {
    var step = cards[0].offsetWidth + parseFloat(getComputedStyle(rail).columnGap || 0);
    var best = Infinity;
    cards.forEach(function (c, i) {
      var offset = (center(c) - rail.scrollLeft) / step;
      c.style.setProperty('--ry', Math.max(-22, Math.min(22, -offset * 14)) + 'deg');
      if (Math.abs(offset) < best) { best = Math.abs(offset); active = i; }
    });
    dots.forEach(function (d, i) { d.setAttribute('aria-current', i === active); });
    prev.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  prev.onclick = function () { goTo(active - 1); };
  next.onclick = function () { goTo(active + 1); };
  rail.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
  rail.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
  });

  var down = false, moved = false, startX = 0, startLeft = 0;
  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    moved = false;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (Math.abs(dx) > 8) { moved = true; rail.classList.add('drag'); }
    if (moved) rail.scrollLeft = startLeft - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    down = false;
    if (!moved) return;
    update();
    rail.classList.remove('drag');
    goTo(active);
  });
  rail.addEventListener('click', function (e) {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);

  function start() {
    goTo(window.innerWidth > 960 ? 1 : 0, true);
    update();
  }
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    goTo(active, true);
    update();
  });
  window.addEventListener('load', function () {
    start();
    window.dispatchEvent(new Event('resize'));
  });
  start();
})();

;(function () {
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.pc-more')) return;
    var dialog = document.querySelector('.pc-dialog[open]');
    if (!dialog || !document.querySelector('.pm-overlay')) return;

    var img = dialog.querySelector('img');
    var live = dialog.querySelector('.pc-live');
    var card = document.createElement('div');
    card.className = 'project-card';
    card.hidden = true;
    card.innerHTML =
      '<div class="project-img-wrap"><img alt=""></div>' +
      '<h3 class="project-card-title"></h3>' +
      '<p class="project-card-desc"></p>' +
      '<a class="project-link-icon"></a>';

    var shot = card.querySelector('img');
    var link = card.querySelector('a');
    shot.setAttribute('src', img.getAttribute('src'));
    shot.alt = img.alt;
    card.querySelector('h3').textContent = dialog.querySelector('h3').textContent;
    card.querySelector('p').textContent = dialog.querySelector('p').textContent;
    link.setAttribute('href', live ? live.href : '#');
    if (!live) link.classList.add('project-link-locked');

    dialog.close();
    document.body.appendChild(card);
    card.click();
    card.remove();
  });
})();

;(function () {
  var section = document.getElementById('testimonials');
  var old = section && section.querySelector('.testimonial-deck-wrap');
  if (!old) return;

  var ROLES = {
    'Josh Aguilera': 'Capstone Panelist',
    'Julia Sardalla': 'Friend · Julia AI user',
    'Clark Zablan': 'Classmate',
    'Shanell Jamandre': 'Classmate'
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var root = el('div', 'ts');
  var rail = el('div', 'ts-rail');
  var dotBox = el('div', 'ts-dots');
  rail.tabIndex = 0;
  rail.setAttribute('aria-label', 'Testimonials, use left and right arrow keys');

  var cards = Array.prototype.map.call(old.querySelectorAll('.testi-card'), function (c) {
    var name = c.querySelector('.testi-name').textContent.trim();
    var score = parseInt(c.querySelector('.testi-rating').textContent, 10) || 10;
    var card = el('article', 'ts-card');
    var head = el('div', 'ts-head');
    var who = el('div');
    var stars = el('div', 'ts-stars', '★★★★★'.slice(0, Math.round(score / 2)));
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', 'Rated ' + score + ' out of 10');
    who.appendChild(el('h3', 'ts-name', name));
    who.appendChild(el('p', 'ts-role', ROLES[name] || ''));
    head.appendChild(el('span', 'ts-avatar', name.charAt(0)));
    head.appendChild(who);
    card.appendChild(head);
    card.appendChild(stars);
    card.appendChild(el('p', 'ts-text', '“' + c.querySelector('.testi-text').textContent.trim() + '”'));
    rail.appendChild(card);
    return card;
  });

  root.appendChild(rail);
  root.appendChild(dotBox);
  old.replaceWith(root);

  var eyebrow = section.querySelector('.sec-eyebrow');
  if (eyebrow) eyebrow.textContent = 'What people say';

  function step() {
    return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : rail.clientWidth;
  }

  function max() {
    return rail.scrollWidth - rail.clientWidth;
  }

  function current() {
    if (rail.scrollLeft >= max() - 2) return dotBox.children.length - 1;
    return Math.round(rail.scrollLeft / step());
  }

  function goTo(i) {
    i = Math.max(0, Math.min(dotBox.children.length - 1, i));
    var left = i === dotBox.children.length - 1 ? max() : i * step();
    rail.scrollTo({ left: left, behavior: 'smooth' });
  }

  function paint() {
    var now = current();
    Array.prototype.forEach.call(dotBox.children, function (d, i) {
      d.setAttribute('aria-current', i === now);
    });
  }

  function build() {
    var count = max() > 4 ? Math.round(max() / step()) + 1 : 1;
    dotBox.textContent = '';
    dotBox.hidden = count < 2;
    for (var i = 0; i < count; i++) {
      var d = el('button');
      d.type = 'button';
      d.setAttribute('aria-label', 'Testimonials page ' + (i + 1));
      d.onclick = goTo.bind(null, i);
      dotBox.appendChild(d);
    }
    paint();
  }

  rail.addEventListener('scroll', paint, { passive: true });
  rail.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current() - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current() + 1); }
  });

  var down = false, startX = 0, startLeft = 0;
  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
    rail.classList.add('drag');
  });
  window.addEventListener('pointermove', function (e) {
    if (down) rail.scrollLeft = startLeft - (e.clientX - startX);
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    down = false;
    var i = current();
    rail.classList.remove('drag');
    goTo(i);
  });

  window.addEventListener('resize', build);
  window.addEventListener('load', build);
  build();
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  var arrows = document.querySelectorAll('.pc-arrow');
  if (!rail || arrows.length < 2) return;

  var stage = document.createElement('div');
  stage.className = 'pc-stage';
  rail.parentNode.insertBefore(stage, rail);
  stage.appendChild(rail);
  arrows[0].classList.add('pc-prev');
  arrows[1].classList.add('pc-next');
  stage.appendChild(arrows[0]);
  stage.appendChild(arrows[1]);

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && rail.contains(e.target)) e.stopPropagation();
  }, true);
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  if (!rail) return;

  var nav = document.querySelector('.pc-nav');
  if (nav) nav.remove();
  document.querySelectorAll('.pc-arrow').forEach(function (a) { a.remove(); });

  function reset() { rail.scrollLeft = 0; }
  reset();
  window.addEventListener('load', function () { setTimeout(reset, 0); });
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  if (!rail) return;

  var down = false, moved = false, startX = 0, startLeft = 0;

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !rail.contains(e.target)) return;
    down = true;
    moved = false;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
  }, true);

  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      rail.classList.add('drag');
    }
    if (moved) rail.scrollLeft = startLeft - dx;
  });

  function end() {
    if (!down) return;
    down = false;
    rail.classList.remove('drag');
  }
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  rail.addEventListener('click', function (e) {
    if (moved) {
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }
  }, true);
})();

(function () {
  var nativeRAF = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) {
    return nativeRAF(function (t) {
      if (window.CERT_DRAGGING && !cb.__keep) {
        window.requestAnimationFrame(cb);
        return;
      }
      cb(t);
    });
  };
})();

var COARSE = false;
var LITE = false;
try {
  COARSE = window.matchMedia('(pointer: coarse)').matches;
  var _reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var _mem = navigator.deviceMemory || 8;
  var _cores = navigator.hardwareConcurrency || 8;
  LITE = false;
} catch (e) {}
if (LITE) document.documentElement.classList.add('lite-mode');

var SCROLL_FNS = [];
var SCROLLING = false;
window.CERT_DRAGGING = false;

var SFX = (function () {
  var audioCtx = null;
  var master = null;
  var audioUnlocked = false;
  var keepAlive = null;
  var lastTick = 0;
  var lastScroll = 0;
  var MUTE_KEY = 'portfolio_sound_muted';
  var muted = false;
  var isTouch = false;

  try { muted = localStorage.getItem(MUTE_KEY) === 'true'; } catch (e) { muted = false; }
  try { isTouch = window.matchMedia('(pointer: coarse)').matches; } catch (e) { isTouch = false; }

  function isMuted() { return muted; }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false'); } catch (e) {}
  }

  function makeSilentWav() {
    var rate = 8000, n = 800;
    var buf = new ArrayBuffer(44 + n);
    var v = new DataView(buf);
    function s(o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVE'); s(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    s(36, 'data'); v.setUint32(40, n, true);
    for (var i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }

  function iosPlayback() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try {
      if (!keepAlive) {
        keepAlive = document.createElement('audio');
        keepAlive.setAttribute('playsinline', '');
        keepAlive.setAttribute('webkit-playsinline', '');
        keepAlive.loop = true;
        keepAlive.src = makeSilentWav();
      }
      if (keepAlive.paused) {
        var p = keepAlive.play();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }

  function init() {
    try {
      if (muted) return;
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        master = audioCtx.createGain();
        master.gain.value = 1;
        master.connect(audioCtx.destination);
        audioCtx.onstatechange = function () {
          if (audioCtx.state === 'running') audioUnlocked = true;
        };
      }
      if (audioCtx.state !== 'running') audioCtx.resume();
      if (!audioUnlocked) {
        var buffer = audioCtx.createBuffer(1, 1, 22050);
        var source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.start(0);
        iosPlayback();
      }
    } catch (e) {}
  }

  function pop(type, f1, f2, dur, vol, offset) {
    try {
      init();
      if (!audioCtx || !master || muted) return;
      var t = audioCtx.currentTime + (offset || 0);
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (err) {}
  }

  return {
    unlock: init,
    isMuted: isMuted,
    setMuted: setMuted,
    isRunning: function () { return !!audioCtx && audioCtx.state === 'running'; },
    hover: function () {
      if (muted) return;
      pop('sine', 2600, 550, 0.012, 0.35, 0);
    },
    click: function () {
      if (muted) return;
      pop('triangle', 1600, 220, 0.035, 0.5, 0);
    },
    tick: function () {
      if (muted) return;
      var now = Date.now();
      if (now - lastTick < 35) return;
      lastTick = now;
      pop('sine', 2800, 800, 0.009, 0.25, 0);
    },
    scroll: function () {
      if (muted) return;
      var now = Date.now();
      if (now - lastScroll < (isTouch ? 160 : 70)) return;
      lastScroll = now;
      pop('sine', 1500, 700, 0.014, 0.14, 0);
    },
    shuffle: function () {
      if (muted) return;
      [0, 0.035, 0.075].forEach(function (offset, idx) {
        pop('triangle', 1800 - idx * 250, 600 - idx * 100, 0.025, 0.35 - idx * 0.08, offset);
      });
    }
  };
})();

(function () {
  var evts = ['pointerdown', 'pointerup', 'pointermove', 'mousemove', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown', 'scroll'];
  function unlock() {
    SFX.unlock();
    if (SFX.isRunning()) {
      evts.forEach(function (evt) {
        window.removeEventListener(evt, unlock, true);
      });
    }
  }
  evts.forEach(function (evt) {
    window.addEventListener(evt, unlock, { passive: true, capture: true });
  });
})();

var SFX_SELECTOR = 'a, button, .hamburger, .tech-icon-box, .stack-badge, .project-card, .cert-item, .testi-card, .edu-node';
var sfxHovered = null;

document.addEventListener('mouseover', function (e) {
  if (window.CERT_DRAGGING) return;
  var c = e.target && e.target.closest ? e.target.closest(SFX_SELECTOR) : null;
  if (c && c !== sfxHovered) {
    sfxHovered = c;
    SFX.hover();
  }
});
document.addEventListener('mouseout', function (e) {
  if (!sfxHovered) return;
  var related = e.relatedTarget;
  if (!related || !sfxHovered.contains(related)) sfxHovered = null;
});

document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest(SFX_SELECTOR) : null;
  if (t) SFX.click();
});

document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest('.edu-item, .edu-school, .edu-year') : null;
  if (t) SFX.tick();
});

(function () {
  var ON_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
    '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  var OFF_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
    '<line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'soundToggle';
  btn.className = 'sound-toggle';

  function paint() {
    var m = SFX.isMuted();
    btn.innerHTML = m ? OFF_ICON : ON_ICON;
    btn.classList.toggle('is-muted', m);
    btn.setAttribute('aria-pressed', m ? 'true' : 'false');
    btn.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off');
    btn.title = m ? 'Sound off' : 'Sound on';
  }

  btn.addEventListener('click', function () {
    SFX.setMuted(!SFX.isMuted());
    paint();
  });

  paint();
  document.body.appendChild(btn);
})();

(function () {
  var st = document.createElement('style');
  st.textContent =
    '.btn-primary.is-pressed,.contact-form button.is-pressed{' +
      'background:#ffffff !important;color:#050507 !important;' +
      'box-shadow:0 10px 24px rgba(255,255,255,.22) !important;' +
      'transform:scale(.97) !important;border-color:#ffffff !important}' +
    '.back-home.is-pressed{color:#ffffff !important;font-weight:700 !important}';
  document.head.appendChild(st);

  var PRESS_SEL = '.btn-primary, .contact-form button, .back-home';
  var timers = new WeakMap();

  function flash(el) {
    el.classList.add('is-pressed');
    clearTimeout(timers.get(el));
    timers.set(el, setTimeout(function () { el.classList.remove('is-pressed'); }, 1200));
  }

  document.addEventListener('pointerdown', function (e) {
    var el = e.target && e.target.closest ? e.target.closest(PRESS_SEL) : null;
    if (el) flash(el);
  }, true);

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a.btn-primary, a.back-home') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || a.hasAttribute('download')) return;
    e.preventDefault();
    flash(a);
    setTimeout(function () {
      if (href.charAt(0) === '#') {
        var target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        try { history.pushState(null, '', href); } catch (err) {}
      } else {
        window.location.href = href;
      }
    }, 220);
  }, true);
})();

document.querySelectorAll('.fb-icon img').forEach(function (img) {
  img.addEventListener('error', function () {
    var wrap = img.closest('.fb-icon');
    var alt = img.getAttribute('alt') || '?';
    var initials = (alt.replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || '?').toUpperCase();

    var dark = true;
    if (wrap) {
      var bg = getComputedStyle(wrap).backgroundColor;
      var rgb = bg && bg.match(/\d+/g);
      if (rgb && rgb.length >= 3) {
        var lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
        dark = lum > 150;
      }
    }

    var span = document.createElement('span');
    span.textContent = initials;
    span.style.cssText =
      'font-family:var(--font-heading, sans-serif);font-weight:700;' +
      'font-size:.55em;line-height:1;color:' + (dark ? '#12162b' : '#ffffff') + ';';
    img.replaceWith(span);
  }, { once: true });
});

var hbg=document.getElementById('hbg');
var mnav=document.getElementById('mnav');
if(hbg&&mnav){
  hbg.addEventListener('click',function(){
    var isOpen=mnav.classList.toggle('open');
    hbg.classList.toggle('open',isOpen);
    document.body.classList.toggle('menu-open',isOpen);
    hbg.setAttribute('aria-expanded',isOpen?'true':'false');
  });
}
function closeMenu(){
  if(hbg) hbg.classList.remove('open');
  if(mnav) mnav.classList.remove('open');
  document.body.classList.remove('menu-open');
  if(hbg) hbg.setAttribute('aria-expanded','false');
}

var MOBILE_BREAKPOINT = window.matchMedia('(max-width: 960px)');
function handleBreakpointChange(e){
  if(!e.matches) closeMenu();
}
if (MOBILE_BREAKPOINT.addEventListener) {
  MOBILE_BREAKPOINT.addEventListener('change', handleBreakpointChange);
} else if (MOBILE_BREAKPOINT.addListener) {
  MOBILE_BREAKPOINT.addListener(handleBreakpointChange);
}

var sections=document.querySelectorAll('section[id]');
var navLinks=document.querySelectorAll('#nav a:not(.nav-cta)');
var mobileNavLinks=document.querySelectorAll('#mnav a');
var headerEl=document.getElementById('header');
var orbitEl=document.getElementById('photoOrbit');
var sectionCache=[];

function measureSections(){
  var base=window.pageYOffset||document.documentElement.scrollTop||0;
  sectionCache=[];
  Array.prototype.forEach.call(sections,function(s){
    if(s.offsetParent===null&&getComputedStyle(s).position!=='fixed') return;
    var top=s.getBoundingClientRect().top+base;
    sectionCache.push({ id:s.id, top:top });
  });
  sectionCache.sort(function(a,b){ return a.top-b.top; });
}
measureSections();

(function(){
  var lastY=window.scrollY||0;
  var acc=0;
  var queued=false;
  var lastCur=null;

  var scrollEndT;
  function frame(){
    queued=false;
    var y=window.scrollY||0;

    if(COARSE){
      if(!SCROLLING){ SCROLLING=true; if(orbitEl) orbitEl.classList.add('is-scrolling'); }
      clearTimeout(scrollEndT);
      scrollEndT=setTimeout(function(){
        SCROLLING=false;
        if(orbitEl) orbitEl.classList.remove('is-scrolling');
      },160);
    }

    acc+=Math.abs(y-lastY);
    lastY=y;
    if(acc>=(COARSE?120:70)){ acc=0; SFX.scroll(); }

    if(headerEl) headerEl.classList.toggle('scrolled',y>30);

    var cur=sectionCache.length?sectionCache[0].id:'';
    for(var i=0;i<sectionCache.length;i++){
      if(y>=sectionCache[i].top-140) cur=sectionCache[i].id;
    }
    var docH=document.documentElement.scrollHeight;
    if(sectionCache.length&&window.innerHeight+y>=docH-4){
      cur=sectionCache[sectionCache.length-1].id;
    }
    if(cur!==lastCur){
      lastCur=cur;
      navLinks.forEach(function(a){ a.classList.toggle('active',a.getAttribute('href')==='#'+cur); });
      mobileNavLinks.forEach(function(a){ a.classList.toggle('active',a.getAttribute('href')==='#'+cur); });
    }

    for(var j=0;j<SCROLL_FNS.length;j++) SCROLL_FNS[j]();
  }

  window.addEventListener('scroll',function(){
    if(!queued){ queued=true; requestAnimationFrame(frame); }
  },{passive:true});

  window.addEventListener('load',function(){ measureSections(); frame(); });
  var rT;
  window.addEventListener('resize',function(){
    clearTimeout(rT);
    rT=setTimeout(function(){ measureSections(); frame(); },150);
  });
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){ measureSections(); frame(); });
  frame();
})();

var stackTabs = document.getElementById('stackTabs');
if(stackTabs){
  var tabBtns = stackTabs.querySelectorAll('.stack-tab-btn');
  var panels = document.querySelectorAll('.stack-panel');
  stackTabs.addEventListener('click', function(e){
    var btn = e.target.closest('.stack-tab-btn');
    if(!btn) return;
    var target = btn.getAttribute('data-tab');
    tabBtns.forEach(function(b){ b.classList.toggle('active', b===btn); });
    panels.forEach(function(p){ p.classList.toggle('active', p.getAttribute('data-panel')===target); });
  });
}

var obs=new IntersectionObserver(function(entries){
  entries.forEach(function(e,i){
    if(e.isIntersecting){
      setTimeout(function(){ e.target.classList.add('visible'); },i*60);
      obs.unobserve(e.target);
    }
  });
},{threshold:.05,rootMargin:'0px 0px 120px 0px'});
document.querySelectorAll('.reveal').forEach(function(el){ obs.observe(el); });

var MARQUEE_STEPS = [];
var MARQUEE_LAST = null;
var MARQUEE_STARTED = false;

function marqueeLoop(t){
  requestAnimationFrame(marqueeLoop);
  if(MARQUEE_LAST === null) MARQUEE_LAST = t;
  var dt = (t - MARQUEE_LAST) / 1000;
  MARQUEE_LAST = t;
  if(dt > 0.05) dt = 0.05;
  if(document.hidden) return;
  for(var i = 0; i < MARQUEE_STEPS.length; i++) MARQUEE_STEPS[i](dt);
}
marqueeLoop.__keep = true;

function initSwipeMarquee(trackId, loopSeconds, direction){
  direction = direction || 1;
  var track = document.getElementById(trackId);
  var wrap = track ? track.closest('.projects-marquee, .cert-marquee-row') : null;
  if(!track || !wrap) return;

  Array.prototype.slice.call(track.children).forEach(function(k){
    if(k.getAttribute('aria-hidden') === 'true') track.removeChild(k);
  });
  var items = Array.prototype.slice.call(track.children);
  if(!items.length) return;

  var period = 0;
  var pos = 0;
  var speed = 0;
  var lastW = 0;
  var inView = true;

  var dragging = false;
  var moved = false;
  var startX = 0;
  var startPos = 0;
  var curDx = 0;
  var lastSoundDx = 0;
  var activePointerId = null;
  var vel = 0;
  var momentum = false;
  var lastX = 0;
  var lastT = 0;
  var lastRendered = null;
  var wheelUntil = 0;
  var MAX_V = 3500;
  var FRICTION = 3.2;

  function prepImgs(root){
    Array.prototype.forEach.call(root.querySelectorAll('img'), function(im){
      im.decoding = 'async';
      im.loading = 'eager';
      im.draggable = false;
      im.style.webkitUserDrag = 'none';
      im.style.webkitTouchCallout = 'none';
    });
  }
  prepImgs(track);

  function makeClone(it){
    var cl = it.cloneNode(true);
    cl.classList.add('is-clone');
    cl.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(cl.querySelectorAll('img'), function(im){ im.alt = ''; });
    prepImgs(cl);
    return cl;
  }

  function wrapPos(p){
    if(period <= 0) return 0;
    p = p % period;
    if(p < 0) p += period;
    return p;
  }

  function build(){
    Array.prototype.slice.call(track.querySelectorAll('.is-clone')).forEach(function(n){
      track.removeChild(n);
    });
    var probe = makeClone(items[0]);
    track.appendChild(probe);
    var p = probe.offsetLeft - items[0].offsetLeft;
    track.removeChild(probe);
    if(p <= 0) return false;
    period = p;

    var vw = wrap.clientWidth || window.innerWidth;
    var sets = Math.max(2, Math.ceil(1 + vw / period) + 1);
    for(var c = 1; c < sets; c++){
      items.forEach(function(it){ track.appendChild(makeClone(it)); });
    }
    speed = (period / loopSeconds) * direction;
    return true;
  }

  function render(){
    if(lastRendered !== null && Math.abs(pos - lastRendered) < 0.02) return;
    lastRendered = pos;
    track.style.transform = 'translate3d(' + (-pos).toFixed(2) + 'px,0,0)';
  }

  function rebuild(first){
    var frac = (!first && period) ? wrapPos(pos) / period : 0;
    if(!build()) return;
    lastW = wrap.clientWidth;
    pos = frac * period;
    lastRendered = null;
    render();
  }

  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      inView = entries[0].isIntersecting;
    },{ rootMargin:'120px' }).observe(wrap);
  }

  track.style.animation = 'none';
  track.style.userSelect = 'none';
  track.style.webkitUserSelect = 'none';
  track.style.webkitTouchCallout = 'none';
  track.style.willChange = 'transform';
  track.style.backfaceVisibility = 'hidden';
  track.style.touchAction = 'pan-y';
  wrap.style.touchAction = 'pan-y';
  wrap.style.overscrollBehaviorX = 'contain';

  var rT;
  function onResize(){
    clearTimeout(rT);
    rT = setTimeout(function(){
      if(wrap.clientWidth !== lastW) rebuild(false);
    }, 150);
  }

  function step(dt){
    if(!period) return;
    if(!dragging && !inView) return;

    if(dragging){
      if(moved) pos = wrapPos(startPos - curDx);
    } else if(momentum){
      pos = wrapPos(pos + vel * dt);
      vel *= Math.pow(1 / (1 + FRICTION), dt);
      if(Math.abs(vel) < 40){
        momentum = false;
        vel = 0;
      }
    } else if(performance.now() >= wheelUntil){
      pos = wrapPos(pos + speed * dt);
    }
    render();
  }

  function setDragging(on){
    track.classList.toggle('dragging', on);
    document.body.classList.toggle('cert-dragging', on);
    window.CERT_DRAGGING = on;
  }

  function pointerDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    moved = false;
    momentum = false;
    vel = 0;
    curDx = 0;
    startX = e.clientX;
    startPos = pos;
    lastX = e.clientX;
    lastT = performance.now();
    lastSoundDx = 0;
    activePointerId = e.pointerId;
  }

  function pointerMove(e){
    if(!dragging) return;
    var dx = e.clientX - startX;
    if(!moved && Math.abs(dx) > 12){
      moved = true;
      setDragging(true);
      SFX.tick();
      startX = e.clientX;
      startPos = pos;
      lastX = e.clientX;
      lastT = performance.now();
      lastSoundDx = 0;
      dx = 0;
      if(track.setPointerCapture){
        try{ track.setPointerCapture(activePointerId); }catch(err){}
      }
    }
    if(!moved) return;

    curDx = dx;

    var now = performance.now();
    var dtm = now - lastT;
    if(dtm > 0){
      var inst = -(e.clientX - lastX) / dtm * 1000;
      vel = vel * 0.6 + inst * 0.4;
      lastX = e.clientX;
      lastT = now;
    }

    if(Math.abs(dx - lastSoundDx) > 90){
      SFX.tick();
      lastSoundDx = dx;
    }
  }

  function pointerUp(e){
    if(!dragging) return;
    if(e && e.pointerId !== undefined && activePointerId !== null && e.pointerId !== activePointerId) return;
    dragging = false;
    if(moved){
      setDragging(false);
      if(track.releasePointerCapture){
        try{ track.releasePointerCapture(activePointerId); }catch(err){}
      }
      if(performance.now() - lastT > 80) vel = 0;
      vel = Math.max(-MAX_V, Math.min(MAX_V, vel));
      if(Math.abs(vel) > 40) momentum = true;
    }
  }

  wrap.addEventListener('wheel', function(e){
    if(Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    momentum = false;
    vel = 0;
    pos = wrapPos(pos + e.deltaX);
    wheelUntil = performance.now() + 900;
  }, { passive:false });

  track.addEventListener('pointerdown', pointerDown);
  track.addEventListener('pointermove', pointerMove, { passive:true });
  track.addEventListener('lostpointercapture', function(e){
    if(e.target !== track) return;
    pointerUp(e);
  });
  window.addEventListener('pointerup', pointerUp);
  window.addEventListener('pointercancel', pointerUp);
  window.addEventListener('blur', pointerUp);

  track.addEventListener('click', function(e){
    if(moved){ e.preventDefault(); e.stopPropagation(); }
  }, true);

  window.addEventListener('resize', onResize);
  window.addEventListener('load', function(){ rebuild(false); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ rebuild(false); });
  rebuild(true);

  MARQUEE_STEPS.push(step);
  if(!MARQUEE_STARTED){
    MARQUEE_STARTED = true;
    requestAnimationFrame(marqueeLoop);
  }
}

initSwipeMarquee('certTrack', 75, 1);
initSwipeMarquee('certTrack2', 75, -1);

var PAGE_LOADED = Date.now();

function sendMsg(){
  var val=function(id){ var el=document.getElementById(id); return el?el.value.trim():''; };
  var name=val('cf-name'), email=val('cf-email'), subject=val('cf-subject'), msg=val('cf-msg');
  var status=document.getElementById('cf-status');
  var btn=document.getElementById('cf-btn');
  if(!status||!btn) return;

  if(!name||!email||!msg){ status.style.color='#ff6b6b'; status.textContent='Please fill in all required fields.'; return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ status.style.color='#ff6b6b'; status.textContent='Please enter a valid email address.'; return; }

  btn.disabled=true; btn.textContent='Sending...';
  status.style.color='#a4a7b8'; status.textContent='Sending your message\u2026';

  var formData = new URLSearchParams();
  formData.append('name', name);
  formData.append('email', email);
  formData.append('subject', subject || 'New message from Portfolio');
  formData.append('message', msg);
  formData.append('website', val('cf-website'));
  formData.append('elapsed', Date.now() - PAGE_LOADED);

  fetch('https://script.google.com/macros/s/AKfycbzFKLKp7Z-6tA3BH80f1bpkj9ORJrDVIL4dOi7WMWazKDgszjCdHUoMo1_8FNY0eec/exec', { method:'POST', body: formData })
    .then(function(res){ return res.text(); })
    .then(function(txt){
      var data=null;
      try{ data=JSON.parse(txt); }catch(e){}
      if(data && data.ok){
        status.style.color='#22c55e'; status.textContent='Message Sent!';
        ['cf-name','cf-email','cf-subject','cf-msg'].forEach(function(id){
          var el=document.getElementById(id); if(el) el.value='';
        });
      } else if(data && data.error==='rate'){
        status.style.color='#ff6b6b'; status.textContent='Too many messages. Please try again later.';
      } else {
        status.style.color='#ff6b6b'; status.textContent='Failed to send. Please try again.';
      }
    })
    .catch(function(){
      status.style.color='#ff6b6b'; status.textContent='Failed to send. Please try again.';
    })
    .then(function(){
      btn.textContent='SEND MESSAGE'; btn.disabled=false;
    });
}

function isEditable(t){
  return !!(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"], .fb-dialog'));
}
document.addEventListener('copy',function(e){ if(!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('cut',function(e){ if(!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('contextmenu',function(e){ if(!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('keydown',function(e){
  if(e.key==='F12'||(e.ctrlKey&&e.shiftKey&&['i','j'].includes(e.key.toLowerCase()))) e.preventDefault();
  if(isEditable(e.target)) return;
  if((e.ctrlKey||e.metaKey)&&['c','x','u','s','a'].includes(e.key.toLowerCase())) e.preventDefault();
});

(function () {
  var deck = document.getElementById('testiDeck');
  if (!deck) return;

  var cards = Array.prototype.slice.call(deck.querySelectorAll('.testi-card'));
  if (!cards.length) return;

  var dotsWrap = document.getElementById('testiDots');
  if (dotsWrap) dotsWrap.style.display = 'none';

  var SHORT_TEXT = {
    'Josh Aguilera':    'Danmark did a great job on the HealthSync Clinic Management System. It\u2019s simple, organized, and easy to use, with features that are practical for daily clinic tasks.',
    'Julia Sardalla':   'The AI Danmark created for me is easy to use and has a creative design. It helped me with my tasks and improved the quality of my work.',
    'Clark Zablan':     'Danmark is a highly skilled developer and a reliable, great friend who genuinely helped me solve my programming problems when I needed it most.',
    'Shanell Jamandre': 'Danmark gave me a hugeee help in creating the minigame I desired for my activity simulation for practice teaching. It went to success as he resolved the issues in my minigame program.'
  };

  var MAX_CHARS = 170;
  function shorten(t) {
    t = t.replace(/\s+/g, ' ').trim();
    var parts = t.replace(/([.!?])\s+/g, '$1|').split('|');
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var next = (out ? out + ' ' : '') + parts[i];
      if (i > 0 && next.length > MAX_CHARS) break;
      out = next;
    }
    return out;
  }

  cards.forEach(function (c) {
    if (c.querySelector('.testi-head')) return;
    var top = c.querySelector('.testi-card-top');
    var footer = c.querySelector('.testi-footer');
    var text = c.querySelector('.testi-text');
    var quote = top && top.querySelector('.testi-quote-icon');
    var rating = top && top.querySelector('.testi-rating');
    var avatar = footer && footer.querySelector('.testi-avatar');
    var name = footer && footer.querySelector('.testi-name');

    var personName = name ? name.textContent.trim() : '';

    var head = document.createElement('div');
    head.className = 'testi-head';
    if (avatar) head.appendChild(avatar);
    if (name) head.appendChild(name);
    if (rating) head.appendChild(rating);

    if (text) {
      text.textContent = SHORT_TEXT[personName] || shorten(text.textContent);
    }

    c.innerHTML = '';
    c.appendChild(head);
    if (quote) c.appendChild(quote);
    if (text) c.appendChild(text);
  });

  var n = cards.length;
  var active = 0;

  function isMobile() {
    return window.matchMedia('(max-width:700px)').matches;
  }

  function sizeDeck() {
    var max = 0;
    cards.forEach(function (c) { c.style.height = 'auto'; });
    cards.forEach(function (c) { max = Math.max(max, c.offsetHeight); });
    cards.forEach(function (c) { c.style.height = max + 'px'; });
    var extra = isMobile() ? 2 * 46 + 24 : 3 * 26 + 30;
    deck.style.height = (max + extra) + 'px';
  }

  function render() {
    var half = Math.floor(n / 2);
    var maxShown = Math.max(3, half);
    cards.forEach(function (c, i) {
      var o = ((i - active + n + half) % n) - half;
      var r = (i - active + n) % n;
      c.style.setProperty('--o', o);
      c.style.setProperty('--a', Math.abs(o));
      c.style.setProperty('--r', r);
      c.classList.toggle('testi-active', i === active);
      c.classList.toggle('testi-far', r > 2);
      c.classList.toggle('testi-out', Math.abs(o) > maxShown);
    });
  }

  function goTo(i) {
    var next = (i + n) % n;
    if (next !== active) SFX.shuffle();
    active = next;
    render();
  }

  cards.forEach(function (card, i) {
    card.addEventListener('click', function () {
      if (i !== active) goTo(i);
    });
  });

  var sx = null, sy = null;
  deck.addEventListener('touchstart', function (e) {
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
  }, { passive: true });
  deck.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    var dy = e.changedTouches[0].clientY - sy;
    sx = sy = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      goTo(active + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  var lastW = window.innerWidth;
  var resizeT;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(resizeT);
    resizeT = setTimeout(sizeDeck, 120);
  });
  window.addEventListener('load', sizeDeck);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeDeck);

  sizeDeck();
  render();
})();

function computeTipShift(box){
  var tip = box.querySelector('.tech-tip');
  if(!tip) return;
  var margin = 12;

  box.classList.remove('tip-flip');
  box.style.setProperty('--tip-shift','0px');

  var boxRect = box.getBoundingClientRect();

  var tipHeight = tip.offsetHeight;
  var spaceAbove = boxRect.top;
  if (spaceAbove < tipHeight + 14 + 20) {
    box.classList.add('tip-flip');
  }

  var tipWidth = tip.offsetWidth;
  var vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
  var centerX = boxRect.left + boxRect.width / 2;
  var tipLeft = centerX - tipWidth / 2;
  var tipRight = centerX + tipWidth / 2;

  var shift = 0;
  if (tipLeft < margin) {
    shift = margin - tipLeft;
  } else if (tipRight > vw - margin) {
    shift = (vw - margin) - tipRight;
  }
  box.style.setProperty('--tip-shift', shift + 'px');
}

document.querySelectorAll('.tech-icon-box').forEach(function(box){
  box.addEventListener('mouseenter', function(){ computeTipShift(box); });
  box.addEventListener('touchstart', function(){ computeTipShift(box); }, { passive:true });
  box.addEventListener('focus', function(){ computeTipShift(box); }, true);
});

function adjustAllTechTips(){
  document.querySelectorAll('.tech-icon-box').forEach(computeTipShift);
}
(function(){
  var lastW = window.innerWidth;
  var t;
  function later(){
    clearTimeout(t);
    t = setTimeout(adjustAllTechTips, 200);
  }
  window.addEventListener('load', adjustAllTechTips);
  window.addEventListener('resize', function(){
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    later();
  });
  window.addEventListener('orientationchange', later);
})();

(function () {
  function fixTextNode(node) {
    var text = node.nodeValue;
    if (text.indexOf('-') === -1) return;
    var parts = text.split(/(\S+-\S+)/g);
    var frag = document.createDocumentFragment();
    parts.forEach(function (part, i) {
      if (i % 2 === 1) {
        var span = document.createElement('span');
        span.style.whiteSpace = 'nowrap';
        span.textContent = part;
        frag.appendChild(span);
      } else if (part) {
        frag.appendChild(document.createTextNode(part));
      }
    });
    node.parentNode.replaceChild(frag, node);
  }

  function fix(el) {
    if (el.getAttribute('data-nohyphen') === '1') return;
    var nodes = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; });
    nodes.forEach(fixTextNode);
    el.setAttribute('data-nohyphen', '1');
  }

  var HIGHLIGHTS = ['web based capstone system'];

  function highlight(el) {
    HIGHLIGHTS.forEach(function (phrase) {
      var lower = phrase.toLowerCase();
      var nodes = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; });
      nodes.forEach(function (node) {
        var idx = node.nodeValue.toLowerCase().indexOf(lower);
        if (idx === -1) return;
        var text = node.nodeValue;
        var span = document.createElement('span');
        span.className = 'hl-white';
        span.style.color = '#ffffff';
        span.style.fontWeight = '700';
        span.textContent = text.substr(idx, phrase.length);
        var frag = document.createDocumentFragment();
        if (idx > 0) frag.appendChild(document.createTextNode(text.slice(0, idx)));
        frag.appendChild(span);
        if (idx + phrase.length < text.length) frag.appendChild(document.createTextNode(text.slice(idx + phrase.length)));
        node.parentNode.replaceChild(frag, node);
      });
    });
  }

  function run() {
    document.querySelectorAll('.project-card-desc').forEach(function (el) {
      highlight(el);
      fix(el);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();

(function(){
  var overlay=document.createElement('div');
  overlay.className='cert-viewer';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-hidden','true');
  overlay.innerHTML='<button type="button" class="cert-viewer-close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button><figure class="cert-viewer-figure"><img class="cert-viewer-img" alt=""/><figcaption class="cert-viewer-caption"></figcaption></figure>';
  document.body.appendChild(overlay);

  var img=overlay.querySelector('.cert-viewer-img');
  var cap=overlay.querySelector('.cert-viewer-caption');
  var closeBtn=overlay.querySelector('.cert-viewer-close');
  var down=false;
  var moved=false;
  var startX=0;
  var startY=0;

  function openViewer(item){
    var thumb=item.querySelector('img');
    if(!thumb)return;
    var title=item.querySelector('h4');
    var source=item.querySelector('p');
    var text=[];
    if(title)text.push(title.textContent.trim());
    if(source)text.push(source.textContent.trim());
    var nextSrc=thumb.currentSrc||thumb.src;
    clearTimeout(clearT);
    img.style.transition='none';
    img.style.opacity='0';
    img.onload=function(){
      img.style.transition='opacity .2s ease';
      img.style.opacity='1';
    };
    img.onerror=function(){
      img.style.transition='opacity .2s ease';
      img.style.opacity='1';
    };
    img.removeAttribute('src');
    img.alt=title?title.textContent.trim():'Certificate';
    cap.textContent=text.join(' - ');
    img.src=nextSrc;
    if(img.complete&&img.naturalWidth>0){
      img.style.transition='opacity .2s ease';
      img.style.opacity='1';
    }
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden','false');
    document.body.classList.add('cert-open');
  }

  var clearT;
  function closeViewer(){
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden','true');
    document.body.classList.remove('cert-open');
    clearTimeout(clearT);
    clearT=setTimeout(function(){
      if(overlay.classList.contains('open'))return;
      img.style.opacity='0';
      img.removeAttribute('src');
      cap.textContent='';
    },300);
  }

  document.addEventListener('pointerdown',function(e){
    down=true;
    moved=false;
    startX=e.clientX;
    startY=e.clientY;
  },true);

  document.addEventListener('pointermove',function(e){
    if(!down||moved)return;
    if(Math.abs(e.clientX-startX)>6||Math.abs(e.clientY-startY)>6)moved=true;
  },true);

  document.addEventListener('pointerup',function(){down=false},true);
  document.addEventListener('pointercancel',function(){down=false;moved=true},true);

  document.addEventListener('click',function(e){
    if(overlay.classList.contains('open'))return;
    var item=e.target.closest('.cert-item');
    if(!item)return;
    if(moved){moved=false;return}
    openViewer(item);
  });

  closeBtn.addEventListener('click',closeViewer);

  overlay.addEventListener('click',function(e){
    if(e.target===overlay||e.target.classList.contains('cert-viewer-figure'))closeViewer();
  });

  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&overlay.classList.contains('open'))closeViewer();
  });
})();

(function () {
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (reduce || !('IntersectionObserver' in window)) return;

  var st = document.createElement('style');
  st.textContent = [
    '.reveal{',
      'opacity:0;',
      'transform:translateY(42px) scale(.94);',
      'filter:blur(6px) brightness(.75);',
      'transition:opacity 1.1s cubic-bezier(.16,1,.3,1),transform 1.1s cubic-bezier(.16,1,.3,1),filter 1.1s ease;',
      'will-change:opacity,transform,filter',
    '}',
    '.reveal.visible{',
      'opacity:1;',
      'transform:none;',
      'filter:none;',
      'will-change:auto',
    '}'
  ].join('');
  document.head.appendChild(st);

  try {
    if (window.obs && typeof window.obs.disconnect === 'function') window.obs.disconnect();
  } catch (e) {}

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      e.target.classList.toggle('visible', e.isIntersecting);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
})();

(function () {
  if (!window.matchMedia('(hover: hover)').matches) return;
  var root = document.documentElement;
  var raf = 0, x = 0, y = 0;
  document.addEventListener('pointermove', function (e) {
    if (window.CERT_DRAGGING) return;
    x = e.clientX;
    y = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      root.style.setProperty('--mx', x + 'px');
      root.style.setProperty('--my', y + 'px');
    });
  }, { passive: true });
})();

(function () {
  var lock = null;
  var links = document.querySelectorAll('#nav a, #mnav a');
  var secs = Array.prototype.slice.call(document.querySelectorAll('section[id]'));

  function paint(id) {
    links.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + id);
    });
  }

  function current() {
    var y = window.scrollY || 0;
    var list = secs.filter(function (s) { return s.offsetParent !== null; });
    var cur = list.length ? list[0].id : '';
    list.forEach(function (s) {
      if (y >= s.getBoundingClientRect().top + y - 140) cur = s.id;
    });
    if (list.length && window.innerHeight + y >= document.documentElement.scrollHeight - 4) {
      cur = list[list.length - 1].id;
    }
    return cur;
  }

  links.forEach(function (a) {
    a.addEventListener('click', function () {
      var h = a.getAttribute('href');
      if (h && h.charAt(0) === '#') {
        lock = h.slice(1);
        paint(lock);
      }
    });
  });

  ['wheel', 'touchstart', 'keydown'].forEach(function (evt) {
    window.addEventListener(evt, function () {
      lock = null;
    }, { passive: true });
  });

  SCROLL_FNS.push(function () {
    paint(lock || current());
  });
})();

(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var style = document.createElement('style');
  style.textContent =
    'html body .reveal:not(.visible){transform:perspective(1200px) rotateX(16deg) translateY(60px)}';
  document.head.appendChild(style);

  if (!fine) return;

  var current = null;
  function reset() {
    if (current) current.style.removeProperty('transform');
    current = null;
  }
  document.addEventListener('pointermove', function (e) {
    var card = e.target.closest
      ? e.target.closest('.project-card, .testi-card, .cert-item')
      : null;
    if (card !== current) reset();
    if (!card || window.CERT_DRAGGING) return;
    current = card;
    var r = card.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - 0.5;
    var y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty('transform',
      'perspective(800px) rotateY(' + (x * 10) + 'deg) rotateX(' + (-y * 10) + 'deg)',
      'important');
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', reset);
})();

;(function () {
  var style = document.createElement('style');
  style.textContent =
    '#progress3d{position:fixed;top:0;left:0;width:100%;height:3px;background:#fff;transform-origin:0 50%;transform:scaleX(0);z-index:2000;pointer-events:none}';
  document.head.appendChild(style);

  var bar = document.createElement('div');
  bar.id = 'progress3d';
  document.body.appendChild(bar);

  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();

(function () {
  var root = document.documentElement;
  var timer;
  window.addEventListener('scroll', function () {
    if (!root.classList.contains('is-scrolling')) root.classList.add('is-scrolling');
    clearTimeout(timer);
    timer = setTimeout(function () {
      root.classList.remove('is-scrolling');
    }, 140);
  }, { passive: true });
})();

(function () {
  var el = document.getElementById('hxTime');
  if (!el) return;
  function tick() {
    el.textContent = new Date().toLocaleTimeString('en-US', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      minute: '2-digit'
    });
  }
  tick();
  setInterval(tick, 30000);
})();

;(function () {
  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var SIZE = 520, HALF = SIZE / 2, CELL = 48, TILE = SIZE + CELL;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  var fx = document.createElement('div');
  fx.id = 'glowFx';
  fx.setAttribute('aria-hidden', 'true');

  var canvas = document.createElement('canvas');
  canvas.width = SIZE * dpr;
  canvas.height = SIZE * dpr;
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;display:block';
  fx.appendChild(canvas);
  document.body.appendChild(fx);
  var ctx = canvas.getContext('2d');

  var tile = document.createElement('canvas');
  tile.width = TILE * dpr;
  tile.height = TILE * dpr;
  var tctx = tile.getContext('2d');
  tctx.fillStyle = 'rgba(255,255,255,.32)';
  for (var i = 0; i <= TILE; i += CELL) {
    tctx.fillRect(i * dpr, 0, dpr, TILE * dpr);
    tctx.fillRect(0, i * dpr, TILE * dpr, dpr);
  }

  var mask = document.createElement('canvas');
  mask.width = SIZE * dpr;
  mask.height = SIZE * dpr;
  var mctx = mask.getContext('2d');
  var grad = mctx.createRadialGradient(HALF * dpr, HALF * dpr, 0, HALF * dpr, HALF * dpr, HALF * dpr);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  mctx.fillStyle = grad;
  mctx.fillRect(0, 0, mask.width, mask.height);

  var tx = 0, ty = 0, cx = 0, cy = 0;
  var raf = 0, last = 0, shown = false, hideT = 0;

  function paint() {
    var ox = Math.round(cx - HALF);
    var oy = Math.round(cy - HALF);
    var gx = ((ox % CELL) + CELL) % CELL;
    var gy = ((oy % CELL) + CELL) % CELL;
    fx.style.transform = 'translate3d(' + ox + 'px,' + oy + 'px,0)';
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(tile, gx * dpr, gy * dpr, SIZE * dpr, SIZE * dpr, 0, 0, SIZE * dpr, SIZE * dpr);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
  }

  function frame(now) {
    raf = 0;
    var dt = Math.min(now - last, 50);
    last = now;
    var k = reduce ? 1 : 1 - Math.exp(-dt / 55);
    cx += (tx - cx) * k;
    cy += (ty - cy) * k;
    var settled = Math.abs(tx - cx) < 0.2 && Math.abs(ty - cy) < 0.2;
    if (settled) { cx = tx; cy = ty; }
    paint();
    if (!settled) raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function show() {
    if (shown) return;
    shown = true;
    fx.style.opacity = '1';
  }

  function hide() {
    shown = false;
    fx.style.opacity = '0';
  }

  function pulse() {
    if (reduce || !canvas.animate) return;
    canvas.animate(
      [
        { transform: 'scale(.82)', opacity: .55 },
        { transform: 'scale(1)', opacity: 1 }
      ],
      { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' }
    );
  }

  function setTarget(e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!shown) {
      cx = tx;
      cy = ty;
      show();
      paint();
    }
    kick();
  }

  window.addEventListener('pointermove', function (e) {
    if (window.CERT_DRAGGING) return;
    if (e.pointerType === 'touch' && !shown) return;
    setTarget(e);
  }, { passive: true });

  window.addEventListener('pointerdown', function (e) {
    if (window.CERT_DRAGGING) return;
    clearTimeout(hideT);
    setTarget(e);
    pulse();
  }, { passive: true });

  function release(e) {
    if (e.pointerType !== 'touch') return;
    clearTimeout(hideT);
    hideT = setTimeout(hide, 450);
  }

  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
})();

;(function () {
  var seen = false;
  try { seen = sessionStorage.getItem('welcome_seen') === '1'; } catch (e) {}
  if (seen) return;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function manilaDate() {
    return new Date(Date.now() + 8 * 3600000);
  }

  var hr = manilaDate().getUTCHours();
  try {
    var parsed = parseInt(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', hour12: false }), 10);
    if (!isNaN(parsed)) hr = parsed % 24;
  } catch (e) {}
  var greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';

  function manilaTime() {
    try {
      return new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', second: '2-digit' });
    } catch (e) {
      var d = manilaDate();
      var h = d.getUTCHours();
      var p = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return h + ':' + ('0' + d.getUTCMinutes()).slice(-2) + ':' + ('0' + d.getUTCSeconds()).slice(-2) + ' ' + p;
    }
  }

  var CODE = [
    '// ' + greet + ', visitor',
    'const dan = {',
    '  focus: "web apps + AI",',
    '  fuel: "coffee",',
    '  bugs: 0,',
    '  coding: true,',
    '};',
    'dan.build("your idea");'
  ];

  var OUT = [
    { cls: 'dw-say', text: "> Idea received. Let's build it." },
    { cls: 'dw-ok', text: '\u2713 portfolio ready' }
  ];

  var css =
    '#devWelcome{position:fixed;inset:0;z-index:5000;color:#fff;font-family:"JetBrains Mono",monospace;overflow:hidden;-webkit-user-select:none;user-select:none}' +
    '#devWelcome .dw-panel{position:absolute;left:0;right:0;height:50.6%;background-color:#000;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:48px 48px;transition:transform 1.05s cubic-bezier(.76,0,.24,1);will-change:transform}' +
    '#devWelcome .dw-top{top:0;background-position:center bottom}' +
    '#devWelcome .dw-bot{bottom:0;background-position:center top}' +
    '#devWelcome .dw-ui{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;padding:clamp(1rem,3vw,2.2rem);transition:opacity .35s ease}' +
    '#devWelcome .dw-ui.out{opacity:0}' +
    '#devWelcome .dw-bar{display:flex;align-items:center;justify-content:space-between;gap:1rem;font-size:.74rem;letter-spacing:.04em;color:#a4a7b8}' +
    '#devWelcome .dw-bar b{color:#fff;font-weight:700}' +
    '#devWelcome .dw-clock{color:#fff;font-variant-numeric:tabular-nums}' +
    '#devWelcome .dw-mid{flex:1;display:flex;align-items:center;justify-content:center}' +
    '#devWelcome .dw-card{position:relative;width:min(430px,100%);background:rgba(0,0,0,.92);border:1px solid rgba(255,255,255,.3);box-shadow:0 30px 80px -20px rgba(0,0,0,.95)}' +
    '#devWelcome .dw-card::before,#devWelcome .dw-card::after{content:"";position:absolute;width:12px;height:12px;border:1px solid #fff}' +
    '#devWelcome .dw-card::before{top:-1px;left:-1px;border-right:0;border-bottom:0}' +
    '#devWelcome .dw-card::after{bottom:-1px;right:-1px;border-left:0;border-top:0}' +
    '#devWelcome .dw-tabs{display:flex;align-items:stretch;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.2);font-size:.68rem;color:#70748a}' +
    '#devWelcome .dw-tab{display:flex;align-items:center;gap:.5rem;padding:.6rem .9rem;color:#fff;border-right:1px solid rgba(255,255,255,.2);border-bottom:2px solid #fff;margin-bottom:-1px;background:rgba(255,255,255,.04)}' +
    '#devWelcome .dw-tab i{display:block;width:7px;height:7px;background:#ffc53d}' +
    '#devWelcome .dw-meta{display:flex;align-items:center;padding:0 .9rem;letter-spacing:.1em}' +
    '#devWelcome .dw-code{padding:.85rem .9rem .35rem 0;font-size:.78rem;line-height:1.65}' +
    '#devWelcome .dw-line{display:flex;white-space:pre;min-height:1.65em}' +
    '#devWelcome .dw-ln{flex:0 0 2.5rem;padding-right:.85rem;text-align:right;color:#4a4d5c;font-variant-numeric:tabular-nums}' +
    '#devWelcome .dw-line.is-cur .dw-ln{color:#fff}' +
    '#devWelcome .dw-txt{min-width:0;overflow:hidden}' +
    '#devWelcome .t-c{color:#70748a}#devWelcome .t-k{color:#a4a7b8}#devWelcome .t-s{color:#22c55e}#devWelcome .t-p{color:#ffffff}#devWelcome .t-f{color:#ffffff;font-weight:700}#devWelcome .t-b{color:#ffc53d}' +
    '#devWelcome .dw-caret{display:inline-block;width:.55em;height:1.05em;margin-left:1px;vertical-align:-.2em;background:#fff;animation:dwBlink 1s steps(1) infinite}' +
    '#devWelcome .dw-out{padding:.15rem .9rem .6rem 3.35rem;font-size:.76rem;line-height:1.65;min-height:calc(3.3em + .75rem)}' +
    '#devWelcome .dw-out div{opacity:0;transform:translateY(4px);transition:opacity .35s ease,transform .35s ease}' +
    '#devWelcome .dw-out div.show{opacity:1;transform:none}' +
    '#devWelcome .dw-say{color:#d6d9e4}' +
    '#devWelcome .dw-ok{color:#22c55e;font-weight:700}' +
    '#devWelcome .dw-enter-wrap{display:flex;align-items:center;flex-wrap:wrap;gap:.8rem;padding:0 .9rem .85rem 3.35rem;opacity:0;transform:translateY(6px);transition:opacity .5s ease,transform .5s cubic-bezier(.16,1,.3,1);pointer-events:none}' +
    '#devWelcome .dw-card.dw-ready .dw-enter-wrap{opacity:1;transform:none;pointer-events:auto}' +
    '#devWelcome .dw-enter{background:#fff;color:#000;border:0;font-family:"JetBrains Mono",monospace;font-weight:700;font-size:.78rem;padding:.65rem 1.1rem;cursor:pointer;transition:transform .2s ease}' +
    '#devWelcome .dw-enter:hover{transform:translateY(-2px)}' +
    '#devWelcome .dw-hint{font-size:.66rem;color:#70748a}' +
    '#devWelcome .dw-status{border-top:1px solid rgba(255,255,255,.2);padding:.65rem .9rem .75rem}' +
    '#devWelcome .dw-track{height:2px;background:rgba(255,255,255,.16)}' +
    '#devWelcome .dw-fill{height:100%;background:#fff;transform:scaleX(0);transform-origin:left center;box-shadow:0 0 12px rgba(255,255,255,.7)}' +
    '#devWelcome .dw-stat{display:flex;justify-content:space-between;gap:1rem;margin-top:.6rem;font-size:.66rem;letter-spacing:.1em;color:#a4a7b8;font-variant-numeric:tabular-nums}' +
    '#devWelcome .dw-flare{position:absolute;left:0;top:50%;width:100%;height:2px;background:#fff;z-index:3;opacity:0;transform:translateY(-50%) scaleX(0);box-shadow:0 0 28px 4px rgba(255,255,255,.75);transition:transform .38s cubic-bezier(.16,1,.3,1),opacity .2s ease}' +
    '#devWelcome .dw-flare.on{opacity:1;transform:translateY(-50%) scaleX(1)}' +
    '#devWelcome.open .dw-top{transform:translateY(-101%)}' +
    '#devWelcome.open .dw-bot{transform:translateY(101%)}' +
    '#devWelcome.open .dw-flare{opacity:0;transition:opacity .35s .12s ease}' +
    '@keyframes dwBlink{50%{opacity:0}}' +
    '@media(hover:none){#devWelcome .dw-hint{display:none}}' +
    '@media(max-width:600px){#devWelcome .dw-bar{font-size:.64rem}#devWelcome .dw-code{font-size:.7rem}#devWelcome .dw-ln{flex-basis:2.1rem;padding-right:.65rem}#devWelcome .dw-out{font-size:.7rem;padding-left:2.8rem}#devWelcome .dw-enter-wrap{padding-left:2.8rem}#devWelcome .dw-stat{font-size:.62rem}}' +
    '@media(prefers-reduced-motion:reduce){#devWelcome .dw-panel,#devWelcome .dw-flare{transition:none}#devWelcome .dw-caret{animation:none}}';

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var root = document.createElement('div');
  root.id = 'devWelcome';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Welcome');
  root.innerHTML =
    '<div class="dw-panel dw-top"></div>' +
    '<div class="dw-panel dw-bot"></div>' +
    '<div class="dw-ui">' +
      '<div class="dw-bar"><span><b>Dan.Dev</b> / portfolio</span><span class="dw-clock"></span></div>' +
      '<div class="dw-mid">' +
        '<div class="dw-card">' +
          '<div class="dw-tabs"><span class="dw-tab"><i></i>hello.js</span><span class="dw-meta">JAVASCRIPT</span></div>' +
          '<div class="dw-code"></div>' +
          '<div class="dw-out"></div>' +
          '<div class="dw-enter-wrap"><button type="button" class="dw-enter">&#9654; run portfolio()</button><span class="dw-hint">or press Enter</span></div>' +
          '<div class="dw-status"><div class="dw-track"><div class="dw-fill"></div></div><div class="dw-stat"><span class="dw-num">000%</span><span class="dw-pos">Ln 1, Col 1</span></div></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="dw-flare"></div>';
  document.body.appendChild(root);
  document.documentElement.style.overflow = 'hidden';

  function q(sel) { return root.querySelector(sel); }

  var ui = q('.dw-ui');
  var card = q('.dw-card');
  var codeEl = q('.dw-code');
  var outEl = q('.dw-out');
  var clock = q('.dw-clock');
  var flare = q('.dw-flare');
  var fill = q('.dw-fill');
  var num = q('.dw-num');
  var posEl = q('.dw-pos');
  var enterBtn = q('.dw-enter');

  var leaving = false;
  var ready = false;
  var timers = [];
  var rows = [];
  var txts = [];
  var typed = 0;
  var TOTAL = CODE.join('').length;

  function later(fn, ms) {
    var id = setTimeout(fn, reduce ? 0 : ms);
    timers.push(id);
    return id;
  }

  function setProgress(p) {
    p = Math.max(0, Math.min(1, p));
    fill.style.transform = 'scaleX(' + p + ')';
    num.textContent = ('00' + Math.round(p * 100)).slice(-3) + '%';
  }

  function tickClock() {
    clock.textContent = manilaTime() + ' PHT';
  }
  tickClock();
  var clockTimer = setInterval(tickClock, 1000);

  CODE.forEach(function (_, i) {
    var row = document.createElement('div');
    row.className = 'dw-line';
    var ln = document.createElement('span');
    ln.className = 'dw-ln';
    ln.textContent = i + 1;
    var tx = document.createElement('span');
    tx.className = 'dw-txt';
    row.appendChild(ln);
    row.appendChild(tx);
    codeEl.appendChild(row);
    rows.push(row);
    txts.push(tx);
  });

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function paint(s) {
    return esc(s).replace(
      /(\/\/.*$)|("[^"]*"?)|\b(const|true|false)\b|\b(\d+)\b|\b([A-Za-z_]\w*)(?=\s*:)|\b([A-Za-z_]\w*)(?=\()/g,
      function (m, c, str, kw, nm, prop) {
        if (c) return '<span class="t-c">' + m + '</span>';
        if (str) return '<span class="t-s">' + m + '</span>';
        if (kw) return '<span class="' + (m === 'const' ? 't-k' : 't-b') + '">' + m + '</span>';
        if (nm) return '<span class="t-b">' + m + '</span>';
        if (prop) return '<span class="t-p">' + m + '</span>';
        return '<span class="t-f">' + m + '</span>';
      }
    );
  }

  function typeLine(i, done) {
    var text = CODE[i];
    var tx = txts[i];
    var n = 0;
    rows.forEach(function (r) { r.classList.remove('is-cur'); });
    rows[i].classList.add('is-cur');

    if (reduce) {
      typed += text.length;
      tx.innerHTML = paint(text);
      setProgress(typed / TOTAL * 0.9);
      posEl.textContent = 'Ln ' + (i + 1) + ', Col ' + (text.length + 1);
      done();
      return;
    }

    function step() {
      if (leaving) return;
      n++;
      typed++;
      tx.innerHTML = paint(text.slice(0, n)) + '<span class="dw-caret"></span>';
      setProgress(typed / TOTAL * 0.9);
      posEl.textContent = 'Ln ' + (i + 1) + ', Col ' + (n + 1);
      if (n < text.length) {
        later(step, 16 + Math.random() * 26);
      } else {
        tx.innerHTML = paint(text);
        done();
      }
    }
    step();
  }

  function finish() {
    if (leaving) return;
    setProgress(1);
    card.classList.add('dw-ready');
    ready = true;
    try { enterBtn.focus({ preventScroll: true }); } catch (e) {}
  }

  function showOut(k) {
    if (leaving) return;
    if (k >= OUT.length) { later(finish, 250); return; }
    var d = document.createElement('div');
    d.className = OUT[k].cls;
    d.textContent = OUT[k].text;
    outEl.appendChild(d);
    later(function () { d.classList.add('show'); }, 30);
    setProgress(0.9 + (k + 1) / OUT.length * 0.08);
    later(function () { showOut(k + 1); }, 380);
  }

  function runLine(i) {
    if (leaving) return;
    if (i >= CODE.length) {
      rows.forEach(function (r) { r.classList.remove('is-cur'); });
      later(function () { showOut(0); }, 220);
      return;
    }
    typeLine(i, function () {
      later(function () { runLine(i + 1); }, 140);
    });
  }

  function remove() {
    timers.forEach(function (t) { clearTimeout(t); });
    clearInterval(clockTimer);
    document.removeEventListener('keydown', onKey, true);
    if (root.parentNode) root.parentNode.removeChild(root);
    if (st.parentNode) st.parentNode.removeChild(st);
    document.documentElement.style.overflow = '';
  }

  function leave() {
    if (leaving || !ready) return;
    leaving = true;
    try { sessionStorage.setItem('welcome_seen', '1'); } catch (e) {}
    try { if (window.SFX) window.SFX.click(); } catch (e) {}
    if (reduce) {
      root.style.transition = 'opacity .3s ease';
      root.style.opacity = '0';
      setTimeout(remove, 320);
      return;
    }
    ui.classList.add('out');
    setTimeout(function () { flare.classList.add('on'); }, 360);
    setTimeout(function () { root.classList.add('open'); }, 700);
    setTimeout(remove, 1900);
  }

  function onKey(e) {
    if ((e.key === 'Enter' || e.key === ' ') && ready) {
      e.preventDefault();
      leave();
    }
  }

  enterBtn.addEventListener('click', leave);
  document.addEventListener('keydown', onKey, true);

  later(function () { runLine(0); }, 500);
})();

;(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var wrap = document.querySelector('#photoStage .photo-wrap');
  if (!wrap) return;
  var raf = 0, x = 0, y = 0;

  window.addEventListener('pointermove', function (e) {
    x = e.clientX;
    y = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var r = wrap.getBoundingClientRect();
      wrap.style.setProperty('--px', (x - r.left) + 'px');
      wrap.style.setProperty('--py', (y - r.top) + 'px');
      wrap.classList.add('spot-on');
    });
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', function () {
    wrap.classList.remove('spot-on');
  });
})();

;(function () {
  var section = document.getElementById('projects');
  var old = section && section.querySelector('.projects-marquee');
  if (!old) return;

  var TAGS = [
    ['PHP', 'MySQL', 'JavaScript'],
    ['Node.js', 'AI'],
    ['Node.js', 'Tailwind CSS'],
    ['Node.js', 'GitHub Actions', 'Supabase']
  ];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var projects = Array.prototype.map.call(
    old.querySelectorAll('.project-card:not([aria-hidden="true"])'),
    function (c, i) {
      var img = c.querySelector('img');
      var link = c.querySelector('.project-link-icon');
      return {
        title: c.querySelector('.project-card-title').textContent.trim(),
        desc: c.querySelector('.project-card-desc').textContent.trim(),
        src: img.getAttribute('src'),
        alt: img.alt,
        url: link && !link.classList.contains('project-link-locked') ? link.href : '',
        tags: TAGS[i] || []
      };
    }
  );

  function picture(p) {
    var img = el('img');
    img.src = p.src;
    img.alt = p.alt;
    img.draggable = false;
    return img;
  }

  function tagList(p) {
    var box = el('div', 'pc-tags');
    p.tags.forEach(function (t) { box.appendChild(el('span', '', t)); });
    return box;
  }

  function button(cls, text, label) {
    var b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    return b;
  }

  var dialog = el('dialog', 'pc-dialog');
  document.body.appendChild(dialog);
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) dialog.close();
  });

  function openDetails(p) {
    dialog.textContent = '';
    dialog.setAttribute('aria-label', p.title);
    var close = button('pc-close', '×', 'Close');
    close.onclick = function () { dialog.close(); };
    var body = el('div', 'pc-body');
    body.appendChild(el('h3', '', p.title));
    body.appendChild(el('p', '', p.desc));
    body.appendChild(tagList(p));
    if (p.url) {
      var a = el('a', 'pc-live', 'View live site');
      a.href = p.url;
      a.target = '_blank';
      a.rel = 'noopener';
      body.appendChild(a);
    } else {
      body.appendChild(el('span', 'pc-private', 'Private system, not publicly accessible.'));
    }
    dialog.appendChild(close);
    dialog.appendChild(picture(p));
    dialog.appendChild(body);
    dialog.showModal();
  }

  var root = el('div', 'pc');
  var head = el('div', 'pc-head');
  head.appendChild(el('h2', '', 'Selected Works'));
  var git = el('a', 'pc-git');
  git.href = 'https://github.com/DanmarkDev';
  git.target = '_blank';
  git.rel = 'noopener';
  git.innerHTML = '<svg viewBox="0 0 496 512" aria-hidden="true"><use href="#i-gh"/></svg>More on GitHub';
  head.appendChild(git);

  var rail = el('div', 'pc-rail');
  rail.tabIndex = 0;
  rail.setAttribute('aria-label', 'Projects, use left and right arrow keys');

  var cards = projects.map(function (p) {
    var card = el('article', 'pc-card');
    var body = el('div', 'pc-body');
    var more = button('pc-more', 'View details', 'View details of ' + p.title);
    more.onclick = function () { openDetails(p); };
    body.appendChild(el('h3', '', p.title));
    body.appendChild(el('p', 'pc-desc', p.desc));
    body.appendChild(tagList(p));
    body.appendChild(more);
    card.appendChild(picture(p));
    card.appendChild(body);
    rail.appendChild(card);
    return card;
  });

  var nav = el('div', 'pc-nav');
  var prev = button('pc-arrow', '‹', 'Previous project');
  var next = button('pc-arrow', '›', 'Next project');
  var dotBox = el('div', 'pc-dots');
  var dots = projects.map(function (p, i) {
    var d = button('', '', 'Show ' + p.title);
    d.onclick = function () { goTo(i); };
    dotBox.appendChild(d);
    return d;
  });
  nav.appendChild(prev);
  nav.appendChild(dotBox);
  nav.appendChild(next);

  root.appendChild(head);
  root.appendChild(rail);
  root.appendChild(nav);

  var oldHead = section.querySelector(':scope > .container');
  if (oldHead) oldHead.remove();
  old.replaceWith(root);

  var active = 0;

  function center(card) {
    return card.offsetLeft + card.offsetWidth / 2 - rail.clientWidth / 2;
  }

  function goTo(i, instant) {
    i = Math.max(0, Math.min(cards.length - 1, i));
    rail.scrollTo({ left: center(cards[i]), behavior: instant || reduce ? 'instant' : 'smooth' });
  }

  function update() {
    var step = cards[0].offsetWidth + parseFloat(getComputedStyle(rail).columnGap || 0);
    var best = Infinity;
    cards.forEach(function (c, i) {
      var offset = (center(c) - rail.scrollLeft) / step;
      c.style.setProperty('--ry', Math.max(-22, Math.min(22, -offset * 14)) + 'deg');
      if (Math.abs(offset) < best) { best = Math.abs(offset); active = i; }
    });
    dots.forEach(function (d, i) { d.setAttribute('aria-current', i === active); });
    prev.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  prev.onclick = function () { goTo(active - 1); };
  next.onclick = function () { goTo(active + 1); };
  rail.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
  rail.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
  });

  var down = false, moved = false, startX = 0, startLeft = 0;
  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    moved = false;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (Math.abs(dx) > 8) { moved = true; rail.classList.add('drag'); }
    if (moved) rail.scrollLeft = startLeft - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    down = false;
    if (!moved) return;
    update();
    rail.classList.remove('drag');
    goTo(active);
  });
  rail.addEventListener('click', function (e) {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);

  function start() {
    goTo(window.innerWidth > 960 ? 1 : 0, true);
    update();
  }
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    goTo(active, true);
    update();
  });
  window.addEventListener('load', function () {
    start();
    window.dispatchEvent(new Event('resize'));
  });
  start();
})();

;(function () {
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.pc-more')) return;
    var dialog = document.querySelector('.pc-dialog[open]');
    if (!dialog || !document.querySelector('.pm-overlay')) return;

    var img = dialog.querySelector('img');
    var live = dialog.querySelector('.pc-live');
    var card = document.createElement('div');
    card.className = 'project-card';
    card.hidden = true;
    card.innerHTML =
      '<div class="project-img-wrap"><img alt=""></div>' +
      '<h3 class="project-card-title"></h3>' +
      '<p class="project-card-desc"></p>' +
      '<a class="project-link-icon"></a>';

    var shot = card.querySelector('img');
    var link = card.querySelector('a');
    shot.setAttribute('src', img.getAttribute('src'));
    shot.alt = img.alt;
    card.querySelector('h3').textContent = dialog.querySelector('h3').textContent;
    card.querySelector('p').textContent = dialog.querySelector('p').textContent;
    link.setAttribute('href', live ? live.href : '#');
    if (!live) link.classList.add('project-link-locked');

    dialog.close();
    document.body.appendChild(card);
    card.click();
    card.remove();
  });
})();

;(function () {
  var section = document.getElementById('testimonials');
  var old = section && section.querySelector('.testimonial-deck-wrap');
  if (!old) return;

  var ROLES = {
    'Josh Aguilera': 'Capstone Panelist',
    'Julia Sardalla': 'Friend · Julia AI user',
    'Clark Zablan': 'Classmate',
    'Shanell Jamandre': 'Classmate'
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var root = el('div', 'ts');
  var rail = el('div', 'ts-rail');
  var dotBox = el('div', 'ts-dots');
  rail.tabIndex = 0;
  rail.setAttribute('aria-label', 'Testimonials, use left and right arrow keys');

  var cards = Array.prototype.map.call(old.querySelectorAll('.testi-card'), function (c) {
    var name = c.querySelector('.testi-name').textContent.trim();
    var score = parseInt(c.querySelector('.testi-rating').textContent, 10) || 10;
    var card = el('article', 'ts-card');
    var head = el('div', 'ts-head');
    var who = el('div');
    var stars = el('div', 'ts-stars', '★★★★★'.slice(0, Math.round(score / 2)));
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', 'Rated ' + score + ' out of 10');
    who.appendChild(el('h3', 'ts-name', name));
    who.appendChild(el('p', 'ts-role', ROLES[name] || ''));
    head.appendChild(el('span', 'ts-avatar', name.charAt(0)));
    head.appendChild(who);
    card.appendChild(head);
    card.appendChild(stars);
    card.appendChild(el('p', 'ts-text', '“' + c.querySelector('.testi-text').textContent.trim() + '”'));
    rail.appendChild(card);
    return card;
  });

  root.appendChild(rail);
  root.appendChild(dotBox);
  old.replaceWith(root);

  var eyebrow = section.querySelector('.sec-eyebrow');
  if (eyebrow) eyebrow.textContent = 'What people say';

  function step() {
    return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : rail.clientWidth;
  }

  function max() {
    return rail.scrollWidth - rail.clientWidth;
  }

  function current() {
    if (rail.scrollLeft >= max() - 2) return dotBox.children.length - 1;
    return Math.round(rail.scrollLeft / step());
  }

  function goTo(i) {
    i = Math.max(0, Math.min(dotBox.children.length - 1, i));
    var left = i === dotBox.children.length - 1 ? max() : i * step();
    rail.scrollTo({ left: left, behavior: 'smooth' });
  }

  function paint() {
    var now = current();
    Array.prototype.forEach.call(dotBox.children, function (d, i) {
      d.setAttribute('aria-current', i === now);
    });
  }

  function build() {
    var count = max() > 4 ? Math.round(max() / step()) + 1 : 1;
    dotBox.textContent = '';
    dotBox.hidden = count < 2;
    for (var i = 0; i < count; i++) {
      var d = el('button');
      d.type = 'button';
      d.setAttribute('aria-label', 'Testimonials page ' + (i + 1));
      d.onclick = goTo.bind(null, i);
      dotBox.appendChild(d);
    }
    paint();
  }

  rail.addEventListener('scroll', paint, { passive: true });
  rail.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current() - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current() + 1); }
  });

  var down = false, startX = 0, startLeft = 0;
  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
    rail.classList.add('drag');
  });
  window.addEventListener('pointermove', function (e) {
    if (down) rail.scrollLeft = startLeft - (e.clientX - startX);
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    down = false;
    var i = current();
    rail.classList.remove('drag');
    goTo(i);
  });

  window.addEventListener('resize', build);
  window.addEventListener('load', build);
  build();
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  var arrows = document.querySelectorAll('.pc-arrow');
  if (!rail || arrows.length < 2) return;

  var stage = document.createElement('div');
  stage.className = 'pc-stage';
  rail.parentNode.insertBefore(stage, rail);
  stage.appendChild(rail);
  arrows[0].classList.add('pc-prev');
  arrows[1].classList.add('pc-next');
  stage.appendChild(arrows[0]);
  stage.appendChild(arrows[1]);

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && rail.contains(e.target)) e.stopPropagation();
  }, true);
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  if (!rail) return;

  var nav = document.querySelector('.pc-nav');
  if (nav) nav.remove();
  document.querySelectorAll('.pc-arrow').forEach(function (a) { a.remove(); });

  function reset() { rail.scrollLeft = 0; }
  reset();
  window.addEventListener('load', function () { setTimeout(reset, 0); });
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  if (!rail) return;

  var down = false, moved = false, startX = 0, startLeft = 0;

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !rail.contains(e.target)) return;
    down = true;
    moved = false;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
  }, true);

  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      rail.classList.add('drag');
    }
    if (moved) rail.scrollLeft = startLeft - dx;
  });

  function end() {
    if (!down) return;
    down = false;
    rail.classList.remove('drag');
  }
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  rail.addEventListener('click', function (e) {
    if (moved) {
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }
  }, true);
})();
