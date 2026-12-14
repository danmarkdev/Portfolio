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
  var ring = document.getElementById('orbitRing');
  if (!ring) return;

  ring.querySelectorAll('.orbit-dot').forEach(function (el) {
    el.parentNode.removeChild(el);
  });

  var cfg = [
    { a: 20,  ring: 3, s: 8 },
    { a: 75,  ring: 1, s: 7 },
    { a: 130, ring: 2, s: 8 },
    { a: 190, ring: 3, s: 9 },
    { a: 245, ring: 1, s: 7 },
    { a: 300, ring: 2, s: 8 },
    { a: 345, ring: 1, s: 7 }
  ];

  var dots = cfg.map(function (c) {
    var el = document.createElement('div');
    el.style.cssText =
      'position:absolute;top:50%;left:50%;border-radius:50%;pointer-events:none;z-index:0;' +
      'width:' + c.s + 'px;height:' + c.s + 'px;' +
      'margin:' + (-c.s / 2) + 'px 0 0 ' + (-c.s / 2) + 'px;' +
      'background:rgba(255,255,255,.75);box-shadow:0 0 8px 1px rgba(255,255,255,.25);';
    ring.insertBefore(el, ring.firstChild);
    return { el: el, c: c };
  });

  function place() {
    var cs = getComputedStyle(ring);
    var radii = {
      1: parseFloat(cs.getPropertyValue('--r1')) || 180,
      2: parseFloat(cs.getPropertyValue('--r2')) || 220,
      3: parseFloat(cs.getPropertyValue('--r3')) || 260
    };
    dots.forEach(function (d) {
      var rad = d.c.a * Math.PI / 180;
      var r = radii[d.c.ring];
      d.el.style.transform =
        'translate(' + (Math.cos(rad) * r) + 'px,' + (Math.sin(rad) * r) + 'px)';
    });
  }
  place();
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    place();
  });
})();

(function () {
  var orbit = document.getElementById('photoOrbit');
  if (!orbit || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (entries) {
    orbit.classList.toggle('is-offscreen', !entries[0].isIntersecting);
  }, { rootMargin: '60px' }).observe(orbit);
})();

(function () {
  var orbit = document.getElementById('photoOrbit');
  if (!orbit) return;

  var st = document.createElement('style');
  st.textContent =
    '#photoOrbit:hover:not(.is-offscreen):not(.is-scrolling) .orbit-item,' +
    '#photoOrbit:hover:not(.is-offscreen):not(.is-scrolling) .orbit-counter,' +
    '#photoOrbit.has-active:not(.is-offscreen):not(.is-scrolling) .orbit-item,' +
    '#photoOrbit.has-active:not(.is-offscreen):not(.is-scrolling) .orbit-counter{' +
      'animation-play-state:running}' +
    '#photoOrbit .orbit-item.is-active,' +
    '#photoOrbit .orbit-item.is-active .orbit-counter{' +
      'animation-play-state:paused !important}' +
    '#photoOrbit .orbit-counter{touch-action:manipulation}';
  document.head.appendChild(st);

  var items = Array.prototype.slice.call(orbit.querySelectorAll('.orbit-item'));
  var active = null;
  var activePointerId = null;
  var lastDown = 0;

  items.forEach(function (it) {
    var counter = it.querySelector('.orbit-counter');
    var badge = it.querySelector('.stack-badge');
    var icon = badge && badge.querySelector('.fb-icon');
    if (!counter || !icon) return;
    var tip = document.createElement('div');
    tip.className = 'orbit-tip';
    tip.setAttribute('role', 'tooltip');
    tip.appendChild(icon.cloneNode(true));
    var nm = document.createElement('span');
    nm.className = 'orbit-tip-name';
    nm.textContent = it.getAttribute('data-name') || '';
    tip.appendChild(nm);
    counter.appendChild(tip);

    badge.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle(it, null);
      }
    });
  });

  function place(it) {
    var counter = it.querySelector('.orbit-counter');
    var tip = it.querySelector('.orbit-tip');
    if (!counter || !tip) return;
    it.classList.remove('tip-flip');
    tip.style.setProperty('--tip-shift', '0px');
    var r = counter.getBoundingClientRect();
    if (r.top < tip.offsetHeight + 14 + 90) it.classList.add('tip-flip');
    var vw = document.documentElement.clientWidth;
    var cx = r.left + r.width / 2, tw = tip.offsetWidth, m = 10, shift = 0;
    if (cx - tw / 2 < m) shift = m - (cx - tw / 2);
    else if (cx + tw / 2 > vw - m) shift = (vw - m) - (cx + tw / 2);
    tip.style.setProperty('--tip-shift', shift + 'px');
  }

  function closeTip() {
    if (active) active.classList.remove('is-active');
    active = null;
    activePointerId = null;
  }

  function openTip(it, pointerId) {
    closeTip();
    active = it;
    activePointerId = pointerId;
    it.classList.add('is-active');
    place(it);
  }

  function toggle(it, pointerId) {
    if (it === active) closeTip(); else openTip(it, pointerId);
  }

  function itemFrom(e) {
    var it = e.target && e.target.closest ? e.target.closest('.orbit-item') : null;
    return (it && items.indexOf(it) !== -1) ? it : null;
  }

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var it = itemFrom(e);
    if (!it) { closeTip(); return; }
    lastDown = Date.now();
    toggle(it, e.pointerId);
  }, { passive: true });

  document.addEventListener('pointercancel', function (e) {
    if (active && e.pointerId === activePointerId) closeTip();
  }, { passive: true });

  document.addEventListener('click', function (e) {
    if (Date.now() - lastDown < 600) return;
    var it = itemFrom(e);
    if (!it) { closeTip(); return; }
    toggle(it, null);
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeTip(); });
  window.addEventListener('resize', function () { if (active) place(active); });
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
    'html body .reveal:not(.visible){transform:perspective(1200px) rotateX(16deg) translateY(60px)}' +
    '#globe3d{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}' +
    '#photoOrbit{transition:transform .25s ease-out}';
  document.head.appendChild(style);

  var hero = document.getElementById('about');
  var orbit = document.getElementById('photoOrbit');
  var mx = 0, my = 0;

  if (hero && orbit) {
    var canvas = document.createElement('canvas');
    canvas.id = 'globe3d';
    canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.firstChild);
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, cx = 0, cy = 0, R = 0, angle = 0, visible = true;

    var N = 0;
    var points = [];
    for (var i = 0; i < N; i++) {
      var y = 1 - (i / (N - 1)) * 2;
      var r = Math.sqrt(1 - y * y);
      var t = i * Math.PI * (3 - Math.sqrt(5));
      points.push([Math.cos(t) * r, y, Math.sin(t) * r]);
    }

    var resize = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var h = hero.getBoundingClientRect();
      var o = orbit.getBoundingClientRect();
      W = h.width;
      H = h.height;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = o.left - h.left + o.width / 2;
      cy = o.top - h.top + o.height / 2;
      R = o.width * 0.42;
    };
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('load', resize);

    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(hero);

    var draw = function () {
      requestAnimationFrame(draw);
      if (!visible) return;
      angle += 0.0025;
      var a = angle + mx * 0.8;
      var b = 0.35 + my * 0.5;
      var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (var i = 0; i < points.length; i++) {
        var p = points[i];
        var x = p[0] * ca - p[2] * sa;
        var z = p[0] * sa + p[2] * ca;
        var y2 = p[1] * cb - z * sb;
        var z2 = p[1] * sb + z * cb;
        var s = 3 / (3 + z2);
        ctx.globalAlpha = 0.12 + (1 - z2) * 0.25;
        ctx.beginPath();
        ctx.arc(cx + x * R * s, cy + y2 * R * s, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    draw();
  }

  if (!fine) return;

  window.addEventListener('pointermove', function (e) {
    mx = e.clientX / window.innerWidth - 0.5;
    my = e.clientY / window.innerHeight - 0.5;
    if (orbit) {
      orbit.style.transform =
        'perspective(900px) rotateY(' + (mx * 18) + 'deg) rotateX(' + (-my * 18) + 'deg)';
    }
  }, { passive: true });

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
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var style = document.createElement('style');
  style.textContent =
    '#progress3d{position:fixed;top:0;left:0;width:100%;height:3px;background:#fff;transform-origin:0 50%;transform:scaleX(0);z-index:2000;pointer-events:none}' +
    '.ribbons{position:relative;height:170px;overflow:hidden;z-index:1}' +
    '.ribbon{position:absolute;top:58px;left:-5%;width:110%;padding:14px 0;white-space:nowrap;overflow:hidden;font:700 1.2rem var(--font-heading)}' +
    '.ribbon-white{background:#fff;color:#000;transform:rotate(-3deg)}' +
    '.ribbon-black{background:#000;color:#fff;border-top:1px solid #fff;border-bottom:1px solid #fff;transform:rotate(3deg)}' +
    '.ribbon span{display:inline-block}' +
    '.hero-name .word{display:inline-block;white-space:nowrap}' +
    '.hero-name .letter{display:inline-block;transform-origin:50% 100%}';
  document.head.appendChild(style);

  var bar = document.createElement('div');
  bar.id = 'progress3d';
  document.body.appendChild(bar);
  
  var tracks = [];
  var hero = document.getElementById('about');
  if (hero) {
    var box = document.createElement('div');
    box.className = 'ribbons';
    box.setAttribute('aria-hidden', 'true');
    [
      ['ribbon-black', 'Web apps ✦ AI systems ✦ Full-stack ✦ UI design ✦ Deployment ✦ '],
      ['ribbon-white', 'JavaScript ✦ React ✦ Node.js ✦ PHP ✦ Laravel ✦ MySQL ✦ Supabase ✦ Java ✦ C# ✦ ']
    ].forEach(function (item) {
      var strip = document.createElement('div');
      strip.className = 'ribbon ' + item[0];
      var text = document.createElement('span');
      text.textContent = item[1].repeat(6);
      strip.appendChild(text);
      box.appendChild(strip);
      tracks.push(text);
    });
    hero.parentNode.insertBefore(box, hero.nextSibling);
  }

  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    if (reduce) return;
    tracks.forEach(function (t, i) {
      var move = (y * 0.3) % 600;
      t.style.transform = 'translateX(' + (i ? -move : move - 600) + 'px)';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  var name = document.querySelector('.hero-name');
  if (!name || reduce || !name.animate) return;
  var full = name.textContent.trim();
  name.setAttribute('aria-label', full);
  name.textContent = '';
  var count = 0;
  full.split(' ').forEach(function (w, i) {
    if (i) name.appendChild(document.createTextNode(' '));
    var word = document.createElement('span');
    word.className = 'word';
    word.setAttribute('aria-hidden', 'true');
    Array.from(w).forEach(function (ch) {
      var letter = document.createElement('span');
      letter.className = 'letter';
      letter.textContent = ch;
      word.appendChild(letter);
      letter.animate(
        [
          { opacity: 0, transform: 'perspective(600px) translateY(100%) rotateX(-90deg)' },
          { opacity: 1, transform: 'perspective(600px) translateY(0) rotateX(0deg)' }
        ],
        { duration: 800, delay: 150 + count++ * 55, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }
      );
    });
    name.appendChild(word);
  });
})();

;(function () {
  var ribbons = document.querySelector('.ribbons');
  if (ribbons) ribbons.remove();
})();

(function () {
  var wrap = document.querySelector('#photoOrbit .photo-wrap');
  if (!wrap) return;

  var SRC = 'danmark (1).png';
  var COARSE = false;
  var REDUCE = false;
  try {
    COARSE = window.matchMedia('(pointer: coarse)').matches;
    REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  var COLS = COARSE ? 84 : 120;
  var RADIUS = COARSE ? 60 : 85;
  var FORCE = COARSE ? 26 : 36;

  var style = document.createElement('style');
  style.textContent =
    '.photo-wrap.portrait-on{background:transparent !important;border:0 !important;box-shadow:none !important;overflow:visible !important;border-radius:0 !important}' +
    '.photo-wrap.portrait-on > img{display:none !important}' +
    '.photo-wrap.portrait-on > canvas.portrait-canvas{position:absolute;left:-12%;top:-12%;width:124%;height:124%;display:block;pointer-events:none}';
  document.head.appendChild(style);

  var src = new Image();
  var canvas = null;
  var ctx = null;
  var dots = [];
  var ends = [];
  var W = 0, H = 0, left = 0, top = 0, pw = 0, ph = 0, cell = 0;
  var mouse = { x: -9999, y: -9999 };
  var startTime = 0;
  var visible = true;
  var running = false;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  function build() {
    var cols = COLS;
    var rows = Math.max(1, Math.round(cols * src.naturalHeight / src.naturalWidth));
    var off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    var o = off.getContext('2d', { willReadFrequently: true });
    o.imageSmoothingEnabled = true;
    o.imageSmoothingQuality = 'high';
    o.drawImage(src, 0, 0, cols, rows);
    var data = o.getImageData(0, 0, cols, rows).data;

    var hist = new Array(256);
    for (var h = 0; h < 256; h++) hist[h] = 0;
    var opaque = 0;
    var total = cols * rows;
    for (var k = 0; k < total; k++) {
      var p = k * 4;
      if (data[p + 3] < 128) continue;
      opaque++;
      var l = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
      hist[l]++;
    }
    if (!opaque || opaque / total > 0.97) return false;

    var lo = 0, hi = 255, acc = 0;
    for (var a = 0; a < 256; a++) {
      acc += hist[a];
      if (acc >= opaque * 0.02) { lo = a; break; }
    }
    acc = 0;
    for (var z = 255; z >= 0; z--) {
      acc += hist[z];
      if (acc >= opaque * 0.02) { hi = z; break; }
    }
    var span = Math.max(1, hi - lo);

    dots = [];
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var i = (y * cols + x) * 4;
        if (data[i + 3] < 128) continue;
        var lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        var b = Math.pow(clamp((lum - lo) / span, 0, 1), 1.1);
        dots.push({
          u: (x + 0.5) / cols,
          v: (y + 0.5) / rows,
          b: b,
          bk: Math.min(3, Math.floor(b * 4)),
          ox: (Math.random() - 0.5) * 700,
          oy: (Math.random() - 0.5) * 700,
          seed: Math.random() * 6.2832,
          mx: 0,
          my: 0
        });
      }
    }
    dots.sort(function (p1, p2) { return p1.bk - p2.bk; });
    return true;
  }

  function layout() {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var aspect = src.naturalWidth / src.naturalHeight;
    ph = H;
    pw = ph * aspect;
    if (pw > W) {
      pw = W;
      ph = pw / aspect;
    }
    left = (W - pw) / 2;
    top = (H - ph) / 2;
    cell = pw / COLS;
  }

  var ALPHAS = [0.35, 0.55, 0.78, 1];

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden || !W) return;

    ctx.clearRect(0, 0, W, H);
    var elapsed = now - startTime;
    var currentBk = -1;
    var open = false;

    for (var n = 0; n < dots.length; n++) {
      var d = dots[n];
      var e = REDUCE ? 1 : ease(clamp((elapsed - (d.seed / 6.2832) * 700) / 1500, 0, 1));
      var tx = left + d.u * pw;
      var ty = top + d.v * ph;
      var fx = REDUCE ? 0 : Math.sin(now * 0.0012 + d.seed) * 0.6;
      var fy = REDUCE ? 0 : Math.cos(now * 0.0011 + d.seed) * 0.6;
      var px = tx + d.ox * (1 - e) + fx;
      var py = ty + d.oy * (1 - e) + fy;

      var tmx = 0, tmy = 0;
      var dx = px - mouse.x;
      var dy = py - mouse.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < RADIUS && dist > 0.001) {
        var push = (1 - dist / RADIUS) * FORCE;
        tmx = dx / dist * push;
        tmy = dy / dist * push;
      }
      d.mx += (tmx - d.mx) * 0.14;
      d.my += (tmy - d.my) * 0.14;

      var r = cell * 0.5 * (0.2 + 0.9 * d.b);
      if (r < 0.2 || e <= 0.01) continue;

      if (d.bk !== currentBk) {
        if (open) ctx.fill();
        currentBk = d.bk;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = ALPHAS[currentBk];
        ctx.beginPath();
        open = true;
      }
      var cx = px + d.mx;
      var cy = py + d.my;
      ctx.moveTo(cx + r, cy);
      ctx.arc(cx, cy, r, 0, 6.2832);
    }
    if (open) ctx.fill();
    ctx.globalAlpha = 1;
  }

  function setMouse(e) {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (W / rect.width);
    mouse.y = (e.clientY - rect.top) * (H / rect.height);
  }

  function clearMouse() {
    mouse.x = -9999;
    mouse.y = -9999;
  }

  function start() {
    if (!build()) return;

    canvas = document.createElement('canvas');
    canvas.className = 'portrait-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Danmark Rosalejos');
    ctx = canvas.getContext('2d');
    wrap.classList.add('portrait-on');
    wrap.appendChild(canvas);

    layout();
    startTime = performance.now();

    window.addEventListener('pointermove', setMouse, { passive: true });
    window.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') clearMouse();
    }, { passive: true });
    window.addEventListener('pointercancel', clearMouse, { passive: true });
    document.documentElement.addEventListener('pointerleave', clearMouse);
    window.addEventListener('blur', clearMouse);

    if ('ResizeObserver' in window) {
      new ResizeObserver(layout).observe(canvas);
    } else {
      window.addEventListener('resize', layout);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var was = visible;
        visible = entries[0].isIntersecting;
        if (visible && !was) startTime = performance.now() - 1700;
      }, { rootMargin: '80px' }).observe(wrap);
    }

    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }

  src.onload = start;
  src.src = SRC;
})();

(function () {
  var st = document.createElement('style');
  st.textContent =
    '.photo-wrap.portrait-on > canvas.portrait-canvas{' +
      'left:-35% !important;top:-22% !important;' +
      'width:170% !important;height:152% !important}' +
    '@media(hover:hover) and (pointer:fine){' +
      '.photo-wrap.portrait-on > canvas.portrait-canvas{' +
        'filter:drop-shadow(0 0 .6px rgba(255,255,255,.9)) drop-shadow(0 0 1.4px rgba(255,255,255,.45)) !important}' +
    '}';
  document.head.appendChild(st);
})();

;(function () {
  var wrap = document.querySelector('#photoOrbit .photo-wrap');
  if (!wrap) return;

  var SRC = 'me.png';
  var COARSE = false, REDUCE = false;
  try {
    COARSE = window.matchMedia('(pointer: coarse)').matches;
    REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  var COLS = COARSE ? 110 : 190;
  var RADIUS = COARSE ? 60 : 85;
  var FORCE = COARSE ? 26 : 36;
  var ALPHAS = [0.5, 0.7, 0.88, 1];
  var INTRO = 2400;

  var st = document.createElement('style');
  st.textContent =
    'canvas.portrait-canvas.portrait-old{display:none !important}' +
    '.photo-wrap.portrait-on > canvas.portrait-canvas.portrait-hd{filter:none !important}';
  document.head.appendChild(st);

  var img = new Image();
  var canvas = null, ctx = null;
  var N = 0, U, V, B, OX, OY, SEED, MX, MY;
  var buckets = [[], [], [], []];
  var W = 0, H = 0, left = 0, top = 0, pw = 0, ph = 0, cell = 0;
  var mouse = { x: -9999, y: -9999 };
  var startTime = 0, lastActive = 0, visible = true, dirty = true;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  function hideOld() {
    Array.prototype.forEach.call(
      wrap.querySelectorAll('canvas.portrait-canvas:not(.portrait-hd)'),
      function (c) { c.classList.add('portrait-old'); }
    );
  }

  function build() {
    var cols = COLS;
    var rows = Math.max(1, Math.round(cols * img.naturalHeight / img.naturalWidth));
    var off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    var o = off.getContext('2d', { willReadFrequently: true });
    o.imageSmoothingEnabled = true;
    o.imageSmoothingQuality = 'high';
    o.drawImage(img, 0, 0, cols, rows);
    var data = o.getImageData(0, 0, cols, rows).data;

    var hist = new Array(256);
    for (var h = 0; h < 256; h++) hist[h] = 0;
    var opaque = 0, total = cols * rows;
    for (var k = 0; k < total; k++) {
      var p = k * 4;
      if (data[p + 3] < 128) continue;
      opaque++;
      hist[Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2])]++;
    }
    if (!opaque || opaque / total > 0.97) return false;

    var lo = 0, hi = 255, acc = 0;
    for (var a = 0; a < 256; a++) { acc += hist[a]; if (acc >= opaque * 0.02) { lo = a; break; } }
    acc = 0;
    for (var z = 255; z >= 0; z--) { acc += hist[z]; if (acc >= opaque * 0.02) { hi = z; break; } }
    var span = Math.max(1, hi - lo);

    var u = [], v = [], b = [], ox = [], oy = [], sd = [];
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var i = (y * cols + x) * 4;
        if (data[i + 3] < 128) continue;
        var lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        var bb = Math.pow(clamp((lum - lo) / span, 0, 1), 1.1);
        u.push((x + 0.5) / cols);
        v.push((y + 0.5) / rows);
        b.push(bb);
        ox.push((Math.random() - 0.5) * 700);
        oy.push((Math.random() - 0.5) * 700);
        sd.push(Math.random() * 6.2832);
        buckets[Math.min(3, Math.floor(bb * 4))].push(u.length - 1);
      }
    }
    N = u.length;
    U = Float32Array.from(u); V = Float32Array.from(v); B = Float32Array.from(b);
    OX = Float32Array.from(ox); OY = Float32Array.from(oy); SEED = Float32Array.from(sd);
    MX = new Float32Array(N); MY = new Float32Array(N);
    return true;
  }

  function layout() {
    if (!canvas) return;
    var dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var aspect = img.naturalWidth / img.naturalHeight;
    ph = H;
    pw = ph * aspect;
    if (pw > W) { pw = W; ph = pw / aspect; }
    left = (W - pw) / 2;
    top = (H - ph) / 2;
    cell = pw / COLS;
    dirty = true;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden || !W) return;

    var elapsed = now - startTime;
    var intro = !REDUCE && elapsed < INTRO;
    var active = intro || (now - lastActive < 800);
    if (!active && !dirty) return;
    dirty = false;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';

    for (var k = 0; k < 4; k++) {
      var list = buckets[k];
      if (!list.length) continue;
      ctx.globalAlpha = ALPHAS[k];
      ctx.beginPath();
      for (var n = 0; n < list.length; n++) {
        var i = list[n];
        var px = left + U[i] * pw;
        var py = top + V[i] * ph;

        if (intro) {
          var e = ease(clamp((elapsed - (SEED[i] / 6.2832) * 700) / 1500, 0, 1));
          if (e <= 0.01) continue;
          px += OX[i] * (1 - e);
          py += OY[i] * (1 - e);
        }

        var tx = 0, ty = 0;
        var dx = px - mouse.x, dy = py - mouse.y;
        if (dx < RADIUS && dx > -RADIUS && dy < RADIUS && dy > -RADIUS) {
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < RADIUS && dist > 0.001) {
            var push = (1 - dist / RADIUS) * FORCE;
            tx = dx / dist * push;
            ty = dy / dist * push;
          }
        }
        MX[i] += (tx - MX[i]) * 0.14;
        MY[i] += (ty - MY[i]) * 0.14;

        var r = cell * 0.62 * (0.3 + 0.8 * B[i]);
        if (r < 0.15) continue;
        var cx = px + MX[i], cy = py + MY[i];
        ctx.moveTo(cx + r, cy);
        ctx.arc(cx, cy, r, 0, 6.2832);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function setMouse(e) {
    if (!canvas || !W) return;
    var rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (W / rect.width);
    mouse.y = (e.clientY - rect.top) * (H / rect.height);
    if (mouse.x > -RADIUS && mouse.x < W + RADIUS && mouse.y > -RADIUS && mouse.y < H + RADIUS) {
      lastActive = performance.now();
    }
  }
  function clearMouse() { mouse.x = -9999; mouse.y = -9999; lastActive = performance.now(); }

  function start() {
    canvas = document.createElement('canvas');
    canvas.className = 'portrait-canvas portrait-hd';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Danmark Rosalejos');
    ctx = canvas.getContext('2d');
    wrap.classList.add('portrait-on');
    wrap.appendChild(canvas);
    hideOld();

    new MutationObserver(hideOld).observe(wrap, { childList: true });

    layout();
    startTime = performance.now();

    window.addEventListener('pointermove', setMouse, { passive: true });
    window.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') clearMouse();
    }, { passive: true });
    window.addEventListener('pointercancel', clearMouse, { passive: true });
    document.documentElement.addEventListener('pointerleave', clearMouse);
    window.addEventListener('blur', clearMouse);

    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(canvas);
    else window.addEventListener('resize', layout);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var was = visible;
        visible = entries[0].isIntersecting;
        if (visible && !was) { startTime = performance.now() - 1700; dirty = true; }
      }, { rootMargin: '80px' }).observe(wrap);
    }

    requestAnimationFrame(frame);
  }

  img.onload = function () { if (build()) start(); };
  img.src = SRC;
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
  var wrap = document.querySelector('#photoOrbit .photo-wrap');
  if (!wrap) return;

  var SRC = 'danmarkk.png';
  var COARSE = false, REDUCE = false;
  try {
    COARSE = window.matchMedia('(pointer: coarse)').matches;
    REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  var COLS = COARSE ? 110 : 190;
  var RADIUS = COARSE ? 60 : 85;
  var FORCE = COARSE ? 26 : 36;
  var ALPHAS = [0.5, 0.7, 0.88, 1];
  var INTRO = 2400;

  var st = document.createElement('style');
  st.textContent =
    '.photo-wrap.portrait-on{background:transparent !important;border:0 !important;box-shadow:none !important;overflow:visible !important;border-radius:0 !important}' +
    '.photo-wrap.portrait-on > canvas.portrait-canvas{position:absolute;display:block;pointer-events:none}' +
    '.photo-wrap canvas.portrait-canvas:not(.portrait-new){display:none !important}';
  document.head.appendChild(st);

  var img = new Image();
  var canvas = null, ctx = null;
  var N = 0, U, V, B, OX, OY, SEED, MX, MY;
  var buckets = [[], [], [], []];
  var W = 0, H = 0, left = 0, top = 0, pw = 0, ph = 0, cell = 0;
  var mouse = { x: -9999, y: -9999 };
  var startTime = 0, lastActive = 0, visible = true, dirty = true;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  function build() {
    var cols = COLS;
    var rows = Math.max(1, Math.round(cols * img.naturalHeight / img.naturalWidth));
    var off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    var o = off.getContext('2d', { willReadFrequently: true });
    o.imageSmoothingEnabled = true;
    o.imageSmoothingQuality = 'high';
    o.drawImage(img, 0, 0, cols, rows);
    var data = o.getImageData(0, 0, cols, rows).data;

    var hist = new Array(256);
    for (var h = 0; h < 256; h++) hist[h] = 0;
    var opaque = 0, total = cols * rows;
    for (var k = 0; k < total; k++) {
      var p = k * 4;
      if (data[p + 3] < 128) continue;
      opaque++;
      hist[Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2])]++;
    }
    if (!opaque || opaque / total > 0.97) return false;

    var lo = 0, hi = 255, acc = 0;
    for (var a = 0; a < 256; a++) { acc += hist[a]; if (acc >= opaque * 0.02) { lo = a; break; } }
    acc = 0;
    for (var z = 255; z >= 0; z--) { acc += hist[z]; if (acc >= opaque * 0.02) { hi = z; break; } }
    var span = Math.max(1, hi - lo);

    var u = [], v = [], b = [], ox = [], oy = [], sd = [];
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var i = (y * cols + x) * 4;
        if (data[i + 3] < 128) continue;
        var lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        var bb = Math.pow(clamp((lum - lo) / span, 0, 1), 1.1);
        u.push((x + 0.5) / cols);
        v.push((y + 0.5) / rows);
        b.push(bb);
        ox.push((Math.random() - 0.5) * 700);
        oy.push((Math.random() - 0.5) * 700);
        sd.push(Math.random() * 6.2832);
        buckets[Math.min(3, Math.floor(bb * 4))].push(u.length - 1);
      }
    }
    N = u.length;
    U = Float32Array.from(u); V = Float32Array.from(v); B = Float32Array.from(b);
    OX = Float32Array.from(ox); OY = Float32Array.from(oy); SEED = Float32Array.from(sd);
    MX = new Float32Array(N); MY = new Float32Array(N);
    return true;
  }

  function layout() {
    if (!canvas) return;
    var dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var aspect = img.naturalWidth / img.naturalHeight;
    ph = H;
    pw = ph * aspect;
    if (pw > W) { pw = W; ph = pw / aspect; }
    left = (W - pw) / 2;
    top = (H - ph) / 2;
    cell = pw / COLS;
    dirty = true;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden || !W) return;

    var elapsed = now - startTime;
    var intro = !REDUCE && elapsed < INTRO;
    var active = intro || (now - lastActive < 800);
    if (!active && !dirty) return;
    dirty = false;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';

    for (var k = 0; k < 4; k++) {
      var list = buckets[k];
      if (!list.length) continue;
      ctx.globalAlpha = ALPHAS[k];
      ctx.beginPath();
      for (var n = 0; n < list.length; n++) {
        var i = list[n];
        var px = left + U[i] * pw;
        var py = top + V[i] * ph;

        if (intro) {
          var e = ease(clamp((elapsed - (SEED[i] / 6.2832) * 700) / 1500, 0, 1));
          if (e <= 0.01) continue;
          px += OX[i] * (1 - e);
          py += OY[i] * (1 - e);
        }

        var tx = 0, ty = 0;
        var dx = px - mouse.x, dy = py - mouse.y;
        if (dx < RADIUS && dx > -RADIUS && dy < RADIUS && dy > -RADIUS) {
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < RADIUS && dist > 0.001) {
            var push = (1 - dist / RADIUS) * FORCE;
            tx = dx / dist * push;
            ty = dy / dist * push;
          }
        }
        MX[i] += (tx - MX[i]) * 0.14;
        MY[i] += (ty - MY[i]) * 0.14;

        var r = cell * 0.62 * (0.3 + 0.8 * B[i]);
        if (r < 0.15) continue;
        var cx = px + MX[i], cy = py + MY[i];
        ctx.moveTo(cx + r, cy);
        ctx.arc(cx, cy, r, 0, 6.2832);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function setMouse(e) {
    if (!canvas || !W) return;
    var rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (W / rect.width);
    mouse.y = (e.clientY - rect.top) * (H / rect.height);
    if (mouse.x > -RADIUS && mouse.x < W + RADIUS && mouse.y > -RADIUS && mouse.y < H + RADIUS) {
      lastActive = performance.now();
    }
  }

  function clearMouse() {
    mouse.x = -9999;
    mouse.y = -9999;
    lastActive = performance.now();
  }

  function start() {
    canvas = document.createElement('canvas');
    canvas.className = 'portrait-canvas portrait-hd portrait-new';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Danmark Rosalejos');
    ctx = canvas.getContext('2d');
    wrap.classList.add('portrait-on');
    wrap.appendChild(canvas);

    layout();
    startTime = performance.now();

    window.addEventListener('pointermove', setMouse, { passive: true });
    window.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') clearMouse();
    }, { passive: true });
    window.addEventListener('pointercancel', clearMouse, { passive: true });
    document.documentElement.addEventListener('pointerleave', clearMouse);
    window.addEventListener('blur', clearMouse);

    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(canvas);
    else window.addEventListener('resize', layout);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var was = visible;
        visible = entries[0].isIntersecting;
        if (visible && !was) { startTime = performance.now() - 1700; dirty = true; }
      }, { rootMargin: '80px' }).observe(wrap);
    }

    requestAnimationFrame(frame);
  }

  img.onload = function () { if (build()) start(); };
  img.src = SRC;
})();

;(function () {
  var wrap = document.querySelector('#photoOrbit .photo-wrap');
  if (!wrap) return;

  var SRC = 'portrait.jpeg';
  var CROP = { x: 0.305, y: 0.36, w: 0.335, h: 0.64 };
  var HEAD = { cx: 0.469, cy: 0.503, rx: 0.182, ry: 0.142 };
  var FLOOR = 22;

  var COARSE = false, REDUCE = false;
  try {
    COARSE = window.matchMedia('(pointer: coarse)').matches;
    REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  var COLS = COARSE ? 110 : 190;
  var RADIUS = COARSE ? 60 : 85;
  var FORCE = COARSE ? 26 : 36;
  var ALPHAS = [0.5, 0.7, 0.88, 1];
  var INTRO = 2400;
  var MARGIN = RADIUS + FORCE + 4;
  var HOLD = 800;

  var st = document.createElement('style');
  st.textContent =
    '.photo-wrap canvas.portrait-canvas:not(.portrait-v2){display:none !important}' +
    '.photo-wrap.portrait-on > canvas.portrait-v2{position:absolute;display:block !important;pointer-events:none}';
  document.head.appendChild(st);

  var img = new Image();
  var canvas = null, ctx = null;
  var rows = 0, N = 0;
  var U, V, B, BK, OX, OY, SEED, MX, MY, GI;
  var buckets = [[], [], [], []];
  var scratch = [[], [], [], []];
  var W = 0, H = 0, left = 0, top = 0, pw = 0, ph = 0, cell = 0;
  var mouse = { x: -9999, y: -9999 };
  var pend = null;
  var boxes = [];
  var lastBox = null;
  var startTime = 0, visible = true, introDone = false, full = true, raf = 0, busy = false;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function build() {
    var sw = img.naturalWidth * CROP.w;
    var sh = img.naturalHeight * CROP.h;
    rows = Math.max(1, Math.round(COLS * sh / sw));
    var off = document.createElement('canvas');
    off.width = COLS;
    off.height = rows;
    var o = off.getContext('2d', { willReadFrequently: true });
    o.imageSmoothingEnabled = true;
    o.imageSmoothingQuality = 'high';
    o.drawImage(img, img.naturalWidth * CROP.x, img.naturalHeight * CROP.y, sw, sh, 0, 0, COLS, rows);
    var data = o.getImageData(0, 0, COLS, rows).data;

    var total = COLS * rows;
    var hist = new Array(256);
    for (var h = 0; h < 256; h++) hist[h] = 0;
    var keep = new Uint8Array(total);
    var lums = new Float32Array(total);
    var count = 0;

    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < COLS; x++) {
        var k = y * COLS + x;
        var p = k * 4;
        var lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        if (lum < FLOOR) continue;
        var ny = CROP.y + (y + 0.5) / rows * CROP.h;
        if (ny < HEAD.cy) {
          var nx = CROP.x + (x + 0.5) / COLS * CROP.w;
          var ex = (nx - HEAD.cx) / HEAD.rx;
          var ey = (ny - HEAD.cy) / HEAD.ry;
          if (ex * ex + ey * ey > 1) continue;
        }
        keep[k] = 1;
        lums[k] = lum;
        hist[Math.round(lum)]++;
        count++;
      }
    }
    if (!count) return false;

    var lo = FLOOR, hi = 255, acc = 0;
    for (var a = 0; a < 256; a++) { acc += hist[a]; if (acc >= count * 0.02) { lo = a; break; } }
    acc = 0;
    for (var z = 255; z >= 0; z--) { acc += hist[z]; if (acc >= count * 0.02) { hi = z; break; } }
    var span = Math.max(1, hi - lo);

    N = count;
    U = new Float32Array(N); V = new Float32Array(N); B = new Float32Array(N);
    BK = new Uint8Array(N);
    OX = new Float32Array(N); OY = new Float32Array(N); SEED = new Float32Array(N);
    MX = new Float32Array(N); MY = new Float32Array(N);
    GI = new Int32Array(total).fill(-1);

    var n = 0;
    for (var m = 0; m < total; m++) {
      if (!keep[m]) continue;
      var c = m % COLS;
      var r = (m - c) / COLS;
      var bb = Math.pow(clamp((lums[m] - lo) / span, 0, 1), 1.1);
      U[n] = (c + 0.5) / COLS;
      V[n] = (r + 0.5) / rows;
      B[n] = bb;
      BK[n] = Math.min(3, Math.floor(bb * 4));
      OX[n] = (Math.random() - 0.5) * 700;
      OY[n] = (Math.random() - 0.5) * 700;
      SEED[n] = Math.random() * 6.2832;
      GI[m] = n;
      buckets[BK[n]].push(n);
      n++;
    }
    return true;
  }

  function layout() {
    if (!canvas) return;
    var dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) { W = 0; return; }
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var aspect = (img.naturalWidth * CROP.w) / (img.naturalHeight * CROP.h);
    ph = H;
    pw = ph * aspect;
    if (pw > W) { pw = W; ph = pw / aspect; }
    left = (W - pw) / 2;
    top = (H - ph) / 2;
    cell = pw / COLS;
    boxes = [];
    full = true;
    schedule();
  }

  function drawBuckets(bks, elapsed, intro) {
    ctx.fillStyle = '#ffffff';
    for (var k = 0; k < 4; k++) {
      var list = bks[k];
      if (!list.length) continue;
      ctx.globalAlpha = ALPHAS[k];
      ctx.beginPath();
      for (var n = 0; n < list.length; n++) {
        var i = list[n];
        var px = left + U[i] * pw;
        var py = top + V[i] * ph;

        if (intro) {
          var e = ease(clamp((elapsed - (SEED[i] / 6.2832) * 700) / 1500, 0, 1));
          if (e <= 0.01) continue;
          px += OX[i] * (1 - e);
          py += OY[i] * (1 - e);
        }

        var tx = 0, ty = 0;
        var dx = px - mouse.x, dy = py - mouse.y;
        if (dx < RADIUS && dx > -RADIUS && dy < RADIUS && dy > -RADIUS) {
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < RADIUS && dist > 0.001) {
            var push = (1 - dist / RADIUS) * FORCE;
            tx = dx / dist * push;
            ty = dy / dist * push;
          }
        }

        var mx = MX[i], my = MY[i];
        if (tx !== mx || ty !== my) {
          if (Math.abs(tx - mx) + Math.abs(ty - my) > 0.05) busy = true;
          mx += (tx - mx) * 0.14;
          my += (ty - my) * 0.14;
          MX[i] = mx;
          MY[i] = my;
        }

        var r = cell * 0.62 * (0.3 + 0.8 * B[i]);
        if (r < 0.15) continue;
        var cx = px + mx, cy = py + my;
        ctx.moveTo(cx + r, cy);
        ctx.arc(cx, cy, r, 0, 6.2832);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function pushBox(b, now) {
    boxes.push({ t: now, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 });
  }

  function frame(now) {
    raf = 0;
    if (!W || !visible || document.hidden) return;

    if (pend) {
      var rect = canvas.getBoundingClientRect();
      var x = (pend.x - rect.left) * (W / rect.width);
      var y = (pend.y - rect.top) * (H / rect.height);
      pend = null;
      if (x > -MARGIN && x < W + MARGIN && y > -MARGIN && y < H + MARGIN) {
        if (lastBox) pushBox(lastBox, now);
        lastBox = { x0: x - MARGIN, y0: y - MARGIN, x1: x + MARGIN, y1: y + MARGIN };
        pushBox(lastBox, now);
        mouse.x = x;
        mouse.y = y;
      } else if (mouse.x > -5000) {
        if (lastBox) pushBox(lastBox, now);
        mouse.x = -9999;
        mouse.y = -9999;
      }
    }

    var elapsed = now - startTime;
    if (!introDone) {
      if (!REDUCE && elapsed < INTRO) {
        ctx.clearRect(0, 0, W, H);
        drawBuckets(buckets, elapsed, true);
        schedule();
        return;
      }
      introDone = true;
      full = true;
    }

    busy = false;

    if (full) {
      ctx.clearRect(0, 0, W, H);
      drawBuckets(buckets, 0, false);
      full = false;
      if (busy) {
        boxes = [{ t: now, x0: 0, y0: 0, x1: W, y1: H }];
        schedule();
      }
      return;
    }

    boxes = boxes.filter(function (b) { return now - b.t < HOLD; });
    if (!boxes.length) return;

    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (var q = 0; q < boxes.length; q++) {
      var bx = boxes[q];
      if (bx.x0 < x0) x0 = bx.x0;
      if (bx.y0 < y0) y0 = bx.y0;
      if (bx.x1 > x1) x1 = bx.x1;
      if (bx.y1 > y1) y1 = bx.y1;
    }
    x0 = Math.floor(Math.max(0, x0));
    y0 = Math.floor(Math.max(0, y0));
    x1 = Math.ceil(Math.min(W, x1));
    y1 = Math.ceil(Math.min(H, y1));

    if (x1 > x0 && y1 > y0) {
      var pad = 4;
      var c0 = Math.max(0, Math.floor((x0 - pad - left) / pw * COLS));
      var c1 = Math.min(COLS - 1, Math.ceil((x1 + pad - left) / pw * COLS));
      var r0 = Math.max(0, Math.floor((y0 - pad - top) / ph * rows));
      var r1 = Math.min(rows - 1, Math.ceil((y1 + pad - top) / ph * rows));
      for (var b = 0; b < 4; b++) scratch[b].length = 0;
      for (var r = r0; r <= r1; r++) {
        var base = r * COLS;
        for (var c = c0; c <= c1; c++) {
          var gi = GI[base + c];
          if (gi >= 0) scratch[BK[gi]].push(gi);
        }
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, x1 - x0, y1 - y0);
      ctx.clip();
      ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
      drawBuckets(scratch, 0, false);
      ctx.restore();
    }

    schedule();
  }

  function clearMouse() {
    pend = null;
    if (mouse.x > -5000) {
      if (lastBox) pushBox(lastBox, performance.now());
      mouse.x = -9999;
      mouse.y = -9999;
      schedule();
    }
  }

  function start() {
    canvas = document.createElement('canvas');
    canvas.className = 'portrait-canvas portrait-new portrait-v2';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Danmark Rosalejos');
    ctx = canvas.getContext('2d');
    wrap.classList.add('portrait-on');
    wrap.appendChild(canvas);
    startTime = performance.now();
    layout();

    window.addEventListener('pointermove', function (e) {
      if (!canvas || !visible) return;
      pend = { x: e.clientX, y: e.clientY };
      schedule();
    }, { passive: true });
    window.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') clearMouse();
    }, { passive: true });
    window.addEventListener('pointercancel', clearMouse, { passive: true });
    document.documentElement.addEventListener('pointerleave', clearMouse);
    window.addEventListener('blur', clearMouse);

    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(canvas);
    else window.addEventListener('resize', layout);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var was = visible;
        visible = entries[0].isIntersecting;
        if (visible && !was) { full = true; schedule(); }
      }, { rootMargin: '80px' }).observe(wrap);
    }
  }

  img.onload = function () { if (build()) start(); };
  img.src = SRC;
})();

;(function () {
  var fine = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}

  var fx = document.createElement('div');
  fx.id = 'glowFx';
  fx.setAttribute('aria-hidden', 'true');
  var grid = document.createElement('div');
  grid.className = 'glow-grid';
  fx.appendChild(grid);
  document.body.appendChild(fx);

  if (!fine) {
    fx.classList.add('glow-ambient');
    return;
  }

  var HALF = 260;
  var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, shown = false;

  function paint() {
    var ox = cx - HALF;
    var oy = cy - HALF;
    fx.style.transform = 'translate3d(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px,0)';
    var gx = ((ox % 48) + 48) % 48;
    var gy = ((oy % 48) + 48) % 48;
    grid.style.transform = 'translate3d(' + (-gx).toFixed(2) + 'px,' + (-gy).toFixed(2) + 'px,0)';
  }

  function tick() {
    raf = 0;
    cx += (tx - cx) * 0.2;
    cy += (ty - cy) * 0.2;
    if (Math.abs(tx - cx) < 0.1 && Math.abs(ty - cy) < 0.1) {
      cx = tx;
      cy = ty;
    } else {
      raf = requestAnimationFrame(tick);
    }
    paint();
  }

  window.addEventListener('pointermove', function (e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!shown) {
      shown = true;
      cx = tx;
      cy = ty;
      paint();
      fx.style.opacity = '1';
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });

  function hide() {
    shown = false;
    fx.style.opacity = '0';
  }
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
})();

;(function () {
  var probe = new Image();
  probe.onerror = function () {
    var s = document.createElement('style');
    s.textContent = '.photo-wrap canvas.portrait-canvas.portrait-new:not(.portrait-v2){display:block !important}';
    document.head.appendChild(s);
  };
  probe.src = 'portrait.jpeg';
})();

;(function () {
  var d = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
  if (d && d.get && d.configurable) {
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      get: function () { return Math.min(d.get.call(window), 1.5); }
    });
  }

  var s = document.createElement('style');
  s.textContent =
    '.hero.hx > .hx-card{-webkit-backdrop-filter:none !important;backdrop-filter:none !important;background:rgba(0,0,0,.88) !important}' +
    '.hx-bg{contain:layout paint}' +
    'canvas.portrait-v2{will-change:transform;transform:translateZ(0)}' +
    '#glowFx{will-change:transform,opacity}';
  document.head.appendChild(s);

  var old = document.getElementById('globe3d');
  if (old) old.remove();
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

(function () {
  var seen = false;
  try { seen = sessionStorage.getItem('welcome_seen') === '1'; } catch (e) {}
  if (seen) return;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var WORDS = ['Welcome', 'Maligayang pagdating', 'Bienvenido', 'ようこそ', '환영합니다', 'Bienvenue', 'Willkommen', 'Benvenuto'];
  var LOGS = [
    [0, 'booting portfolio.exe'],
    [28, 'loading selected works'],
    [56, 'mounting technical stacks'],
    [84, 'saying hi to the visitor'],
    [100, 'door unlocked']
  ];
  var DURATION = reduce ? 500 : 3400;

  var css =
    '#welcome{position:fixed;inset:0;z-index:5000;color:#fff;font-family:"JetBrains Mono",monospace;overflow:hidden;-webkit-user-select:none;user-select:none}' +
    '#welcome .wl-panel{position:absolute;left:0;right:0;height:50.6%;background-color:#000;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:48px 48px;transition:transform 1.05s cubic-bezier(.76,0,.24,1);will-change:transform}' +
    '#welcome .wl-top{top:0;background-position:center bottom}' +
    '#welcome .wl-bot{bottom:0;background-position:center top}' +
    '#welcome .wl-ui{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(1.1rem,3vw,2.4rem);transition:opacity .35s ease}' +
    '#welcome .wl-ui.out{opacity:0}' +
    '#welcome .wl-bar{display:flex;align-items:center;justify-content:space-between;gap:1rem;font-size:.74rem;letter-spacing:.04em;color:#a4a7b8}' +
    '#welcome .wl-bar b{color:#fff;font-weight:700}' +
    '#welcome .wl-clock{color:#fff;font-variant-numeric:tabular-nums}' +
    '#welcome .wl-skip{background:none;border:1px solid rgba(255,255,255,.35);color:#fff;font:inherit;padding:.35rem .8rem;cursor:pointer;transition:background .2s ease,color .2s ease}' +
    '#welcome .wl-skip:hover{background:#fff;color:#000}' +
    '#welcome .wl-right{display:flex;align-items:center;gap:1rem}' +
    '#welcome .wl-center{text-align:center;display:flex;flex-direction:column;align-items:center}' +
    '#welcome .wl-hello{font-size:.8rem;color:#a4a7b8;margin-bottom:1.3rem;letter-spacing:.03em}' +
    '#welcome .wl-word{font-family:"Plus Jakarta Sans",sans-serif;font-weight:800;font-size:clamp(2.1rem,7.2vw,6.2rem);line-height:1.08;letter-spacing:-.02em;white-space:nowrap;color:transparent;-webkit-text-stroke:1.5px #fff;min-height:1.2em;transition:color .5s ease,-webkit-text-stroke-width .5s ease}' +
    '#welcome .wl-word.is-final{color:#fff;-webkit-text-stroke-width:0}' +
    '#welcome .wl-sub{margin-top:1.1rem;font-size:.86rem;line-height:1.7;color:#d6d9e4;opacity:0;transform:translateY(10px);transition:opacity .6s ease,transform .6s cubic-bezier(.16,1,.3,1)}' +
    '#welcome .wl-sub strong{color:#fff;font-weight:700}' +
    '#welcome .wl-enter-wrap{margin-top:2rem;min-height:3.6rem;display:flex;flex-direction:column;align-items:center;gap:.8rem;opacity:0;transform:translateY(10px);transition:opacity .6s .15s ease,transform .6s .15s cubic-bezier(.16,1,.3,1)}' +
    '#welcome .wl-ready .wl-sub,#welcome .wl-ready .wl-enter-wrap{opacity:1;transform:none}' +
    '#welcome .wl-enter{position:relative;background:#fff;color:#000;border:0;font-family:"Plus Jakarta Sans",sans-serif;font-weight:700;font-size:.98rem;padding:.95rem 2.4rem;cursor:pointer;pointer-events:none;transition:transform .2s ease}' +
    '#welcome .wl-ready .wl-enter{pointer-events:auto}' +
    '#welcome .wl-enter:hover{transform:translateY(-2px)}' +
    '#welcome .wl-enter::before,#welcome .wl-enter::after{content:"";position:absolute;width:10px;height:10px;border:1px solid #fff;transition:transform .25s ease}' +
    '#welcome .wl-enter::before{top:-6px;left:-6px;border-right:0;border-bottom:0}' +
    '#welcome .wl-enter::after{bottom:-6px;right:-6px;border-left:0;border-top:0}' +
    '#welcome .wl-enter:hover::before{transform:translate(-3px,-3px)}' +
    '#welcome .wl-enter:hover::after{transform:translate(3px,3px)}' +
    '#welcome .wl-hint{font-size:.7rem;color:#70748a}' +
    '#welcome .wl-foot{display:flex;align-items:flex-end;justify-content:space-between;gap:1.5rem}' +
    '#welcome .wl-logs{display:flex;flex-direction:column;gap:.3rem;font-size:.74rem;color:#70748a;min-height:3.6rem;justify-content:flex-end}' +
    '#welcome .wl-logs div:last-child{color:#fff}' +
    '#welcome .wl-logs div::before{content:"> ";color:#70748a}' +
    '#welcome .wl-count{font-family:"Plus Jakarta Sans",sans-serif;font-weight:800;font-size:clamp(2.6rem,7vw,5.2rem);line-height:.9;font-variant-numeric:tabular-nums;color:#fff}' +
    '#welcome .wl-count small{font-size:.28em;font-weight:600;color:#a4a7b8;margin-left:.2em}' +
    '#welcome .wl-track{margin-top:1rem;height:2px;background:rgba(255,255,255,.16)}' +
    '#welcome .wl-fill{height:100%;background:#fff;transform:scaleX(0);transform-origin:left center;box-shadow:0 0 12px rgba(255,255,255,.7)}' +
    '#welcome .wl-line{position:absolute;left:0;top:50%;width:100%;height:2px;background:#fff;z-index:3;opacity:0;transform:translateY(-50%) scaleX(0);box-shadow:0 0 28px 4px rgba(255,255,255,.75);transition:transform .38s cubic-bezier(.16,1,.3,1),opacity .2s ease}' +
    '#welcome .wl-line.on{opacity:1;transform:translateY(-50%) scaleX(1)}' +
    '#welcome.open .wl-top{transform:translateY(-101%)}' +
    '#welcome.open .wl-bot{transform:translateY(101%)}' +
    '#welcome.open .wl-line{opacity:0;transition:opacity .35s .12s ease}' +
    '@media(hover:none){#welcome .wl-hint{display:none}}' +
    '@media(max-width:600px){#welcome .wl-bar{font-size:.66rem}#welcome .wl-logs{font-size:.64rem}#welcome .wl-sub{font-size:.78rem;padding:0 .5rem}}' +
    '@media(prefers-reduced-motion:reduce){#welcome .wl-panel,#welcome .wl-line{transition:none}}';

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var hr = 12;
  try {
    hr = parseInt(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', hour12: false }), 10) % 24;
  } catch (e) {}
  var greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';

  var root = document.createElement('div');
  root.id = 'welcome';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Welcome');
  root.innerHTML =
    '<div class="wl-panel wl-top"></div>' +
    '<div class="wl-panel wl-bot"></div>' +
    '<div class="wl-ui" id="wlUi">' +
      '<div class="wl-bar">' +
        '<span><b>Dan.Dev</b> portfolio</span>' +
        '<span class="wl-right"><span class="wl-clock" id="wlClock">--:--:--</span><button type="button" class="wl-skip" id="wlSkip">Skip</button></span>' +
      '</div>' +
      '<div class="wl-center" id="wlCenter">' +
        '<p class="wl-hello">' + greet + ', visitor from somewhere out there.</p>' +
        '<h1 class="wl-word" id="wlWord" aria-live="polite">&nbsp;</h1>' +
        '<p class="wl-sub">You are about to see the work of <strong>Danmark Rosalejos</strong>.<br/>Websites, web apps and AI systems, built in Cavite.</p>' +
        '<div class="wl-enter-wrap"><button type="button" class="wl-enter" id="wlEnter">Enter portfolio</button><span class="wl-hint">or press Enter</span></div>' +
      '</div>' +
      '<div>' +
        '<div class="wl-foot">' +
          '<div class="wl-logs" id="wlLogs"></div>' +
          '<div class="wl-count"><span id="wlNum">000</span><small>%</small></div>' +
        '</div>' +
        '<div class="wl-track"><div class="wl-fill" id="wlFill"></div></div>' +
      '</div>' +
    '</div>' +
    '<div class="wl-line" id="wlLine"></div>';
  document.body.appendChild(root);
  document.documentElement.style.overflow = 'hidden';

  var ui = document.getElementById('wlUi');
  var center = document.getElementById('wlCenter');
  var word = document.getElementById('wlWord');
  var num = document.getElementById('wlNum');
  var fill = document.getElementById('wlFill');
  var logs = document.getElementById('wlLogs');
  var clock = document.getElementById('wlClock');
  var line = document.getElementById('wlLine');
  var enter = document.getElementById('wlEnter');
  var skip = document.getElementById('wlSkip');

  var ready = false;
  var leaving = false;
  var raf = 0;
  var wordIdx = 0;
  var wordAt = 0;
  var logIdx = -1;
  var started = performance.now();

  function pad(n) { return ('00' + n).slice(-3); }

  function tickClock() {
    try {
      clock.textContent = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', second: '2-digit' }) + ' PHT';
    } catch (e) {}
  }
  tickClock();
  var clockTimer = setInterval(tickClock, 1000);

  function pushLog(text) {
    var d = document.createElement('div');
    d.textContent = text;
    logs.appendChild(d);
    while (logs.children.length > 3) logs.removeChild(logs.firstChild);
  }

  function setReady() {
    ready = true;
    word.textContent = 'Welcome';
    word.classList.add('is-final');
    center.classList.add('wl-ready');
    try { enter.focus({ preventScroll: true }); } catch (e) {}
  }

  function frame(now) {
    if (leaving) return;
    var t = Math.min(1, (now - started) / DURATION);
    var p = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    var pct = Math.round(p * 100);
    num.textContent = pad(pct);
    fill.style.transform = 'scaleX(' + p + ')';

    for (var i = LOGS.length - 1; i >= 0; i--) {
      if (pct >= LOGS[i][0]) {
        if (i > logIdx) {
          for (var k = logIdx + 1; k <= i; k++) pushLog(LOGS[k][1]);
          logIdx = i;
        }
        break;
      }
    }

    if (t < 1) {
      if (now - wordAt > 240) {
        wordAt = now;
        wordIdx = (wordIdx % (WORDS.length - 1)) + 1;
        word.textContent = WORDS[wordIdx];
      }
      raf = requestAnimationFrame(frame);
    } else {
      setReady();
    }
  }

  function remove() {
    cancelAnimationFrame(raf);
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
    setTimeout(function () { line.classList.add('on'); }, 360);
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

  enter.addEventListener('click', leave);
  skip.addEventListener('click', leave);
  document.addEventListener('keydown', onKey, true);

  raf = requestAnimationFrame(frame);
})();

(function () {
  var wrap = document.querySelector('#photoStage .photo-wrap');
  var img = wrap && wrap.querySelector('.portrait-img');
  if (!img) return;

  var mq = window.matchMedia('(max-width: 960px)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COLS = mq.matches ? 95 : 150;
  var RADIUS = mq.matches ? 55 : 90;
  var FORCE = mq.matches ? 24 : 40;
  var ALPHA = [0.4, 0.6, 0.8, 1];

  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  var groups = [[], [], [], []];
  var mouse = { x: -9999, y: -9999 };
  var W = 0, H = 0, x0 = 0, y0 = 0, pw = 0, ph = 0, start = 0, visible = true;

  function build() {
    var rows = Math.round(COLS * img.naturalHeight / img.naturalWidth);
    var off = document.createElement('canvas');
    off.width = COLS;
    off.height = rows;
    var o = off.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0, COLS, rows);
    var data = o.getImageData(0, 0, COLS, rows).data;
    var clear = 0;
    for (var i = 3; i < data.length; i += 4) if (data[i] < 128) clear++;
    var cutout = clear > COLS * rows * 0.05;

    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < COLS; x++) {
        var p = (y * COLS + x) * 4;
        if (data[p + 3] < 128) continue;
        var lum = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
        if (!cutout && lum < 0.12) continue;
        var b = Math.min(1, Math.max(0, (lum - 0.5) * 1.25 + 0.55));
        groups[Math.min(3, Math.floor(b * 4))].push({
          u: (x + 0.5) / COLS,
          v: (y + 0.5) / rows,
          b: b,
          s: Math.random() * 6.283,
          ox: (Math.random() - 0.5) * 600,
          oy: (Math.random() - 0.5) * 600,
          mx: 0,
          my: 0
        });
      }
    }
  }

  function layout() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = wrap.clientWidth;
    H = wrap.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bw = img.offsetWidth;
    var bh = img.offsetHeight;
    var ratio = img.naturalWidth / img.naturalHeight;
    pw = Math.min(bw, bh * ratio);
    ph = pw / ratio;
    x0 = img.offsetLeft + (bw - pw) / 2;
    y0 = img.offsetTop + (mq.matches ? bh - ph : 0);
  }

  function draw(now) {
    var cell = pw / COLS;
    var t = now - start;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';

    for (var k = 0; k < 4; k++) {
      ctx.globalAlpha = ALPHA[k];
      ctx.beginPath();
      for (var n = 0; n < groups[k].length; n++) {
        var d = groups[k][n];
        var e = still ? 1 : 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - d.s * 100) / 1400)), 3);
        var x = x0 + d.u * pw + d.ox * (1 - e) + (still ? 0 : Math.sin(now * 0.0015 + d.s) * 0.9);
        var y = y0 + d.v * ph + d.oy * (1 - e) + (still ? 0 : Math.cos(now * 0.0013 + d.s) * 0.9);
        var dx = x - mouse.x;
        var dy = y - mouse.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var tx = 0, ty = 0;
        if (dist > 0 && dist < RADIUS) {
          var push = (1 - dist / RADIUS) * FORCE;
          tx = dx / dist * push;
          ty = dy / dist * push;
        }
        d.mx += (tx - d.mx) * 0.12;
        d.my += (ty - d.my) * 0.12;
        var r = cell * (0.22 + 0.4 * d.b);
        ctx.moveTo(x + d.mx + r, y + d.my);
        ctx.arc(x + d.mx, y + d.my, r, 0, 6.283);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (!start && !document.querySelector('#welcome:not(.open)')) start = now;
    if (start && visible) draw(now);
    requestAnimationFrame(loop);
  }

  function reset() {
    mouse.x = mouse.y = -9999;
  }

  function init() {
    try { build(); } catch (e) { return; }

    var style = document.createElement('style');
    style.textContent =
      '.photo-wrap.dots-on>.portrait-img{visibility:hidden;animation:none}' +
      '.dots-canvas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}';
    document.head.appendChild(style);

    canvas.className = 'dots-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', img.alt);
    wrap.classList.add('dots-on');
    wrap.appendChild(canvas);
    layout();

    new ResizeObserver(layout).observe(wrap);
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
    }).observe(wrap);

    window.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    }, { passive: true });
    window.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') reset();
    });
    window.addEventListener('pointercancel', reset);
    document.documentElement.addEventListener('pointerleave', reset);

    requestAnimationFrame(loop);
  }

  if (img.complete && img.naturalWidth) init();
  else img.addEventListener('load', init);
})();
