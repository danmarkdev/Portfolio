(function () {
  var root = document.documentElement;
  var navigation = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; 
  var isRefresh = navigation
    ? navigation.type === 'reload' || navigation.type === 'back_forward'
    : !!(performance.navigation && performance.navigation.type === 1);
  var forceWelcome = false;
  var returnFromContact = false;
  try {
    var currentUrl = new URL(window.location.href);
    forceWelcome = currentUrl.searchParams.get('welcome') === '1';
    returnFromContact = currentUrl.searchParams.get('return') === 'contact'; 
    if (document.referrer) {
      var from = new URL(document.referrer);
      if (from.origin === currentUrl.origin && /\/contact(\.html)?$/.test(from.pathname)) {
        returnFromContact = true;
        forceWelcome = false;
      }
    }
    if (forceWelcome || returnFromContact) {
      currentUrl.searchParams.delete('welcome');
      currentUrl.searchParams.delete('return');
      window.history.replaceState(window.history.state, '', currentUrl.pathname + currentUrl.search + currentUrl.hash);
    }
  } catch (e) {}
  try {
    if (forceWelcome) {
      sessionStorage.removeItem('danmarkPortfolioEnteredSession');
      root.classList.remove('portfolio-entered');
    } else if (returnFromContact) {
      sessionStorage.setItem('danmarkPortfolioEnteredSession', '1');
      root.classList.add('portfolio-entered');
    } else if (sessionStorage.getItem('danmarkPortfolioEnteredSession') === '1' && isRefresh) {
      root.classList.add('portfolio-entered');
    } else if (!isRefresh) {
      sessionStorage.removeItem('danmarkPortfolioEnteredSession');
    }
  } catch (e) {}
  root.classList.remove('portfolio-boot-pending');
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
} catch (e) {}
if (LITE) document.documentElement.classList.add('lite-mode');

var SCROLL_FNS = [];
var SCROLLING = false;
window.CERT_DRAGGING = false;

var SFX = {
  unlock: function () {},
  isMuted: function () { return true; },
  setMuted: function () {},
  isRunning: function () { return false; },
  hover: function () {},
  click: function () {},
  tick: function () {},
  scroll: function () {},
  shuffle: function () {}
};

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

var hbg = document.getElementById('hbg');
var mnav = document.getElementById('mnav');
if (hbg && mnav) {
  hbg.addEventListener('click', function () {
    var isOpen = mnav.classList.toggle('open');
    hbg.classList.toggle('open', isOpen);
    document.body.classList.toggle('menu-open', isOpen);
    hbg.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
}
function closeMenu() {
  if (hbg) hbg.classList.remove('open');
  if (mnav) mnav.classList.remove('open');
  document.body.classList.remove('menu-open');
  if (hbg) hbg.setAttribute('aria-expanded', 'false');
}
if (mnav) {
  mnav.querySelectorAll('a[href^="#"]:not(.nav-ext)').forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });
}

var MOBILE_BREAKPOINT = window.matchMedia('(max-width: 960px)');
function handleBreakpointChange(e) {
  if (!e.matches) closeMenu();
}
if (MOBILE_BREAKPOINT.addEventListener) {
  MOBILE_BREAKPOINT.addEventListener('change', handleBreakpointChange);
} else if (MOBILE_BREAKPOINT.addListener) {
  MOBILE_BREAKPOINT.addListener(handleBreakpointChange);
}

var sections = document.querySelectorAll('section[id]');
var navLinks = document.querySelectorAll('#nav a:not(.nav-cta)');
var mobileNavLinks = document.querySelectorAll('#mnav a');
var headerEl = document.getElementById('header');
var orbitEl = document.getElementById('photoOrbit');
var sectionCache = [];

function measureSections() {
  var base = window.pageYOffset || document.documentElement.scrollTop || 0;
  sectionCache = [];
  Array.prototype.forEach.call(sections, function (s) {
    if (s.offsetParent === null && getComputedStyle(s).position !== 'fixed') return;
    var top = s.getBoundingClientRect().top + base;
    sectionCache.push({ id: s.id, top: top });
  });
  sectionCache.sort(function (a, b) { return a.top - b.top; });
}
measureSections();

(function () {
  var lastY = window.scrollY || 0;
  var acc = 0;
  var queued = false;
  var lastCur = null;
  var scrollEndT;

  function frame() {
    queued = false;
    var y = window.scrollY || 0;

    if (COARSE) {
      if (!SCROLLING) { SCROLLING = true; if (orbitEl) orbitEl.classList.add('is-scrolling'); }
      clearTimeout(scrollEndT);
      scrollEndT = setTimeout(function () {
        SCROLLING = false;
        if (orbitEl) orbitEl.classList.remove('is-scrolling');
      }, 160);
    }

    acc += Math.abs(y - lastY);
    lastY = y;
    if (acc >= (COARSE ? 120 : 70)) { acc = 0; SFX.scroll(); }

    if (headerEl) headerEl.classList.toggle('scrolled', y > 30);

    var cur = sectionCache.length ? sectionCache[0].id : '';
    for (var i = 0; i < sectionCache.length; i++) {
      if (y >= sectionCache[i].top - 140) cur = sectionCache[i].id;
    }
    var docH = document.documentElement.scrollHeight;
    if (sectionCache.length && window.innerHeight + y >= docH - 4) {
      cur = sectionCache[sectionCache.length - 1].id;
    }
    if (cur !== lastCur) {
      lastCur = cur;
    }

    for (var j = 0; j < SCROLL_FNS.length; j++) SCROLL_FNS[j]();
  }

  window.addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  }, { passive: true });

  window.addEventListener('load', function () { measureSections(); frame(); });
  var rT;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { measureSections(); frame(); }, 150);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measureSections(); frame(); });
  frame();
})();

var stackTabs = document.getElementById('stackTabs');
if (stackTabs) {
  var tabBtns = stackTabs.querySelectorAll('.stack-tab-btn');
  var panels = document.querySelectorAll('.stack-panel');
  stackTabs.addEventListener('click', function (e) {
    var btn = e.target.closest('.stack-tab-btn');
    if (!btn) return;
    var target = btn.getAttribute('data-tab');
    tabBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
    panels.forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-panel') === target); });
  });
}

var obs = new IntersectionObserver(function (entries) {
  entries.forEach(function (e, i) {
    if (e.isIntersecting) {
      setTimeout(function () { e.target.classList.add('visible'); }, i * 60);
      obs.unobserve(e.target);
    }
  });
}, { threshold: .05, rootMargin: '0px 0px 120px 0px' });
document.querySelectorAll('.reveal').forEach(function (el) { obs.observe(el); });

var MARQUEE_STEPS = [];
var MARQUEE_LAST = null;
var MARQUEE_STARTED = false;

function marqueeLoop(t) {
  requestAnimationFrame(marqueeLoop);
  if (MARQUEE_LAST === null) MARQUEE_LAST = t;
  var dt = (t - MARQUEE_LAST) / 1000;
  MARQUEE_LAST = t;
  if (dt > 0.05) dt = 0.05;
  if (document.hidden) return;
  for (var i = 0; i < MARQUEE_STEPS.length; i++) MARQUEE_STEPS[i](dt);
}
marqueeLoop.__keep = true;

function initSwipeMarquee(trackId, loopSeconds, direction) {
  direction = direction || 1;
  var track = document.getElementById(trackId);
  var wrap = track ? track.closest('.projects-marquee, .cert-marquee-row') : null;
  if (!track || !wrap) return;

  Array.prototype.slice.call(track.children).forEach(function (k) {
    if (k.getAttribute('aria-hidden') === 'true') track.removeChild(k);
  });
  var items = Array.prototype.slice.call(track.children);
  if (!items.length) return;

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

  function prepImgs(root) {
    Array.prototype.forEach.call(root.querySelectorAll('img'), function (im) {
      im.decoding = 'async';
      im.loading = 'eager';
      im.draggable = false;
      im.style.webkitUserDrag = 'none';
      im.style.webkitTouchCallout = 'none';
    });
  }
  prepImgs(track);

  function makeClone(it) {
    var cl = it.cloneNode(true);
    cl.classList.add('is-clone');
    cl.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(cl.querySelectorAll('img'), function (im) { im.alt = ''; });
    prepImgs(cl);
    return cl;
  }

  function wrapPos(p) {
    if (period <= 0) return 0;
    p = p % period;
    if (p < 0) p += period;
    return p;
  }

  function build() {
    Array.prototype.slice.call(track.querySelectorAll('.is-clone')).forEach(function (n) {
      track.removeChild(n);
    });
    var probe = makeClone(items[0]);
    track.appendChild(probe);
    var p = probe.offsetLeft - items[0].offsetLeft;
    track.removeChild(probe);
    if (p <= 0) return false;
    period = p;

    var vw = wrap.clientWidth || window.innerWidth;
    var sets = Math.max(2, Math.ceil(1 + vw / period) + 1);
    for (var c = 1; c < sets; c++) {
      items.forEach(function (it) { track.appendChild(makeClone(it)); });
    }
    speed = (period / loopSeconds) * direction;
    return true;
  }

  function render() {
    if (lastRendered !== null && Math.abs(pos - lastRendered) < 0.02) return;
    lastRendered = pos;
    track.style.transform = 'translate3d(' + (-pos).toFixed(2) + 'px,0,0)';
  }

  function rebuild(first) {
    var frac = (!first && period) ? wrapPos(pos) / period : 0;
    if (!build()) return;
    lastW = wrap.clientWidth;
    pos = frac * period;
    lastRendered = null;
    render();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
    }, { rootMargin: '120px' }).observe(wrap);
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
  function onResize() {
    clearTimeout(rT);
    rT = setTimeout(function () {
      if (wrap.clientWidth !== lastW) rebuild(false);
    }, 150);
  }

  function step(dt) {
    if (!period) return;
    if (!dragging && !inView) return;

    if (dragging) {
      if (moved) pos = wrapPos(startPos - curDx);
    } else if (momentum) {
      pos = wrapPos(pos + vel * dt);
      vel *= Math.pow(1 / (1 + FRICTION), dt);
      if (Math.abs(vel) < 40) {
        momentum = false;
        vel = 0;
      }
    } else if (performance.now() >= wheelUntil) {
      pos = wrapPos(pos + speed * dt);
    }
    render();
  }

  function setDragging(on) {
    track.classList.toggle('dragging', on);
    document.body.classList.toggle('cert-dragging', on);
    window.CERT_DRAGGING = on;
  }

  function pointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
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

  function pointerMove(e) {
    if (!dragging) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 12) {
      moved = true;
      setDragging(true);
      SFX.tick();
      startX = e.clientX;
      startPos = pos;
      lastX = e.clientX;
      lastT = performance.now();
      lastSoundDx = 0;
      dx = 0;
      if (track.setPointerCapture) {
        try { track.setPointerCapture(activePointerId); } catch (err) {}
      }
    }
    if (!moved) return;

    curDx = dx;

    var now = performance.now();
    var dtm = now - lastT;
    if (dtm > 0) {
      var inst = -(e.clientX - lastX) / dtm * 1000;
      vel = vel * 0.6 + inst * 0.4;
      lastX = e.clientX;
      lastT = now;
    }

    if (Math.abs(dx - lastSoundDx) > 90) {
      SFX.tick();
      lastSoundDx = dx;
    }
  }

  function pointerUp(e) {
    if (!dragging) return;
    if (e && e.pointerId !== undefined && activePointerId !== null && e.pointerId !== activePointerId) return;
    dragging = false;
    if (moved) {
      setDragging(false);
      if (track.releasePointerCapture) {
        try { track.releasePointerCapture(activePointerId); } catch (err) {}
      }
      if (performance.now() - lastT > 80) vel = 0;
      vel = Math.max(-MAX_V, Math.min(MAX_V, vel));
      if (Math.abs(vel) > 40) momentum = true;
    }
  }

  wrap.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    momentum = false;
    vel = 0;
    pos = wrapPos(pos + e.deltaX);
    wheelUntil = performance.now() + 900;
  }, { passive: false });

  track.addEventListener('pointerdown', pointerDown);
  track.addEventListener('pointermove', pointerMove, { passive: true });
  track.addEventListener('lostpointercapture', function (e) {
    if (e.target !== track) return;
    pointerUp(e);
  });
  window.addEventListener('pointerup', pointerUp);
  window.addEventListener('pointercancel', pointerUp);
  window.addEventListener('blur', pointerUp);

  track.addEventListener('click', function (e) {
    if (moved) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  window.addEventListener('resize', onResize);
  window.addEventListener('load', function () { rebuild(false); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { rebuild(false); });
  rebuild(true);

  MARQUEE_STEPS.push(step);
  if (!MARQUEE_STARTED) {
    MARQUEE_STARTED = true;
    requestAnimationFrame(marqueeLoop);
  }
}

var PAGE_LOADED = Date.now();

function sendMsg() {
  var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
  var name = val('cf-name'), email = val('cf-email'), subject = val('cf-subject'), msg = val('cf-msg');
  var status = document.getElementById('cf-status');
  var btn = document.getElementById('cf-btn');
  if (!status || !btn) return;

  if (!name || !email || !msg) { status.style.color = '#ff6b6b'; status.textContent = 'Please fill in all required fields.'; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status.style.color = '#ff6b6b'; status.textContent = 'Please enter a valid email address.'; return; }

  btn.disabled = true; btn.textContent = 'Sending...';
  status.style.color = '#a4a7b8'; status.textContent = 'Sending your message\u2026';

  var formData = new URLSearchParams();
  formData.append('name', name);
  formData.append('email', email);
  formData.append('subject', subject || 'New message from Portfolio');
  formData.append('message', msg);
  formData.append('website', val('cf-website'));
  formData.append('elapsed', Date.now() - PAGE_LOADED);

  fetch('https://script.google.com/macros/s/AKfycbzFKLKp7Z-6tA3BH80f1bpkj9ORJrDVIL4dOi7WMWazKDgszjCdHUoMo1_8FNY0eec/exec', { method: 'POST', body: formData })
    .then(function (res) { return res.text(); })
    .then(function (txt) {
      var data = null;
      try { data = JSON.parse(txt); } catch (e) {}
      if (data && data.ok) {
        status.style.color = '#22c55e'; status.textContent = 'Message Sent!';
        ['cf-name', 'cf-email', 'cf-subject', 'cf-msg'].forEach(function (id) {
          var el = document.getElementById(id); if (el) el.value = '';
        });
      } else if (data && data.error === 'rate') {
        status.style.color = '#ff6b6b'; status.textContent = 'Too many messages. Please try again later.';
      } else {
        status.style.color = '#ff6b6b'; status.textContent = 'Failed to send. Please try again.';
      }
    })
    .catch(function () {
      status.style.color = '#ff6b6b'; status.textContent = 'Failed to send. Please try again.';
    })
    .then(function () {
      btn.textContent = 'SEND MESSAGE'; btn.disabled = false;
    });
}

function isEditable(t) {
  return !!(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"], .fb-dialog'));
}
document.addEventListener('copy', function (e) { if (!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('cut', function (e) { if (!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('contextmenu', function (e) { if (!isEditable(e.target)) e.preventDefault(); });
document.addEventListener('keydown', function (e) {
  if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && ['i', 'j'].includes(e.key.toLowerCase()))) e.preventDefault();
  if (isEditable(e.target)) return;
  if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'u', 's', 'a'].includes(e.key.toLowerCase())) e.preventDefault();
});

(function () {
  var deck = document.getElementById('testiDeck');
  if (!deck) return;

  var cards = Array.prototype.slice.call(deck.querySelectorAll('.testi-card'));
  if (!cards.length) return;

  var dotsWrap = document.getElementById('testiDots');
  if (dotsWrap) dotsWrap.style.display = 'none';

  var SHORT_TEXT = {
    'Josh Aguilera': 'Danmark did a great job on the HealthSync Clinic Management System. It\u2019s simple, organized, and easy to use, with features that are practical for daily clinic tasks.',
    'Julia Sardalla': 'The AI Danmark created for me is easy to use and has a creative design. It helped me with my tasks and improved the quality of my work.',
    'Clark Zablan': 'Danmark is a highly skilled developer and a reliable, great friend who genuinely helped me solve my programming problems when I needed it most.',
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
    var photo = avatar && avatar.getAttribute('data-photo');
    if (avatar && photo) {
      avatar.textContent = '';
      avatar.style.backgroundImage = 'url("' + photo + '")';
      avatar.classList.add('has-photo');
    }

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

function computeTipShift(box) {
  var tip = box.querySelector('.tech-tip');
  if (!tip) return;
  var margin = 12;

  box.classList.remove('tip-flip');
  box.style.setProperty('--tip-shift', '0px');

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

document.querySelectorAll('.tech-icon-box').forEach(function (box) {
  box.addEventListener('mouseenter', function () { computeTipShift(box); });
  box.addEventListener('touchstart', function () { computeTipShift(box); }, { passive: true });
  box.addEventListener('focus', function () { computeTipShift(box); }, true);
});

function adjustAllTechTips() {
  document.querySelectorAll('.tech-icon-box').forEach(computeTipShift);
}
(function () {
  var lastW = window.innerWidth;
  var t;
  function later() {
    clearTimeout(t);
    t = setTimeout(adjustAllTechTips, 200);
  }
  window.addEventListener('load', adjustAllTechTips);
  window.addEventListener('resize', function () {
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

(function () {
  var screen = document.getElementById('welcomeScreen');
  var card = screen && screen.querySelector('.welcome-card');
  if (!screen) return;
  if (document.documentElement.classList.contains('portfolio-entered')) {
    document.body.classList.remove('welcome-open');
    return;
  }
  var progress = document.getElementById('welcomeProgress');
  var progressFill = document.getElementById('welcomeProgressFill');
  var percentLabel = document.getElementById('welcomePercent');

  Array.prototype.forEach.call(document.body.children, function (child) {
    if (child !== screen) child.inert = true;
  });
  function dismissWelcome() {
    if (screen.classList.contains('is-leaving')) return;
    if (progress) progress.setAttribute('aria-valuenow', '100');
    if (progressFill) progressFill.style.width = '100%';
    if (percentLabel) percentLabel.textContent = '100';
    screen.classList.add('is-leaving');
    screen.setAttribute('aria-hidden', 'true');
    screen.inert = true;
    document.body.classList.remove('welcome-open');
    document.documentElement.classList.add('portfolio-entered');
    try { sessionStorage.setItem('danmarkPortfolioEnteredSession', '1'); } catch (e) {}
    Array.prototype.forEach.call(document.body.children, function (child) {
      if (child !== screen) child.inert = false;
    });
  }

  if (card) {
    var reduceMotionForCard = false;
    try { reduceMotionForCard = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (!reduceMotionForCard) {
      card.addEventListener('pointermove', function (event) {
        var bounds = card.getBoundingClientRect();
        var x = (event.clientX - bounds.left) / bounds.width;
        var y = (event.clientY - bounds.top) / bounds.height;
        var tiltScale = event.pointerType === 'touch' ? 3.5 : 10;
        var tiltX = (0.5 - y) * tiltScale;
        var tiltY = (x - 0.5) * tiltScale * 1.3;
        card.style.setProperty('--welcome-tilt-x', tiltX.toFixed(2) + 'deg');
        card.style.setProperty('--welcome-tilt-y', tiltY.toFixed(2) + 'deg');
        card.style.setProperty('--welcome-light-x', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--welcome-light-y', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--welcome-tilt-x', '0deg');
        card.style.setProperty('--welcome-tilt-y', '0deg');
        card.style.setProperty('--welcome-light-x', '50%');
        card.style.setProperty('--welcome-light-y', '50%');
      });
    }
  }

  var reducedMotion = false;
  try { reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var startedAt = performance.now();
  var sequenceDuration = reducedMotion ? 0 : 5000;
  var criticalImages = Array.prototype.filter.call(document.images, function (image) {
    return image.getAttribute('loading') !== 'lazy';
  });
  var totalResources = criticalImages.length + 2;
  var completedResources = 0;
  function renderProgress(value) {
    if (progress) progress.setAttribute('aria-valuenow', String(value));
    if (progressFill) progressFill.style.width = value + '%';
    if (percentLabel) percentLabel.textContent = String(value);
  }
  renderProgress(Math.max(1, Math.floor((completedResources / totalResources) * 99)));
  function resourceFinished() {
    completedResources += 1;
  }
  var imageLoads = criticalImages.map(function (image) {
    return new Promise(function (resolve) {
      if (image.complete) return resolve();
      var finish = function () { resolve(); };
      image.addEventListener('load', finish, { once: true });
      image.addEventListener('error', finish, { once: true });
    }).then(function () { if (!image.complete) return; resourceFinished(); });
  });
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  var pageReady = document.readyState === 'complete' ? Promise.resolve() : new Promise(function (resolve) {
    window.addEventListener('load', resolve, { once: true });
  });
  Promise.all([].concat(imageLoads, [fontsReady.then(resourceFinished), pageReady.then(resourceFinished)])).then(function () {
    completedResources = totalResources;
  });
  var bootFinishScheduled = false;
  var bootLines = Array.prototype.slice.call(screen.querySelectorAll('.welcome-line'));
  var lineThresholds = [20, 40, 60, 82];
  function updateBootProgress(now) {
    if (screen.classList.contains('is-leaving')) return;
    var pacedProgress = sequenceDuration === 0 ? 100 : Math.min(100, Math.floor(((now - startedAt) / sequenceDuration) * 100));
    var loadedProgress = Math.min(100, Math.floor((completedResources / totalResources) * 100));
    var value = Math.max(1, Math.min(pacedProgress, loadedProgress));
    renderProgress(value);
    bootLines.forEach(function (line, index) {
      if (value >= (lineThresholds[index] || 100)) line.classList.add('welcome-line-visible');
    });
    if (value >= 100) {
      try { sessionStorage.setItem('danmarkPortfolioEnteredSession', '1'); } catch (e) {}
      if (!bootFinishScheduled) {
        bootFinishScheduled = true;
        window.setTimeout(dismissWelcome, reducedMotion ? 0 : 900);
      }
      return;
    }
    window.requestAnimationFrame(updateBootProgress);
  }
  window.requestAnimationFrame(updateBootProgress);
})();

(function () {
  var overlay = document.createElement('div');
  overlay.className = 'cert-viewer';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = '<button type="button" class="cert-viewer-close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button><figure class="cert-viewer-figure"><img class="cert-viewer-img" alt=""/><figcaption class="cert-viewer-caption"></figcaption></figure>';
  document.body.appendChild(overlay);

  var img = overlay.querySelector('.cert-viewer-img');
  var cap = overlay.querySelector('.cert-viewer-caption');
  var closeBtn = overlay.querySelector('.cert-viewer-close');
  var down = false;
  var moved = false;
  var startX = 0;
  var startY = 0;
  var clearT;

  var certTiltEnabled = false;
  try {
    certTiltEnabled = window.matchMedia('(hover:hover) and (pointer:fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  function addCertTilt(element, strength) {
    if (!certTiltEnabled) return;
    element.addEventListener('pointermove', function (event) {
      var bounds = element.getBoundingClientRect();
      var x = (event.clientX - bounds.left) / bounds.width;
      var y = (event.clientY - bounds.top) / bounds.height;
      element.style.setProperty('--cert-rx', ((.5 - y) * strength).toFixed(2) + 'deg');
      element.style.setProperty('--cert-ry', ((x - .5) * strength * 1.25).toFixed(2) + 'deg');
      element.style.setProperty('--cert-light-x', (x * 100).toFixed(1) + '%');
      element.style.setProperty('--cert-light-y', (y * 100).toFixed(1) + '%');
    });
    element.addEventListener('pointerleave', function () {
      element.style.setProperty('--cert-rx', '0deg');
      element.style.setProperty('--cert-ry', '0deg');
      element.style.setProperty('--cert-light-x', '50%');
      element.style.setProperty('--cert-light-y', '50%');
    });
  }

  addCertTilt(closeBtn, 12);

  function openViewer(item) {
    var thumb = item.querySelector('img');
    if (!thumb) return;
    var title = item.querySelector('h4');
    var source = item.querySelector('p');
    var text = [];
    if (title) text.push(title.textContent.trim());
    if (source) text.push(source.textContent.trim());
    var nextSrc = thumb.currentSrc || thumb.src;
    clearTimeout(clearT);
    img.style.transition = 'none';
    img.style.opacity = '0';
    img.onload = function () {
      img.style.transition = 'opacity .2s ease';
      img.style.opacity = '1';
    };
    img.onerror = function () {
      img.style.transition = 'opacity .2s ease';
      img.style.opacity = '1';
    };
    img.removeAttribute('src');
    img.alt = title ? title.textContent.trim() : 'Certificate';
    cap.textContent = text.join(' - ');
    img.src = nextSrc;
    if (img.complete && img.naturalWidth > 0) {
      img.style.transition = 'opacity .2s ease';
      img.style.opacity = '1';
    }
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cert-open');
  }

  function closeViewer() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cert-open');
    clearTimeout(clearT);
    clearT = setTimeout(function () {
      if (overlay.classList.contains('open')) return;
      img.style.opacity = '0';
      img.removeAttribute('src');
      cap.textContent = '';
    }, 300);
  }

  document.addEventListener('pointerdown', function (e) {
    down = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
  }, true);

  document.addEventListener('pointermove', function (e) {
    if (!down || moved) return;
    if (Math.abs(e.clientX - startX) > 6 || Math.abs(e.clientY - startY) > 6) moved = true;
  }, true);

  document.addEventListener('pointerup', function () { down = false; }, true);
  document.addEventListener('pointercancel', function () { down = false; moved = true; }, true);

  document.addEventListener('click', function (e) {
    if (overlay.classList.contains('open')) return;
    var item = e.target.closest('.cert-item');
    if (!item) return;
    if (moved) { moved = false; return; }
    openViewer(item);
  });

  closeBtn.addEventListener('click', closeViewer);

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay || e.target.classList.contains('cert-viewer-figure')) closeViewer();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeViewer();
  });
})();

;(function () {
  var modal = document.getElementById('fbModal');
  var dialog = modal && modal.querySelector('.fb-dialog');
  if (!modal || !dialog) return;

  var finePointer = false;
  try { finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches; } catch (e) {}
  if (!finePointer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var raf = 0;

  function reset() {
    cancelAnimationFrame(raf);
    dialog.style.setProperty('--fb-rx', '0deg');
    dialog.style.setProperty('--fb-ry', '0deg');
    dialog.style.setProperty('--fb-glow-x', '50%');
    dialog.style.setProperty('--fb-glow-y', '15%');
  }

  dialog.addEventListener('pointermove', function (event) {
    if (event.pointerType === 'touch' || !modal.classList.contains('open')) return;
    var rect = dialog.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    var y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      dialog.style.setProperty('--fb-rx', ((.5 - y) * 5).toFixed(2) + 'deg');
      dialog.style.setProperty('--fb-ry', ((x - .5) * 7).toFixed(2) + 'deg');
      dialog.style.setProperty('--fb-glow-x', (x * 100).toFixed(1) + '%');
      dialog.style.setProperty('--fb-glow-y', (y * 100).toFixed(1) + '%');
    });
  });

  dialog.addEventListener('pointerleave', reset);
  modal.addEventListener('click', function (event) {
    if (event.target === modal || event.target.closest('#fbClose')) reset();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') reset();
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
      'transition:opacity .35s ease,transform .35s ease,filter .35s ease;',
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
      if (!e.isIntersecting) return;
      e.target.classList.add('visible');
      io.unobserve(e.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px 200px 0px' });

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

  root.appendChild(head);
  root.appendChild(rail);

  var oldHead = section.querySelector(':scope > .container');
  if (oldHead) oldHead.remove();
  old.replaceWith(root);

  var stage = document.createElement('div');
  stage.className = 'pc-stage';
  rail.parentNode.insertBefore(stage, rail);
  stage.appendChild(rail);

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
  }

  rail.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
  rail.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
  });

  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    update();
  });
  window.addEventListener('load', function () {
    rail.scrollLeft = 0;
    update();
  });
  rail.scrollLeft = 0;
  update();

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && rail.contains(e.target)) e.stopPropagation();
  }, true);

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

  function endDrag() {
    if (!down) return;
    down = false;
    rail.classList.remove('drag');
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  rail.addEventListener('click', function (e) {
    if (moved) {
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }
  }, true);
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
    var photo = c.querySelector('.testi-avatar') && c.querySelector('.testi-avatar').getAttribute('data-photo');
    var avatar = el('span', 'ts-avatar', photo ? '' : name.charAt(0));
    if (photo) avatar.setAttribute('data-photo', photo);
    head.appendChild(avatar);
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

window.HERO_POINTER = { x: 0, y: 0 };

;(function () {
  var hero = document.querySelector('.hero.hx');
  if (!hero) return;

  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function wide() {
    return window.matchMedia('(min-width: 961px)').matches;
  }

  var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;

  function loop() {
    raf = 0;
    cx += (tx - cx) * 0.08;
    cy += (ty - cy) * 0.08;
    hero.style.setProperty('--hx', cx.toFixed(3));
    hero.style.setProperty('--hy', cy.toFixed(3));
    if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(loop);
  }

  function aim(x, y) {
    tx = x;
    ty = y;
    window.HERO_POINTER.x = x;
    window.HERO_POINTER.y = y;
    if (!raf) raf = requestAnimationFrame(loop);
  }

  if (!fine || reduce) return;

  hero.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !wide()) return;
    var r = hero.getBoundingClientRect();
    aim(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
  }, { passive: true });

  hero.addEventListener('pointerleave', function () { aim(0, 0); });

  var started = false;

  function loadThree(cb) {
    if (window.THREE) { cb(); return; }
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.async = true;
    s.onload = cb;
    document.head.appendChild(s);
  }

  function readAccent() {
    var v = '';
    try { v = getComputedStyle(document.documentElement).getPropertyValue('--fx').trim(); } catch (e) {}
    return v || '#cfd8ff';
  }

  function start() {
    var THREE = window.THREE;
    if (!THREE) return;

    var canvas = document.createElement('canvas');
    canvas.id = 'heroGL';
    canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.firstChild);

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      canvas.remove();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 7;

    var accent = new THREE.Color(readAccent());
    var group = new THREE.Group();
    scene.add(group);

    var ico = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.9, 1),
      new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.26 })
    );
    var inner = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.05, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.55 })
    );
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.7, 0.012, 8, 180),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })
    );
    ring.rotation.x = Math.PI / 2.3;
    var ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.008, 8, 180),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.3 })
    );
    ring2.rotation.y = Math.PI / 2.6;
    ring2.rotation.x = 0.4;

    var N = 700;
    var pos = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      var u = Math.random() * 2 - 1;
      var a = Math.random() * Math.PI * 2;
      var rr = 2.9 + Math.random() * 1.1;
      var s = Math.sqrt(1 - u * u);
      pos[i * 3] = rr * s * Math.cos(a);
      pos[i * 3 + 1] = rr * u;
      pos[i * 3 + 2] = rr * s * Math.sin(a);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.028, transparent: true, opacity: 0.75, sizeAttenuation: true }));

    group.add(ico, inner, ring, ring2, pts);

    function resize() {
      var w = hero.clientWidth;
      var h = hero.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      var vh = 2 * Math.tan((camera.fov * Math.PI / 180) / 2) * camera.position.z;
      var vw = vh * camera.aspect;
      group.position.x = vw * 0.22;
      group.scale.setScalar(0.82);
    }

    var visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
      }, { threshold: 0 }).observe(hero);
    }

    var rx = 0, ry = 0, t0 = performance.now(), first = true;

    function render() {
      requestAnimationFrame(render);
      if (!visible || document.hidden || canvas.offsetParent === null) return;
      var t = (performance.now() - t0) / 1000;
      var p = window.HERO_POINTER;
      rx += (p.y * 0.35 - rx) * 0.05;
      ry += (p.x * 0.6 - ry) * 0.05;
      var sy = window.scrollY || 0;

      group.rotation.x = rx;
      group.rotation.y = ry;
      group.position.y = Math.sin(t * 0.8) * 0.1;

      ico.rotation.y = t * 0.12;
      ico.rotation.x = t * 0.07;
      inner.rotation.y = -t * 0.25;
      inner.rotation.z = t * 0.1;
      ring.rotation.z = t * 0.1;
      ring2.rotation.z = -t * 0.08;
      pts.rotation.y = t * 0.03 + sy * 0.0006;
      pts.rotation.x = sy * 0.0004;

      renderer.render(scene, camera);
      if (first) {
        first = false;
        canvas.classList.add('ready');
      }
    }

    window.addEventListener('resize', resize);
    resize();
    render();
  }

  function tryInit() {
    if (started || !wide()) return;
    started = true;
    loadThree(start);
  }

  window.addEventListener('load', tryInit);
  window.addEventListener('resize', tryInit);
  if (document.readyState === 'complete') tryInit();
})();

;(function () {
  var panel = document.querySelector('#expertise .tech-panel');
  var grid = panel && panel.querySelector('.tech-icon-grid');
  if (!grid) return;

  var boxes = Array.prototype.slice.call(grid.querySelectorAll('.tech-icon-box'));
  var n = boxes.length;
  if (n < 4) return;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var info = boxes.map(function (b) {
    var nm = b.querySelector('.tech-tip-name');
    var tg = b.querySelector('.tech-tip-tag');
    return {
      name: nm ? nm.textContent.trim() : '',
      tag: tg ? tg.textContent.trim() : ''
    };
  });

  panel.classList.add('sphere-on');

  var label = document.createElement('div');
  label.className = 'sphere-label';
  var lb = document.createElement('b');
  var ls = document.createElement('span');
  label.appendChild(lb);
  label.appendChild(ls);
  panel.appendChild(label);

  function setLabel(i) {
    if (i < 0) {
      lb.textContent = 'My Tech Stack';
      ls.textContent = 'Drag to rotate';
    } else {
      lb.textContent = info[i].name;
      ls.textContent = info[i].tag;
    }
  }
  setLabel(-1);

  var base = [];
  var ga = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < n; i++) {
    var y = 1 - (i / (n - 1)) * 2;
    var r = Math.sqrt(Math.max(0, 1 - y * y));
    var th = ga * i;
    base.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }

  var M = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  function mul(a, b) {
    var o = new Array(9);
    for (var rr = 0; rr < 3; rr++) {
      for (var cc = 0; cc < 3; cc++) {
        o[rr * 3 + cc] = a[rr * 3] * b[cc] + a[rr * 3 + 1] * b[3 + cc] + a[rr * 3 + 2] * b[6 + cc];
      }
    }
    return o;
  }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }

  function normalize() {
    var r0 = [M[0], M[1], M[2]];
    var r1 = [M[3], M[4], M[5]];
    var l0 = Math.sqrt(r0[0] * r0[0] + r0[1] * r0[1] + r0[2] * r0[2]) || 1;
    r0 = [r0[0] / l0, r0[1] / l0, r0[2] / l0];
    var d = r0[0] * r1[0] + r0[1] * r1[1] + r0[2] * r1[2];
    r1 = [r1[0] - d * r0[0], r1[1] - d * r0[1], r1[2] - d * r0[2]];
    var l1 = Math.sqrt(r1[0] * r1[0] + r1[1] * r1[1] + r1[2] * r1[2]) || 1;
    r1 = [r1[0] / l1, r1[1] / l1, r1[2] / l1];
    var r2 = [r0[1] * r1[2] - r0[2] * r1[1], r0[2] * r1[0] - r0[0] * r1[2], r0[0] * r1[1] - r0[1] * r1[0]];
    M = [r0[0], r0[1], r0[2], r1[0], r1[1], r1[2], r2[0], r2[1], r2[2]];
  }

  var R = 200;
  var vx = 0, vy = 0;
  var spin = reduce ? 0 : 0.35;
  var curSpin = spin;
  var dragging = false;
  var moved = false;
  var hover = -1;
  var visible = true;
  var last = 0;
  var frames = 0;
  var downX = 0, downY = 0, lastX = 0, lastY = 0, lastT = 0, soundAcc = 0;
  var holdT = 0;

  function layout() {
    var w = grid.clientWidth;
    var ib = boxes[0].offsetWidth || 60;
    if (w) R = Math.max(60, w / 2 - ib / 2 - 4);
  }

  function draw() {
    for (var i = 0; i < n; i++) {
      var p = base[i];
      var x = M[0] * p[0] + M[1] * p[1] + M[2] * p[2];
      var yy = M[3] * p[0] + M[4] * p[1] + M[5] * p[2];
      var z = M[6] * p[0] + M[7] * p[1] + M[8] * p[2];
      var sc = 3 / (4 - z);
      var el = boxes[i];
      el.style.transform = 'translate3d(' + (x * R * sc).toFixed(1) + 'px,' + (yy * R * sc).toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
      el.style.opacity = (0.18 + 0.82 * (z + 1) / 2).toFixed(3);
      el.style.zIndex = String(Math.round((z + 1) * 50));
      el.style.pointerEvents = z > -0.15 ? 'auto' : 'none';
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible || document.hidden) return;

    if (!dragging) {
      var target = hover >= 0 ? 0 : spin;
      curSpin += (target - curSpin) * Math.min(1, dt * 3);
      M = mul(mul(rotX(-vy * dt), rotY((vx + curSpin) * dt)), M);
      var damp = Math.pow(0.04, dt);
      vx *= damp;
      vy *= damp;
    }

    frames++;
    if (frames % 300 === 0) normalize();
    draw();
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    grid.classList.remove('is-drag');
    if (performance.now() - lastT > 80) { vx = 0; vy = 0; }
    vx = Math.max(-6, Math.min(6, vx));
    vy = Math.max(-6, Math.min(6, vy));
  }

  grid.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    moved = false;
    downX = lastX = e.clientX;
    downY = lastY = e.clientY;
    lastT = performance.now();
    vx = 0;
    vy = 0;
    soundAcc = 0;
  });

  grid.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    if (!moved) {
      if (Math.abs(e.clientX - downX) < 6 && Math.abs(e.clientY - downY) < 6) return;
      moved = true;
      grid.classList.add('is-drag');
      try { grid.setPointerCapture(e.pointerId); } catch (err) {}
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
      return;
    }
    var dx = e.clientX - lastX;
    var dy = e.clientY - lastY;
    var now = performance.now();
    var dtm = Math.max(1, now - lastT);
    lastX = e.clientX;
    lastY = e.clientY;
    lastT = now;
    M = mul(mul(rotX(-dy * 0.008), rotY(dx * 0.008)), M);
    vx = vx * 0.6 + (dx * 0.008 / (dtm / 1000)) * 0.4;
    vy = vy * 0.6 + (dy * 0.008 / (dtm / 1000)) * 0.4;
    soundAcc += Math.abs(dx) + Math.abs(dy);
    if (soundAcc > 120) { soundAcc = 0; SFX.tick(); }
    draw();
  });

  grid.addEventListener('pointerup', endDrag);
  grid.addEventListener('pointercancel', endDrag);
  grid.addEventListener('lostpointercapture', endDrag);

  boxes.forEach(function (b, i) {
    b.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      hover = i;
      setLabel(i);
    });
    b.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (hover === i) hover = -1;
      setLabel(-1);
    });
    b.addEventListener('click', function () {
      if (moved) { moved = false; return; }
      hover = i;
      setLabel(i);
      clearTimeout(holdT);
      holdT = setTimeout(function () {
        if (hover === i) { hover = -1; setLabel(-1); }
      }, 2200);
    });
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
    }, { rootMargin: '80px' }).observe(panel);
  }

  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    layout();
  });
  window.addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

  layout();
  draw();
  requestAnimationFrame(frame);
})();

;(function () {
  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (!fine || reduce) return;

  var SEL = '.pc-card, .ts-card';
  var cur = null;
  var raf = 0;
  var ev = null;

  function glare(card) {
    var g = card.querySelector(':scope > .fx-glare');
    if (!g) {
      g = document.createElement('span');
      g.className = 'fx-glare';
      g.setAttribute('aria-hidden', 'true');
      card.appendChild(g);
    }
    return g;
  }

  function reset(card) {
    if (!card) return;
    card.style.removeProperty('transform');
    card.style.removeProperty('transition');
    card.classList.remove('is-tilting');
  }

  function paint() {
    raf = 0;
    if (!ev) return;
    var card = ev.target && ev.target.closest ? ev.target.closest(SEL) : null;

    if (card !== cur) {
      reset(cur);
      cur = card;
      if (cur) {
        glare(cur);
        cur.style.transition = 'transform .12s ease-out, border-color .25s ease';
      }
    }
    if (!cur) return;

    if (window.CERT_DRAGGING || cur.closest('.pc-rail.drag, .ts-rail.drag')) {
      reset(cur);
      cur = null;
      return;
    }

    var r = cur.getBoundingClientRect();
    var x = (ev.clientX - r.left) / r.width;
    var y = (ev.clientY - r.top) / r.height;
    var isPc = cur.classList.contains('pc-card');
    var max = isPc ? 9 : 5;
    var lift = isPc ? -8 : -4;

    cur.style.transform =
      'perspective(1000px) rotateX(' + ((0.5 - y) * 2 * max).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 2 * max).toFixed(2) + 'deg) translateY(' + lift + 'px)';
    cur.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
    cur.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    cur.classList.add('is-tilting');
  }

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    ev = e;
    if (!raf) raf = requestAnimationFrame(paint);
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', function () {
    reset(cur);
    cur = null;
  });
  window.addEventListener('blur', function () {
    reset(cur);
    cur = null;
  });
})();

;(function () {
  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var tiles = Array.prototype.slice.call(document.querySelectorAll('.bento .bt'));

  tiles.forEach(function (t) {
    var link = t.querySelector('.bt-link, .bt-btn');
    var href = link ? link.getAttribute('href') : '';
    if (!href || href.charAt(0) !== '#') return;
    t.classList.add('is-link');
    t.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) return;
      var target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  if (fine && !reduce && tiles.length) {
    var cur = null, raf = 0, ev = null;

    var reset = function (t) {
      if (!t) return;
      t.style.setProperty('--rx', '0deg');
      t.style.setProperty('--ry', '0deg');
      t.classList.remove('is-tilting');
    };

    var paint = function () {
      raf = 0;
      if (!ev) return;
      var t = ev.target && ev.target.closest ? ev.target.closest('.bento .bt') : null;
      if (t !== cur) {
        reset(cur);
        cur = t;
      }
      if (!cur) return;
      var r = cur.getBoundingClientRect();
      var x = (ev.clientX - r.left) / r.width;
      var y = (ev.clientY - r.top) / r.height;
      cur.style.setProperty('--ry', ((x - 0.5) * 10).toFixed(2) + 'deg');
      cur.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
      cur.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      cur.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      cur.classList.add('is-tilting');
    };

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      ev = e;
      if (!raf) raf = requestAnimationFrame(paint);
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', function () {
      reset(cur);
      cur = null;
    });
  }

  var nums = document.querySelectorAll('.bt-stat b[data-count]');
  if (nums.length && 'IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target;
        var end = parseInt(el.getAttribute('data-count'), 10) || 0;
        var t0 = performance.now();
        var dur = 1100;
        function step(now) {
          var p = Math.min((now - t0) / dur, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        }
        el.textContent = '0';
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(nums, function (n) { io.observe(n); });
  }

  var dock = document.getElementById('dock');
  if (dock) {
    var pairs = Array.prototype.slice.call(dock.querySelectorAll('a')).map(function (a) {
      return { a: a, s: document.querySelector(a.getAttribute('href')) };
    }).filter(function (p) { return p.s; });

    var mark = function () {
      if (!pairs.length) return;
      var y = window.scrollY || 0;
      var cur = pairs[0];
      pairs.forEach(function (p) {
        if (p.s.getBoundingClientRect().top <= window.innerHeight * 0.4) cur = p;
      });
      if (window.innerHeight + y >= document.documentElement.scrollHeight - 4) cur = pairs[pairs.length - 1];
      pairs.forEach(function (p) { p.a.classList.toggle('active', p === cur); });
    };

    if (typeof SCROLL_FNS !== 'undefined') SCROLL_FNS.push(mark);
    window.addEventListener('resize', mark);
    window.addEventListener('load', mark);
    mark();
  }
})();

;(function () {
  var rail = document.querySelector('.pc-rail');
  if (!rail) return;
  var cards = Array.prototype.slice.call(rail.querySelectorAll('.pc-card'));
  if (cards.length < 2) return;

  var stage = rail.parentNode;
  var mq = window.matchMedia('(min-width: 701px)');
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var dots = document.createElement('div');
  dots.className = 'pc-dots';

  var prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'cf-arrow cf-prev';
  prev.setAttribute('aria-label', 'Previous project');
  prev.innerHTML = '&#8592;';

  var next = document.createElement('button');
  next.type = 'button';
  next.className = 'cf-arrow cf-next';
  next.setAttribute('aria-label', 'Next project');
  next.innerHTML = '&#8594;';

  stage.appendChild(prev);
  stage.appendChild(next);
  if (stage.parentNode) stage.parentNode.insertBefore(dots, stage.nextSibling);

  var active = 0;
  var raf = 0;

  function stepW() {
    return cards[1].offsetLeft - cards[0].offsetLeft || 1;
  }

  function goTo(i) {
    i = Math.max(0, Math.min(cards.length - 1, i));
    rail.scrollTo({ left: i * stepW(), behavior: reduce ? 'auto' : 'smooth' });
  }

  cards.forEach(function (c, i) {
    var d = document.createElement('button');
    d.type = 'button';
    d.setAttribute('aria-label', 'Go to project ' + (i + 1));
    d.addEventListener('click', function () { goTo(i); });
    dots.appendChild(d);
  });

  prev.addEventListener('click', function () { goTo(active - 1); });
  next.addEventListener('click', function () { goTo(active + 1); });

  function update() {
    raf = 0;
    if (!mq.matches) {
      cards.forEach(function (c) {
        c.style.removeProperty('--sc');
        c.style.removeProperty('--op');
        c.classList.remove('is-active');
      });
      return;
    }
    var pos = rail.scrollLeft / stepW();
    var best = 0;
    var bestD = Infinity;
    cards.forEach(function (c, i) {
      var o = i - pos;
      var a = Math.min(Math.abs(o), 2);
      c.style.setProperty('--sc', (1 - a * 0.1).toFixed(3));
      c.style.setProperty('--op', (1 - a * 0.32).toFixed(3));
      if (Math.abs(o) < bestD) {
        bestD = Math.abs(o);
        best = i;
      }
    });
    active = best;
    cards.forEach(function (c, i) { c.classList.toggle('is-active', i === active); });
    Array.prototype.forEach.call(dots.children, function (d, i) {
      d.setAttribute('aria-current', i === active ? 'true' : 'false');
    });
    prev.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  function queue() {
    if (!raf) raf = requestAnimationFrame(update);
  }

  rail.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  if (mq.addEventListener) mq.addEventListener('change', queue);
  else if (mq.addListener) mq.addListener(queue);
  update();
})();

(function () {
  'use strict';

  var css = `
  .tp-body{
    background:#0a0a0d;
    border:1px solid rgba(255,255,255,.55);
    border-radius:0;
    padding:.9rem 1rem 1rem;
    text-align:left;
    box-shadow:0 14px 34px -8px rgba(0,0,0,.95);
  }
  .tp-body .tech-tip-head{
    display:flex;
    align-items:center;
    justify-content:flex-start;
    gap:.7rem;
  }
  .tp-body .tech-tip-icon{
    width:32px;
    height:32px;
    border-radius:0;
    flex-shrink:0;
    border:1px solid rgba(255,255,255,.3) !important;
    background:#0a0b10 !important;
  }
  .tp-body .tech-tip-icon img,
  .tp-body .tech-tip-icon svg{width:20px;height:20px}
  .tp-body .tech-tip-titles{
    flex:1;
    min-width:0;
    display:flex;
    flex-wrap:nowrap;
    align-items:center;
    justify-content:space-between;
    gap:.5rem;
  }
  .tp-body .tech-tip-name{
    font-family:var(--font-body);
    font-size:1rem;
    font-weight:700;
    color:#ffffff;
    white-space:nowrap;
    flex-shrink:0;
  }
  .tp-body .tech-tip-tag{
    display:inline-block;
    flex-shrink:0;
    margin-left:auto;
    font-family:var(--font-body);
    font-size:.52rem;
    font-weight:700;
    letter-spacing:.04em;
    color:#ffffff;
    background:rgba(255,255,255,.08);
    border:1px solid rgba(255,255,255,.6);
    border-radius:0;
    padding:.25rem .45rem;
    white-space:nowrap;
  }
  .tp-body .tech-tip-desc{
    display:block;
    margin-top:.65rem;
    font-family:var(--font-body);
    font-size:.85rem;
    font-weight:400;
    line-height:1.5;
    color:#ffffff;
    text-align:left;
  }

  .tech-icon-box .tech-tip{display:none !important}
  .orbit-item .orbit-tip{display:none !important}

  .tech-icon-box.tip-open{z-index:60}
  .tech-icon-box.tip-open > .fb-icon{border-color:rgba(255,255,255,.85)}

  #techPopupCard{
    position:fixed;
    top:5.6rem;
    left:50%;
    width:calc(100vw - 32px);
    max-width:480px;
    z-index:1100;
    opacity:0;
    visibility:hidden;
    pointer-events:none;
    border-radius:0;
    transform:translateX(-50%) translateY(-8px);
    transition:opacity .15s ease, visibility .15s;
  }
  #techPopupCard.show{
    opacity:1;
    visibility:visible;
    pointer-events:auto;
    transform:translateX(-50%) translateY(0);
  }
  #techPopupCard.desk,
  #techPopupCard.desk.show{
    width:340px;
    max-width:calc(100vw - 24px);
    transform:none;
    pointer-events:none;
  }
  #techPopupCard .tech-tip-name{font-size:1.05rem}
  #techPopupCard .tech-tip-desc{font-size:.9rem}

  @media (max-width:420px){
    .tp-body .tech-tip-tag{font-size:.48rem;padding:.22rem .35rem}
    #techPopupCard .tech-tip-name{font-size:.95rem}
  }
  `;
  var st = document.createElement('style');
  st.id = 'tech-popup-css';
  st.textContent = css;
  document.head.appendChild(st);

  var boxes = Array.prototype.slice.call(document.querySelectorAll('.tech-icon-box'));
  if (!boxes.length) return;

  var mq = window.matchMedia('(max-width:960px), (pointer:coarse)');
  function isMobile() { return mq.matches; }

  function leftBound() {
    return 12;
  }

  var DESCRIPTIONS = {
    'HTML5': 'The standard markup language that structures web pages, defining headings, text, images, links, and forms.',
    'CSS3': 'Styles and lays out web pages, controlling colors, fonts, spacing, animations, and responsive design across screen sizes.',
    'JavaScript': 'Adds interactivity to the browser, powering dynamic content, user events, form validation, and real-time updates.',
    'Bootstrap': 'A CSS framework with ready-made components and a grid system for building responsive, mobile-first layouts quickly.',
    'Tailwind CSS': 'A utility-first CSS framework that styles interfaces directly in the markup using small, reusable classes.',
    'React': 'A JavaScript library for building fast, interactive user interfaces from reusable components that update efficiently.',
    'PHP': 'A server-side scripting language that handles forms, sessions, and database queries to power dynamic websites.',
    'Laravel': 'A PHP framework with routing, authentication, and database tools that speeds up building secure, well-structured web apps.',
    'Node.js': 'Allows JavaScript to run on backend servers, handling real-time data, web requests, and APIs.',
    'Java': 'A general-purpose, object-oriented language used for desktop apps, backend systems, and Android development.',
    'C#': 'A modern object-oriented language from Microsoft for building desktop, web, and mobile apps on the .NET platform.',
    '.NET MAUI': 'A cross-platform framework for building native Android, iOS, Windows, and macOS apps from a single C# codebase.',
    'ASP.NET': 'A Microsoft web framework for building secure, scalable web apps and APIs using C# and the .NET platform.',
    'MySQL': 'A popular relational database that stores data in tables and lets apps query it quickly using SQL.',
    'SQLite': 'A lightweight, file-based database that runs inside the app without a server, ideal for small projects and local storage.',
    'MongoDB': 'A NoSQL database that stores data as flexible JSON-like documents, great for fast-changing or unstructured data.',
    'Supabase': 'An open-source backend platform built on Postgres that provides a database, authentication, storage, and real-time APIs.',
    'Git': 'A tool that records every code change, letting developers safely test features and undo mistakes.',
    'GitHub': 'A platform for hosting Git repositories online, making it easy to collaborate, review code, and track project changes.',
    'Vercel': 'A cloud platform that deploys and hosts web apps in seconds, with automatic builds and global delivery.',
    'Netlify': 'A hosting platform that builds and deploys websites straight from Git, with a fast global CDN and easy rollbacks.',
    'Render': 'A cloud platform for hosting web services, APIs, and databases with simple automatic deployments from your repository.',
    'InfinityFree': 'A free web hosting service with PHP and MySQL support, handy for publishing and testing websites at no cost.',
    'AeonFree': 'A free web hosting service that supports PHP and MySQL, used to publish and test websites at no cost.',
    'XAMPP': 'A local server package with Apache, MySQL, and PHP that lets developers build and test web apps on their own computer.',
    'VS Code': 'A lightweight, powerful code editor with extensions, debugging, and Git support for writing code in many languages.',
    'Windows 10': 'Microsoft\u2019s desktop operating system, used as the main environment for development, testing, and everyday work.',
    'MX Linux': 'A stable, lightweight Linux distribution used for development, learning the command line, and testing on Linux.',
    'NetBeans': 'A Java IDE with code editing, debugging, and project tools for building desktop and Java applications.',
    'Visual Studio': 'Microsoft\u2019s full-featured IDE for building, debugging, and deploying .NET, C#, and web applications.'
  };

  boxes.forEach(function (box) {
    var nm = box.querySelector('.tech-tip-name');
    var ds = box.querySelector('.tech-tip-desc');
    var key = nm ? nm.textContent.trim() : '';
    if (ds && DESCRIPTIONS[key]) ds.textContent = DESCRIPTIONS[key];
  });

  var card = document.createElement('div');
  card.id = 'techPopupCard';
  card.className = 'tp-body';
  card.setAttribute('role', 'dialog');
  document.body.appendChild(card);

  var openBox = null;
  var anchorEl = null;
  var orbitCard = false;

  function setMobileCard() {
    card.classList.remove('desk');
    card.style.left = '';
    card.style.top = '';
  }

  function positionDeskCard(anchor) {
    var r = anchor.getBoundingClientRect();
    var w = card.offsetWidth;
    var h = card.offsetHeight;
    var vw = document.documentElement.clientWidth;
    var margin = 12;
    var minLeft = leftBound();
    var left = r.left + r.width / 2 - w / 2;
    if (left + w > vw - margin) left = vw - margin - w;
    if (left < minLeft) left = minLeft;
    var top = r.top - h - 12;
    if (top < margin) top = r.bottom + 12;
    card.style.left = left + 'px';
    card.style.top = top + 'px';
  }

  function showCard(html, anchor) {
    card.innerHTML = html;
    anchorEl = anchor;
    if (isMobile()) {
      setMobileCard();
      card.classList.add('show');
    } else {
      card.classList.add('desk');
      card.classList.add('show');
      positionDeskCard(anchor);
    }
  }

  function hideCard() {
    card.classList.remove('show');
    anchorEl = null;
  }

  function tipHtml(box) {
    var tip = box.querySelector('.tech-tip');
    return tip ? tip.innerHTML : '';
  }

  function closeTip() {
    if (openBox) openBox.classList.remove('tip-open');
    openBox = null;
    hideCard();
  }

  function openTip(box) {
    if (openBox && openBox !== box) openBox.classList.remove('tip-open');
    openBox = box;
    orbitCard = false;
    box.classList.add('tip-open');
    showCard(tipHtml(box), box);
  }

  function toggle(box) {
    if (openBox === box) closeTip();
    else openTip(box);
  }

  boxes.forEach(function (box) {
    box.setAttribute('tabindex', '0');
    box.setAttribute('role', 'button');

    var nameEl = box.querySelector('.tech-tip-name');
    if (nameEl) box.setAttribute('aria-label', nameEl.textContent.trim());

    box.addEventListener('mouseenter', function () {
      if (isMobile() || openBox) return;
      orbitCard = false;
      showCard(tipHtml(box), box);
    });

    box.addEventListener('mouseleave', function () {
      if (isMobile() || openBox) return;
      hideCard();
    });

    box.addEventListener('click', function (e) {
      e.stopPropagation();
      toggle(box);
    });

    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle(box);
      }
    });
  });

  document.addEventListener('click', function (e) {
    if (!openBox) return;
    if (e.target && e.target.closest && e.target.closest('.tech-icon-box, .orbit-item')) return;
    closeTip();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeTip();
  });

  function onModeChange() { closeTip(); }
  if (mq.addEventListener) mq.addEventListener('change', onModeChange);
  else if (mq.addListener) mq.addListener(onModeChange);

  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    if (anchorEl && !isMobile()) positionDeskCard(anchorEl);
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      if (anchorEl && !isMobile()) positionDeskCard(anchorEl);
    }, 200);
  });

  var techTips = {};
  boxes.forEach(function (box) {
    var n = box.querySelector('.tech-tip-name');
    var t = box.querySelector('.tech-tip');
    if (n && t) techTips[n.textContent.trim()] = t.innerHTML;
  });

  var orbitItems = Array.prototype.slice.call(document.querySelectorAll('#photoOrbit .orbit-item'));

  orbitItems.forEach(function (it) {
    it.__tpHtml = techTips[it.getAttribute('data-name')] || '';
  });

  function syncOrbitCard() {
    var act = document.querySelector('#photoOrbit .orbit-item.is-active');
    if (act) {
      if (openBox) {
        openBox.classList.remove('tip-open');
        openBox = null;
      }
      if (act.__tpHtml) {
        orbitCard = true;
        showCard(act.__tpHtml, act.querySelector('.stack-badge') || act);
      }
    } else if (orbitCard) {
      hideCard();
      orbitCard = false;
    }
  }
  if ('MutationObserver' in window) {
    var mo = new MutationObserver(syncOrbitCard);
    orbitItems.forEach(function (it) {
      mo.observe(it, { attributes: true, attributeFilter: ['class'] });
    });
  }

  window.addEventListener('scroll', function () {
    if (!anchorEl) return;
    var r = anchorEl.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) {
      if (orbitCard) {
        document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      } else {
        closeTip();
      }
      return;
    }
    if (!isMobile()) positionDeskCard(anchorEl);
  }, { passive: true });
})();

(function () {
  'use strict';

  var st = document.createElement('style');
  st.textContent = `
  #techPopupCard .tp-head{display:flex !important;align-items:center;gap:.7rem;visibility:visible !important;opacity:1 !important}
  #techPopupCard .tp-icon{
    width:32px;height:32px;flex-shrink:0;border-radius:0;
    display:flex !important;align-items:center;justify-content:center;
    background:#0a0b10 !important;
    border:1px solid rgba(255,255,255,.3) !important;
  }
  #techPopupCard .tp-icon img,
  #techPopupCard .tp-icon svg{width:20px;height:20px;object-fit:contain;display:block}
  #techPopupCard .tp-icon:has(> img[alt="Netlify"])::before{font-size:22px}
  #techPopupCard .tp-name{
    flex:1;min-width:0;font:700 1rem var(--font-body);color:#fff !important;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  }
  #techPopupCard .tp-tag{
    flex-shrink:0;font:700 .52rem var(--font-body);letter-spacing:.04em;color:#fff !important;
    background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.6);
    padding:.25rem .45rem;white-space:nowrap;
  }
  #techPopupCard .tp-desc{display:block !important;margin:.65rem 0 0;font:400 .85rem/1.5 var(--font-body);color:#fff !important}
  `;
  document.head.appendChild(st);

  var card = document.getElementById('techPopupCard');
  if (!card) return;

  function rebuild() {
    if (card.querySelector('.tp-head')) return;
    var name = card.querySelector('.tech-tip-name');
    if (!name) return;
    var icon = card.querySelector('.tech-tip-icon');
    var tag  = card.querySelector('.tech-tip-tag');
    var desc = card.querySelector('.tech-tip-desc');

    card.innerHTML =
      '<div class="tp-head">' +
        (icon ? '<span class="tp-icon fb-icon">' + icon.innerHTML + '</span>' : '') +
        '<span class="tp-name">' + name.textContent.trim() + '</span>' +
        (tag ? '<span class="tp-tag">' + tag.textContent.trim() + '</span>' : '') +
      '</div>' +
      '<p class="tp-desc">' + (desc ? desc.textContent.trim() : '') + '</p>';
  }

  new MutationObserver(rebuild).observe(card, { childList: true });
})();

(function () {
  var PROJECTS = {

    'Clinic Compliance & Records Management System': {
      kicker: '// CAPSTONE SYSTEM',
      badge: 'LIVE DEPLOYMENT',
      name: 'HealthSync Clinic Management System',
      intro: 'A full-stack capstone clinic management system for STI College Bacoor. Features a real-time compliance dashboard, Excel and manual record import, scheduled Gmail and Outlook reminders, and a submission review workflow that updates each record automatically.',
      points: [
        ['Real-Time Compliance Dashboard:', 'Live population chart (bar, doughnut or pie), complete and pending counts, and a notification bell that refreshes every 10 seconds with new submissions and scheduled reminder results.'],
        ['Population and Records Management:', 'Separate SHS and Tertiary views for students and teachers, grouped by strand or course, with profile cards, search, archive and restore, plus printable reports.'],
        ['Bulk Import and Smart Validation:', 'Add records by hand or import Excel and CSV files with a downloadable template, numeric ID and email validation, and duplicate detection.'],
        ['Automated Email Reminders:', 'Send or schedule Gmail and Outlook reminders with templates and file attachments; scheduled blasts run automatically and replies from the clinic inbox are matched to the right record.'],
        ['Approval Workflow and Secure Access:', 'The nurse approves or rejects each submission (rejections email the reason back) and approved files mark the record Complete; login uses email OTP and reset links expire in 30 minutes.']
      ],
      tech: [
        'PHP (MySQLi)',
        'MySQL',
        'PHPMailer 7',
        'IMAP Inbox Reader',
        'EmailJS (OTP and Reset)',
        'Chart.js',
        'SheetJS (XLSX Import)',
        'JavaScript ES6+',
        'HTML5 and CSS3'
      ]
    },

    'AI Companion and Quiz Platform': {
      kicker: '// FLAGSHIP AI SYSTEM',
      badge: 'PRIVATE DEPLOYMENT',
      name: 'Julia AI',
      intro: 'A Hello Kitty-themed AI companion engineered by Danmark Rosalejos in September 2026. Features real-time Gemini chat, image generation with FLUX.1 on Cloudflare Workers AI, photo, PDF and link reading, a practice quiz and flashcard engine, and cross-device chat sync.',
      points: [
        ['Streaming AI Companion Chat:', 'Real-time conversation powered by the Gemini API through a secure Cloudflare Worker proxy, with markdown replies, copy-ready code blocks, tables and lists.'],
        ['Autonomous Image Generation:', 'Julia decides on her own when a message is a picture request, then generates the image with FLUX.1 schnell on Cloudflare Workers AI and shows it right in the chat.'],
        ['Multimodal Understanding:', 'Reads photos, PDF and text files, and shared web links; the Worker opens each link, extracts the page text and falls back to a reader service for JavaScript-heavy pages.'],
        ['Practice Quiz and Flashcard Engine:', 'Builds multiple-choice quizzes and flip flashcards from a chat, a file or any topic, with Easy, Average and Hard levels and instant scoring.'],
        ['Cross-Device Sync and Hello Kitty UX:', 'A private sync code keeps chats in step between phone and computer (Cloudflare KV), plus read-aloud replies, feedback buttons and a daily motivation card.']
      ],
      tech: [
        'Google Gemini API',
        'Cloudflare Workers',
        'Cloudflare Workers AI (FLUX.1)',
        'Cloudflare KV',
        'Server-Sent Events Streaming',
        'JavaScript ES6+ (Vanilla)',
        'Custom Markdown Renderer',
        'Web Speech API',
        'HTML5 and CSS3'
      ]
    },

    'AI Resume Review & ATS Scoring System': {
      kicker: '// WEB APP',
      badge: 'LIVE DEPLOYMENT',
      name: 'Resume Analyzer',
      intro: 'A full-stack resume review web app built with Node.js and Tailwind CSS. Features PDF and DOCX upload, AI and ATS readiness scores, rule-based checks, keyword matching against job postings, and section-by-section improvement suggestions.',
      points: [
        ['Drag-and-Drop Resume Upload:', 'Accepts PDF and DOCX files up to 5MB, with an optional job description field that sharpens keyword matching.'],
        ['Dual AI and ATS Scoring:', 'Two animated score rings from 0 to 100, color-coded green, amber or red, so job seekers see their ATS readiness at a glance.'],
        ['Rule-Based ATS Checks:', 'Detects email, phone number, bullet points and section headers, reports the word count, and lists detected issues in the resume.'],
        ['Job-Targeted Keyword Matching:', 'Compares the resume against a pasted job posting to give a keyword match percentage and a list of missing keywords.'],
        ['Structured AI Feedback:', 'Returns strengths, formatting issues, top recommendations and section-by-section advice, shown as clear result cards.']
      ],
      tech: [
        'Node.js (REST API)',
        'Tailwind CSS',
        'JavaScript ES6+ (Fetch API)',
        'HTML5',
        'PDF and DOCX Parsing',
        'AI Feedback API',
        'Render (API Hosting)'
      ]
    },

    'Automated Cloud Database Keep-Alive System': {
      kicker: '// DEVOPS & AUTOMATION',
      badge: 'LIVE DEPLOYMENT',
      image: 'Projects/Bot.png',
      name: 'DanIoPing',
      visitLabel: 'View Live Sentinel Dashboard',
      intro: 'An automated keep-alive system built with Node.js and GitHub Actions. DanIoPing sends a scheduled health-check to the Supabase PostgreSQL database behind the portfolio\u2019s Community Feedback section through PostgREST, so the free-tier project never auto-pauses from inactivity.',
      points: [
        ['Prevents Free-Tier Auto-Pause:', 'A daily GitHub Actions job queries the feedback table so Supabase never reaches its 7-day inactivity limit and the feedback wall stays online.'],
        ['Scheduled and Manual Runs:', 'Runs on a daily cron schedule, can be triggered on demand from the Actions tab, and also supports a local loop mode and a force flag from the command line.'],
        ['Persistent Ping Log:', 'Every check records a UTC timestamp, HTTP status, latency and PASS or FAIL result in a JSON log that keeps the latest 1,000 entries, committed back to the repo by a bot.'],
        ['Live Telemetry Dashboard:', 'A terminal-style console on GitHub Pages reads the log and shows total executions, availability, average latency, the last check and a searchable request history.'],
        ['Zero-Dependency Script:', 'The ping script uses only built-in Node.js modules, so there is nothing to install, and the database key is stored in GitHub Secrets instead of the code.']
      ],
      tech: [
        'Node.js 20 (ESM)',
        'GitHub Actions (Cron)',
        'Supabase (PostgreSQL)',
        'PostgREST API',
        'JavaScript ES6+',
        'JSON Log (pings.json)',
        'HTML5 and CSS3',
        'GitHub Pages'
      ]
    }
  };

  function norm(s) {
    return (s || '').replace(/[\u2018\u2019]/g, "'").replace(/-/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  var LOOKUP = {};
  Object.keys(PROJECTS).forEach(function (k) { LOOKUP[norm(k)] = PROJECTS[k]; });

  var ALIASES = {
    'School Clinic Compliance & Records Management System': 'Clinic Compliance & Records Management System'
  };
  Object.keys(ALIASES).forEach(function (alias) {
    var target = PROJECTS[ALIASES[alias]];
    if (target) LOOKUP[norm(alias)] = target;
  });

  var CANON = {};
  Object.keys(PROJECTS).forEach(function (k) { CANON[norm(k)] = k; });
  Object.keys(ALIASES).forEach(function (a) { CANON[norm(a)] = ALIASES[a]; });
  Array.prototype.forEach.call(
    document.querySelectorAll('.project-card:not([aria-hidden="true"]) .project-card-title'),
    function (t) {
      var canon = CANON[norm(t.textContent)];
      if (canon) t.textContent = canon;

      var proj = canon ? PROJECTS[canon] : null;
      if (proj && proj.image) {
        var card = t.closest('.project-card');
        var pic = card && card.querySelector('.project-img-wrap img');
        if (pic) pic.setAttribute('src', proj.image);
      }
    }
  );

  var RENAMES = {
    'School Clinic Compliance & Records Management System': 'Clinic Compliance & Records Management System'
  };
  Array.prototype.forEach.call(document.querySelectorAll('.project-card-title'), function (el) {
    var t = el.textContent.trim();
    if (RENAMES[t]) el.textContent = RENAMES[t];
  });

  var X_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';
  var ARROW_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';

  var pmStyle = document.createElement('style');
  pmStyle.textContent =
    '.pm-name{font-family:var(--font-mono);font-size:.8rem;font-weight:600;letter-spacing:.06em;color:#a4a7b8;margin-top:.55rem}' +
    '@media(min-width:961px){.pm-name{font-size:clamp(.7rem,1.6vh,.8rem);margin-top:clamp(.3rem,.9vh,.55rem)}}';
  document.head.appendChild(pmStyle);

  var overlay = document.createElement('div');
  overlay.className = 'pm-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'pmTitle');
  overlay.innerHTML =
    '<div class="pm-wrap">' +
      '<div class="pm-top">' +
        '<div class="pm-head">' +
          '<div class="pm-meta"><span class="pm-kicker"></span><span class="pm-badge"></span></div>' +
          '<h2 class="pm-title" id="pmTitle"></h2>' +
          '<p class="pm-name"></p>' +
        '</div>' +
        '<button type="button" class="pm-x" aria-label="Close">' + X_ICON + '</button>' +
      '</div>' +
      '<p class="pm-intro"></p>' +
      '<div class="pm-grid">' +
        '<div class="pm-shot"><img alt=""/></div>' +
        '<div class="pm-info">' +
          '<h4 class="pm-h">// KEY CAPABILITIES &amp; IMPACT</h4>' +
          '<ul class="pm-list"></ul>' +
          '<div class="pm-tech-wrap">' +
            '<h4 class="pm-h">// TECHNOLOGIES &amp; TOOLS</h4>' +
            '<div class="pm-tech"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="pm-actions">' +
        '<button type="button" class="pm-close">Close Overview</button>' +
        '<a class="pm-visit" target="_blank" rel="noopener"></a>' +
      '</div>' +
    '</div>';
  document.body.appendChild(overlay);

  var $ = function (sel) { return overlay.querySelector(sel); };
  var elName = $('.pm-name');
  var elKicker = $('.pm-kicker'), elBadge = $('.pm-badge'), elTitle = $('.pm-title');
  var elIntro = $('.pm-intro'), elImg = $('.pm-shot img'), elList = $('.pm-list');
  var elTechWrap = $('.pm-tech-wrap'), elTech = $('.pm-tech'), elVisit = $('.pm-visit');
  var elX = $('.pm-x'), elClose = $('.pm-close');
  var lastFocus = null;

  function fill(card) {
    var titleEl = card.querySelector('.project-card-title');
    var cardTitle = titleEl ? titleEl.textContent.trim() : '';
    overlay.classList.toggle('pm-ai-resume', norm(cardTitle) === norm('AI Resume Review & ATS Scoring System'));
    overlay.classList.toggle('pm-automated-db', norm(cardTitle) === norm('Automated Cloud Database Keep-Alive System'));
    var descEl = card.querySelector('.project-card-desc');
    var imgEl = card.querySelector('.project-img-wrap img');
    var linkEl = card.querySelector('.project-link-icon');
    var href = linkEl ? linkEl.getAttribute('href') : '';
    var isPrivate = !href || href === '#' || (linkEl && linkEl.classList.contains('project-link-locked'));

    var d = LOOKUP[norm(cardTitle)] || {
      kicker: '// PROJECT',
      badge: isPrivate ? 'PRIVATE DEPLOYMENT' : 'LIVE DEPLOYMENT',
      name: '',
      intro: descEl ? descEl.textContent.trim() : '',
      points: [],
      tech: []
    };

    elKicker.textContent = d.kicker;
    elBadge.textContent = d.badge;
    elBadge.classList.toggle('is-private', !!isPrivate);

    elTitle.textContent = cardTitle || d.name;
    if (d.name && norm(d.name) !== norm(cardTitle)) {
      elName.textContent = d.name;
      elName.style.display = '';
    } else {
      elName.textContent = '';
      elName.style.display = 'none';
    }
    elIntro.textContent = d.intro;

    if (imgEl) {
      elImg.src = imgEl.getAttribute('src');
      elImg.alt = imgEl.getAttribute('alt') || cardTitle;
    }

    elList.innerHTML = '';
    d.points.forEach(function (p) {
      var li = document.createElement('li');
      var strong = document.createElement('strong');
      strong.textContent = p[0];
      li.appendChild(strong);
      li.appendChild(document.createTextNode(' ' + p[1]));
      elList.appendChild(li);
    });
    elList.style.display = d.points.length ? '' : 'none';
    var firstHeading = overlay.querySelector('.pm-info > .pm-h');
    if (firstHeading) firstHeading.style.display = d.points.length ? '' : 'none';

    elTech.innerHTML = '';
    d.tech.forEach(function (t) {
      var chip = document.createElement('span');
      chip.className = 'pm-chip';
      chip.textContent = t;
      elTech.appendChild(chip);
    });
    elTechWrap.style.display = d.tech.length ? '' : 'none';

    elVisit.classList.remove('is-disabled');
    elVisit.removeAttribute('aria-disabled');
    if (isPrivate) {
      elVisit.setAttribute('href', 'contact.html');
      elVisit.removeAttribute('target');
      elVisit.innerHTML = 'Inquire About ' + (d.name || cardTitle) + ' ' + ARROW_ICON;
    } else {
      elVisit.setAttribute('href', href);
      elVisit.setAttribute('target', '_blank');
      elVisit.innerHTML = (d.visitLabel || 'Visit Live Site') + ' ' + ARROW_ICON;
    }
  }

  function openOverlay(card) {
    lastFocus = document.activeElement;
    fill(card);
    overlay.scrollTop = 0;
    overlay.classList.add('open');
    document.body.classList.add('pm-open');
    setTimeout(function () { try { elX.focus({ preventScroll: true }); } catch (e) {} }, 50);
  }

  function closeOverlay() {
    if (!overlay.classList.contains('open')) return;
    overlay.classList.remove('open');
    document.body.classList.remove('pm-open');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  elX.addEventListener('click', closeOverlay);
  elClose.addEventListener('click', closeOverlay);
  elVisit.addEventListener('click', function (e) {
    if (elVisit.classList.contains('is-disabled')) e.preventDefault();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeOverlay();
  });

  var cards = Array.prototype.slice.call(document.querySelectorAll('.project-card:not([aria-hidden="true"])'));
  cards.forEach(function (c) {
    c.setAttribute('tabindex', '0');
    c.setAttribute('role', 'button');
    c.addEventListener('keydown', function (e) {
      if (e.target !== c) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openOverlay(c);
      }
    });
  });

  document.addEventListener('click', function (e) {
    var card = e.target && e.target.closest ? e.target.closest('.project-card') : null;
    if (!card || card.getAttribute('aria-hidden') === 'true') return;
    if (e.target.closest('.project-link-icon')) {
      e.preventDefault();
      e.stopPropagation();
      try { if (window.SFX && SFX.click) SFX.click(); } catch (err) {}
    }
    openOverlay(card);
  }, true);
})();

(function () {
  var SUPABASE_URL = 'https://clwfpsfitruokqrxfoyt.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_ve9e-w9WgQKLfrvC-1DVRQ_VpCcKP0E';
  var TABLE = 'feedback';
  var LIMIT = 1000;
  var LIKED_KEY = 'fb_liked';
  var POST_KEY = 'fb_last_post';
  var COOLDOWN = 60000;

  var grid = document.getElementById('fbGrid');
  var empty = document.getElementById('fbEmpty');
  var openBtn = document.getElementById('fbOpen');
  var modal = document.getElementById('fbModal');
  var closeBtn = document.getElementById('fbClose');
  var form = document.getElementById('fbForm');
  var nameEl = document.getElementById('fbName');
  var affEl = document.getElementById('fbAff');
  var msgEl = document.getElementById('fbMsg');
  var honeyEl = document.getElementById('fbWebsite');
  var rateEl = document.getElementById('fbRate');
  var statusEl = document.getElementById('fbStatus');
  var submitBtn = document.getElementById('fbSubmit');
  if (!grid || !modal || !form) return;

  var TOUCH = false;
  try { TOUCH = window.matchMedia('(pointer: coarse)').matches; } catch (e) { TOUCH = false; }

  var configured = /^https?:\/\//.test(SUPABASE_URL) && SUPABASE_KEY.indexOf('YOUR_') !== 0;
  var rating = 5;
  var openedAt = 0;
  var liked = [];
  try { liked = JSON.parse(localStorage.getItem(LIKED_KEY) || '[]'); } catch (e) { liked = []; }
  if (!Array.isArray(liked)) liked = [];

  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 6.91-1.01L12 2z"/></svg>';
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';

  function api(path, opts) {
    opts = opts || {};
    var headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
    if (SUPABASE_KEY.indexOf('eyJ') === 0) headers.Authorization = 'Bearer ' + SUPABASE_KEY;
    if (opts.prefer) headers.Prefer = opts.prefer;
    return fetch(SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/' + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error('http ' + res.status);
      return res.json();
    });
  }

  function mk(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function fmtDate(v) {
    var d = new Date(v);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function saveLiked() {
    try { localStorage.setItem(LIKED_KEY, JSON.stringify(liked)); } catch (e) {}
  }

  function buildCard(item) {
    var card = mk('article', 'fb-card');
    card.setAttribute('data-pinned', item.pinned ? '1' : '0');
    var name = String(item.name || 'Anonymous');
    if (name.trim().toLowerCase() === 'benedict') card.classList.add('fb-card-benedict');
    var role = item.affiliation ? String(item.affiliation) : 'Visitor';
    var stars = Math.max(1, Math.min(5, parseInt(item.rating, 10) || 5));

    var avatar = mk('div', 'fb-avatar', name.charAt(0).toUpperCase());
    if (name.trim().toLowerCase() === 'danmark') avatar.classList.add('fb-avatar-owner');
    var bubble = mk('div', 'fb-bubble');
    var top = mk('div', 'fb-card-top');

    var who = mk('div', 'fb-who');
    who.appendChild(mk('div', 'fb-name', name));
    who.appendChild(mk('div', 'fb-role', role));
    top.appendChild(who);

    var starWrap = mk('div', 'fb-stars');
    starWrap.setAttribute('aria-label', 'Rated ' + stars + ' out of 5');
    for (var i = 1; i <= 5; i++) {
      var holder = document.createElement('span');
      holder.innerHTML = STAR;
      var svg = holder.firstChild;
      if (i > stars) svg.setAttribute('class', 'off');
      starWrap.appendChild(svg);
    }
    top.appendChild(starWrap);
    bubble.appendChild(top);

    var text = mk('p', 'fb-text', '\u201C' + String(item.message || '') + '\u201D');
    text.addEventListener('click', function () {
      if (text.classList.contains('more')) text.classList.toggle('open');
    });
    bubble.appendChild(text);

    var foot = mk('div', 'fb-foot');
    foot.appendChild(mk('span', 'fb-date', fmtDate(item.created_at)));

    var likeBtn = mk('button', 'fb-like');
    likeBtn.type = 'button';
    likeBtn.setAttribute('aria-label', 'Like this feedback');
    likeBtn.innerHTML = HEART;
    var count = mk('span', 'fb-like-count', String(item.likes || 0));
    likeBtn.appendChild(count);
    if (liked.indexOf(item.id) !== -1) likeBtn.classList.add('liked');

    likeBtn.addEventListener('click', function () {
      if (likeBtn.disabled || !configured) return;
      var isLiked = liked.indexOf(item.id) !== -1;
      likeBtn.disabled = true;
      api('rpc/' + (isLiked ? 'unlike_feedback' : 'like_feedback'), { method: 'POST', body: { fid: item.id } })
        .then(function (n) {
          var next = typeof n === 'number' ? n : Math.max(0, (item.likes || 0) + (isLiked ? -1 : 1));
          item.likes = next;
          count.textContent = String(next);
          if (isLiked) {
            liked = liked.filter(function (x) { return x !== item.id; });
            likeBtn.classList.remove('liked');
          } else {
            liked.push(item.id);
            likeBtn.classList.add('liked');
          }
          saveLiked();
        })
        .catch(function () {})
        .then(function () { likeBtn.disabled = false; });
    });

    foot.appendChild(likeBtn);
    card.appendChild(avatar);
    card.appendChild(bubble);
    card.appendChild(foot);
    return card;
  }

  function markMore() {
    Array.prototype.forEach.call(grid.querySelectorAll('.fb-text'), function (t) {
      if (!t.classList.contains('open') && t.scrollHeight > t.clientHeight + 1) t.classList.add('more');
    });
  }
  window.addEventListener('resize', markMore);
  window.addEventListener('load', markMore);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(markMore);

  function showEmpty(text) {
    empty.textContent = text;
    empty.hidden = false;
  }

  function loadFeedback() {
    if (!configured) {
      showEmpty('Feedback is not available yet.');
      return;
    }
    showEmpty('Loading feedback\u2026');
    api(TABLE + '?select=*&order=pinned.desc,created_at.desc&limit=' + LIMIT)
      .then(function (rows) {
        grid.innerHTML = '';
        if (!rows || !rows.length) {
          showEmpty('No feedback yet. Be the first to leave one!');
          return;
        }
        empty.hidden = true;
        rows.forEach(function (row) { grid.appendChild(buildCard(row)); });
        markMore();
      })
      .catch(function () {
        showEmpty('Could not load feedback right now.');
      });
  }

  function paintRate(n) {
    Array.prototype.forEach.call(rateEl.children, function (b, i) {
      b.classList.toggle('on', i < n);
      b.setAttribute('aria-checked', (i + 1) === rating ? 'true' : 'false');
    });
  }

  (function buildRate() {
    rateEl.setAttribute('role', 'radiogroup');
    rateEl.setAttribute('aria-label', 'Rating');
    for (var i = 1; i <= 5; i++) {
      (function (n) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-label', n + ' star' + (n > 1 ? 's' : ''));
        b.innerHTML = STAR;
        b.addEventListener('mouseenter', function () { paintRate(n); });
        b.addEventListener('focus', function () { paintRate(n); });
        b.addEventListener('click', function () { rating = n; paintRate(rating); });
        rateEl.appendChild(b);
      })(i);
    }
    rateEl.addEventListener('mouseleave', function () { paintRate(rating); });
    rateEl.addEventListener('focusout', function () { paintRate(rating); });
    paintRate(rating);
  })();

  function setStatus(text, kind) {
    statusEl.textContent = text || '';
    statusEl.className = 'fb-status' + (kind ? ' ' + kind : '');
  }

  var lockY = 0;

  function currentY() {
    return window.pageYOffset || document.documentElement.scrollTop || 0;
  }

  function keepScroll() {
    if (TOUCH) return;
    if (Math.abs(currentY() - lockY) > 1) {
      window.scrollTo({ top: lockY, left: 0, behavior: 'instant' });
    }
  }

  function openModal() {
    setStatus('');
    openedAt = Date.now();
    lockY = currentY();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    if (TOUCH) return;
    setTimeout(function () {
      try { nameEl.focus({ preventScroll: true }); } catch (err) { nameEl.focus(); }
      keepScroll();
    }, 60);
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  window.addEventListener('scroll', function () {
    if (modal.classList.contains('open')) keepScroll();
  }, { passive: true });

  function blockOutside(e) {
    if (!modal.classList.contains('open')) return;
    if (e.target && e.target.closest && e.target.closest('.fb-dialog')) return;
    e.preventDefault();
  }
  modal.addEventListener('wheel', blockOutside, { passive: false });
  if (!TOUCH) modal.addEventListener('touchmove', blockOutside, { passive: false });

  openBtn.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!configured) { setStatus('Feedback is not available yet.', 'err'); return; }

    var name = nameEl.value.trim();
    var aff = affEl.value.trim();
    var msg = msgEl.value.trim();

    if (honeyEl && honeyEl.value) return;
    if (!name || !msg) { setStatus('Please fill in your name and message.', 'err'); return; }
    if (Date.now() - openedAt < 2500) { setStatus('Please take a moment to write your message.', 'err'); return; }

    var last = 0;
    try { last = parseInt(localStorage.getItem(POST_KEY) || '0', 10) || 0; } catch (err) { last = 0; }
    if (Date.now() - last < COOLDOWN) { setStatus('Please wait a minute before posting again.', 'err'); return; }

    submitBtn.disabled = true;
    setStatus('Posting\u2026');

    api(TABLE + '?select=*', {
      method: 'POST',
      prefer: 'return=representation',
      body: { name: name.slice(0, 40), affiliation: aff ? aff.slice(0, 40) : null, rating: rating, message: msg.slice(0, 500) }
    })
      .then(function (rows) {
        var row = rows && rows[0];
        try { localStorage.setItem(POST_KEY, String(Date.now())); } catch (err) {}
        if (row) {
          empty.hidden = true;
          var firstUnpinned = null;
          for (var i = 0; i < grid.children.length; i++) {
            if (grid.children[i].getAttribute('data-pinned') !== '1') { firstUnpinned = grid.children[i]; break; }
          }
          grid.insertBefore(buildCard(row), firstUnpinned);
          while (grid.children.length > LIMIT) grid.removeChild(grid.lastChild);
          markMore();
        }
        form.reset();
        rating = 5;
        paintRate(rating);
        setStatus('Thank you for your feedback!', 'ok');
        setTimeout(closeModal, 900);
      })
      .catch(function () {
        setStatus('Could not post right now. Please try again.', 'err');
      })
      .then(function () { submitBtn.disabled = false; });
  });

  loadFeedback();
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
  var cols = Array.prototype.slice.call(document.querySelectorAll('#education .edu-col'));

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
      var year = col.querySelector('.edu-year');
      it.appendChild(el('p', 'jt-year', year ? year.textContent.trim() : ''));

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
    var cards = list.map(function (o) {
      var p = o.querySelector('p');
      var h = o.querySelector('h4');
      var im = o.querySelector('img');
      return {
        o: o,
        prov: p ? p.textContent.trim() : '',
        title: h ? h.textContent.replace(/\s*Certificate$/i, '').trim() : '',
        src: im ? im.getAttribute('src') : ''
      };
    });

    var croot = el('div', 'jx cert-gallery');
    croot.appendChild(head('Certificates & milestones', cards.length + ' credentials'));
    var all = [];
    cards.forEach(function (c) {
      var idx = all.push(c.o) - 1;
      var b = el('button', 'jc');
      b.type = 'button';
      b.setAttribute('data-i', idx);
      b.setAttribute('aria-label', 'View ' + c.title + ' certificate');
      var img = el('img');
      img.src = c.src;
      img.alt = '';
      img.draggable = false;
      b.appendChild(img);
      b.appendChild(el('span', 'jc-t', c.title));
      b.appendChild(el('span', 'jc-p', c.prov));
      croot.appendChild(b);
    });

    csec.appendChild(croot);

    croot.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.jc') : null;
      var o = b ? all[b.getAttribute('data-i')] : null;
      if (o) o.click();
    });

    tilt(croot);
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
      var avatarSource = s.querySelector('.ts-avatar');
      var starsSource = s.querySelector('.ts-stars');
      var c = el('article', 'tq-c');
      var inn = el('div', 'tq-in');
      var top = el('div', 'tq-top');
      if (starsSource) top.appendChild(starsSource.cloneNode(true));
      top.appendChild(el('span', 'tq-quote-mark', '“'));
      var quoteText = text ? text.textContent.trim().replace(/^“|”$/g, '') : '';
      inn.appendChild(top);
      inn.appendChild(el('p', 'tq-text', quoteText));
      var author = el('div', 'tq-author');
      if (avatarSource) {
        var avatar = avatarSource.cloneNode(true);
        var photo = avatarSource.getAttribute('data-photo');
        if (photo) {
          avatar.textContent = '';
          avatar.style.backgroundImage = 'url("' + photo + '")';
          avatar.classList.add('has-photo');
        }
        author.appendChild(avatar);
      }
      var identity = el('div', 'tq-identity');
      identity.appendChild(el('p', 'tq-name', name ? name.textContent.trim() : ''));
      if (role && role.textContent.trim()) identity.appendChild(el('p', 'tq-role', role.textContent.trim()));
      author.appendChild(identity);
      inn.appendChild(author);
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
    c.style.transform = 'perspective(900px) rotateX(' + (-y * 8).toFixed(2) + 'deg) rotateY(' + (x * 8).toFixed(2) + 'deg) translateZ(16px) scale(1.02)';
  }, { passive: true });

  grid.addEventListener('pointerleave', function () {
    reset(cur);
    cur = null;
  });
})();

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
        r.visible = en[en.length - 1].isIntersecting;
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

;(function () {
  var hero = document.querySelector('.hero.hx');
  var stage = document.getElementById('photoStage');
  var portrait = hero && hero.querySelector('.portrait-img');
  if (!hero || !stage || !portrait) return;

  var CY = 0.52;
  var RX = 0.2;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var RINGS = [
    { r: 1, tilt: 0.42, roll: -0.05, speed: 0.22, names: ['HTML5', 'CSS3', 'JavaScript', 'PHP', 'Node.js', 'React', 'Bootstrap', 'Laravel'] },
    { r: 0.78, tilt: 0.54, roll: 0.07, speed: -0.3, names: ['Java', 'MySQL', 'Git', 'Tailwind CSS', 'MongoDB', 'Supabase', 'C#'] }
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
    var orbitScale = window.innerWidth <= 480 ? 0.34 : window.innerWidth <= 760 ? 0.32 : window.innerWidth <= 1100 ? 0.19 : 0.17;
    R = Math.min(pr.height * orbitScale, cx - 10, W - cx - 10);
    if (R < 40) R = 40;

    cbx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cfx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cbx.clearRect(0, 0, W, H);
    cfx.clearRect(0, 0, W, H);
    cbx.lineWidth = 1.1;
    cbx.strokeStyle = 'rgba(255,255,255,.48)';
    cfx.lineWidth = 1.2;
    cfx.strokeStyle = 'rgba(255,255,255,.72)';
    cfx.shadowColor = 'rgba(255,255,255,.4)';
    cfx.shadowBlur = 5;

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
    if (!back.isConnected) return;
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
      visible = en[en.length - 1].isIntersecting;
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

;(function () {
  var reduce = false;
  var fine = false;
  try {
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  } catch (e) {}

  var touchTimers = new WeakMap();

  function attach(card) {
    if (card.__depthReady) return;
    card.__depthReady = true;

    if (!reduce && fine) {
      card.setAttribute('data-tilt', '4');
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      }, { passive: true });
      card.addEventListener('pointerleave', function () {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      });
      return;
    }

    card.addEventListener('pointerdown', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--gx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
      card.classList.add('is-touched');
      clearTimeout(touchTimers.get(card));
      touchTimers.set(card, setTimeout(function () {
        card.classList.remove('is-touched');
      }, 420));
    }, { passive: true });
  }

  function scan(root) {
    if (root.matches && root.matches('.fb-card')) attach(root);
    if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll('.fb-card'), attach);
  }

  scan(document);
  if ('MutationObserver' in window && document.getElementById('fbGrid')) {
    new MutationObserver(function (records) {
      records.forEach(function (record) {
        Array.prototype.forEach.call(record.addedNodes, function (node) {
          if (node.nodeType === 1) scan(node);
        });
      });
    }).observe(document.getElementById('fbGrid'), { childList: true });
  }
})();

;(function () {
  var selector = '.pc-card,.pj-row,.jt-card,.jc,.tq-in,.fb-card,.cx-card,.tech-icon-box';
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var depthObserver = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-depth-visible');
      depthObserver.unobserve(entry.target);
    });
  }, { threshold: .12, rootMargin: '0px 0px -6% 0px' }) : null;

  function watch(node) {
    if (node.__depthObserved) return;
    node.__depthObserved = true;
    if (reduce || !depthObserver) {
      node.classList.add('is-depth-visible');
      return;
    }
    depthObserver.observe(node);
  }

  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.matches(selector)) watch(node);
    Array.prototype.forEach.call(node.querySelectorAll(selector), watch);
  }

  scan(document.documentElement);
  if ('MutationObserver' in window && document.body) {
    new MutationObserver(function (records) {
      records.forEach(function (record) {
        Array.prototype.forEach.call(record.addedNodes, scan);
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
})();

;(function () {
  var section = document.getElementById('projects');
  var source = section && section.querySelector(':scope > .pc');
  if (!section || !source) return;

  var cards = Array.prototype.slice.call(source.querySelectorAll('.pc-card'));
  if (!cards.length) return;

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  var list = make('div', 'pj');
  var head = make('div', 'pj-head');
  head.appendChild(make('h2', '', 'Selected Works'));

  var side = make('p', 'pj-side');
  side.appendChild(document.createTextNode(cards.length + ' projects'));
  var github = source.querySelector('.pc-git');
  if (github) {
    var link = make('a', 'pj-git', 'More on GitHub');
    link.href = github.href;
    link.target = '_blank';
    link.rel = 'noopener';
    side.appendChild(link);
  }
  head.appendChild(side);
  list.appendChild(head);

  var rows = make('div', 'pj-list');
  var previewImage = null;
  var preview = null;
  var activeRow = null;
  var latestPointer = null;
  var previewFrame = 0;
  var finePointer = false;
  try { finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}

  if (finePointer) {
    preview = make('figure', 'pj-preview');
    preview.setAttribute('aria-hidden', 'true');
    previewImage = document.createElement('img');
    previewImage.alt = '';
    preview.appendChild(previewImage);
  }

  function placePreview() {
    previewFrame = 0;
    if (!preview || !activeRow || !latestPointer) return;
    var e = latestPointer;
    var width = preview.offsetWidth;
    var height = preview.offsetHeight;
    var left = e.clientX + 26;
    var top = e.clientY - height * .38;
    if (left + width > window.innerWidth - 12) left = e.clientX - width - 26;
    top = Math.max(12, Math.min(top, window.innerHeight - height - 12));
    preview.style.left = Math.max(12, left) + 'px';
    preview.style.top = top + 'px';
    var bounds = activeRow.getBoundingClientRect();
    var x = (e.clientX - bounds.left) / Math.max(bounds.width, 1);
    var y = (e.clientY - bounds.top) / Math.max(bounds.height, 1);
    preview.style.setProperty('--preview-rx', ((.5 - y) * 13).toFixed(2) + 'deg');
    preview.style.setProperty('--preview-ry', ((x - .5) * 17).toFixed(2) + 'deg');
  }

  function movePreview(row, e) {
    if (!preview) return;
    activeRow = row;
    latestPointer = e;
    preview.classList.add('open');
    if (!previewFrame) previewFrame = requestAnimationFrame(placePreview);
  }

  function hidePreview() {
    activeRow = null;
    latestPointer = null;
    if (preview) preview.classList.remove('open');
  }

  cards.forEach(function (card) {
    var title = card.querySelector('h3');
    var image = card.querySelector('img');
    var more = card.querySelector('.pc-more');
    var name = title ? title.textContent.trim() : 'Project details';
    var row = make('article', 'pj-row');

    if (image) {
      var thumb = image.cloneNode(false);
      thumb.className = 'pj-thumb';
      thumb.alt = '';
      thumb.loading = 'lazy';
      row.appendChild(thumb);
      row.__previewSrc = image.currentSrc || image.src;
    }

    row.appendChild(make('h3', 'pj-title', name));
    var meta = make('div', 'pj-meta');
    var tags = make('div', 'pj-tags');
    Array.prototype.forEach.call(card.querySelectorAll('.pc-tags span'), function (tag) {
      tags.appendChild(make('span', '', tag.textContent.trim()));
    });
    meta.appendChild(tags);

    var details = make('button', 'pj-details', 'Details');
    details.type = 'button';
    details.setAttribute('aria-label', 'Open details for ' + name);
    details.addEventListener('click', function () {
      if (more) more.click();
    });
    meta.appendChild(details);
    row.appendChild(meta);
    if (finePointer && row.__previewSrc) {
      row.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse') {
          previewImage.src = row.__previewSrc;
          movePreview(row, e);
        }
      });
      row.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse') movePreview(row, e);
      }, { passive: true });
      row.addEventListener('pointerleave', hidePreview);
    }
    rows.appendChild(row);
  });

  list.appendChild(rows);
  source.classList.add('pc-source');
  source.setAttribute('aria-hidden', 'true');
  section.insertBefore(list, source);
  if (preview) document.body.appendChild(preview);
})();

;(function () {
  var wrap = document.querySelector('.hero.hx .photo-wrap');
  var img = wrap && wrap.querySelector('.portrait-img');
  if (!img) return;

  var names = ['HTML5', 'CSS3', 'JavaScript', 'React', 'Tailwind CSS', 'Node.js', 'PHP', 'MySQL', 'Supabase', 'Git', 'Bootstrap', 'Java', 'Laravel', 'C#'];
  var boxes = Array.prototype.slice.call(document.querySelectorAll('#expertise .tech-icon-box'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function make(cls) {
    var n = document.createElement('div');
    n.className = cls;
    return n;
  }

  var orbit = make('dx-orbit');
  var back = make('dx-ring back');
  var front = make('dx-ring front');
  orbit.setAttribute('aria-hidden', 'true');
  orbit.appendChild(back);
  orbit.appendChild(front);

  var chips = [];
  names.forEach(function (name) {
    var box = boxes.filter(function (b) {
      var t = b.querySelector('.tech-tip-name');
      return t && t.textContent.trim() === name;
    })[0];
    var icon = box && box.querySelector(':scope > .fb-icon img, :scope > .fb-icon svg');
    if (!icon) return;
    var chip = make('dx-chip');
    var copy = icon.cloneNode(true);
    copy.removeAttribute('style');
    if (copy.tagName === 'IMG') copy.loading = 'eager';
    chip.appendChild(copy);
    orbit.appendChild(chip);
    chips.push(chip);
  });
  wrap.appendChild(orbit);

  var angle = 0;
  var last = 0;

  function frame(now) {
    if (!orbit.isConnected) return;
    requestAnimationFrame(frame);
    if (!reduce && last) angle += Math.min(now - last, 48) * 0.00022;
    last = now;

    var ratio = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0.747;
    var w = Math.min(img.offsetWidth, img.offsetHeight * ratio);
    var h = w / ratio;
    var cx = img.offsetLeft + img.offsetWidth / 2;
    var cy = img.offsetTop + img.offsetHeight - h * 0.46;
    var rx = w * 0.46;
    var ry = h * 0.085;

    [back, front].forEach(function (r) {
      r.style.left = cx - rx + 'px';
      r.style.top = cy - ry + 'px';
      r.style.width = rx * 2 + 'px';
      r.style.height = ry * 2 + 'px';
    });

    chips.forEach(function (chip, i) {
      var a = angle + i / chips.length * Math.PI * 2;
      var depth = Math.sin(a);
      var x = cx + Math.cos(a) * rx;
      var y = cy + depth * ry;
      chip.style.zIndex = depth >= 0 ? 3 : 0;
      chip.style.opacity = (0.75 + depth * 0.25).toFixed(2);
      chip.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%) scale(' + (0.92 + depth * 0.12).toFixed(3) + ')';
    });
  }

  requestAnimationFrame(frame);
})();

;(function () {
  var wrap = document.querySelector('.hero.hx .photo-wrap');
  var img = wrap && wrap.querySelector('.portrait-img');
  if (!img) return;

  var boxes = Array.prototype.slice.call(document.querySelectorAll('#expertise .tech-icon-box'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function make(cls) {
    var n = document.createElement('div');
    n.className = cls;
    return n;
  }

  var orbit = make('dx-orbit');
  orbit.setAttribute('aria-hidden', 'true');

  var rings = [
    { roll: -0.14, phase: 0, names: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Tailwind CSS', 'Bootstrap', 'Laravel'] },
    { roll: 0.14, phase: Math.PI / 5, names: ['Node.js', 'PHP', 'MySQL', 'Supabase', 'Git', 'Java', 'C#'] }
  ];

  rings.forEach(function (ring) {
    ring.back = make('dx-ring back');
    ring.front = make('dx-ring front');
    orbit.appendChild(ring.back);
    orbit.appendChild(ring.front);
    ring.chips = [];
    ring.names.forEach(function (name) {
      var box = boxes.filter(function (b) {
        var t = b.querySelector('.tech-tip-name');
        return t && t.textContent.trim() === name;
      })[0];
      var icon = box && box.querySelector(':scope > .fb-icon img, :scope > .fb-icon svg');
      if (!icon) return;
      var chip = make('dx-chip');
      var copy = icon.cloneNode(true);
      copy.removeAttribute('style');
      if (copy.tagName === 'IMG') copy.loading = 'eager';
      chip.appendChild(copy);
      orbit.appendChild(chip);
      ring.chips.push(chip);
    });
  });
  wrap.appendChild(orbit);

  var angle = 0;
  var last = 0;

  function frame(now) {
    if (!orbit.isConnected) return;
    requestAnimationFrame(frame);
    if (!reduce && last) angle += Math.min(now - last, 48) * 0.00022;
    last = now;

    var ratio = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0.747;
    var w = Math.min(img.offsetWidth, img.offsetHeight * ratio);
    var h = w / ratio;
    var cx = img.offsetLeft + img.offsetWidth / 2;
    var cy = img.offsetTop + img.offsetHeight - h * 0.46;
    var rx = w * 0.46;
    var ry = h * 0.085;

    rings.forEach(function (ring) {
      [ring.back, ring.front].forEach(function (r) {
        r.style.left = cx - rx + 'px';
        r.style.top = cy - ry + 'px';
        r.style.width = rx * 2 + 'px';
        r.style.height = ry * 2 + 'px';
        r.style.transform = 'rotate(' + ring.roll + 'rad)';
      });

      var cos = Math.cos(ring.roll);
      var sin = Math.sin(ring.roll);

      ring.chips.forEach(function (chip, i) {
        var a = angle + ring.phase + i / ring.chips.length * Math.PI * 2;
        var depth = Math.sin(a);
        var px = Math.cos(a) * rx;
        var py = depth * ry;
        var x = cx + px * cos - py * sin;
        var y = cy + px * sin + py * cos;
        chip.style.zIndex = depth >= 0 ? 3 : 0;
        chip.style.opacity = (0.75 + depth * 0.25).toFixed(2);
        chip.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%) scale(' + (0.92 + depth * 0.12).toFixed(3) + ')';
      });
    });
  }

  requestAnimationFrame(frame);
})();

;(function () {
  var wrap = document.querySelector('.hero.hx .photo-wrap');
  var img = wrap && wrap.querySelector('.portrait-img');
  if (!img) return;

  var st = document.createElement('style');
  st.textContent =
    'html body .hero.hx .hr-layer,html body .hero.hx .dx-orbit{display:none!important}' +
    '.sx-orbit{position:absolute;inset:0;pointer-events:none}' +
    '.sx-lines{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;fill:none}' +
    '.sx-back{z-index:0;stroke:rgba(255,255,255,.48);stroke-width:1.1}' +
    '.sx-front{z-index:2;stroke:rgba(255,255,255,.75);stroke-width:1.2;filter:drop-shadow(0 0 4px rgba(255,255,255,.45))}' +
    '.sx-chip{position:absolute;left:0;top:0;width:32px;height:32px}' +
    '.sx-chip img,.sx-chip svg{display:block;width:100%;height:100%;object-fit:contain}' +
    '@media(max-width:960px){.sx-chip{width:23px;height:23px}}';
  document.head.appendChild(st);

  Array.prototype.forEach.call(document.querySelectorAll('.hero.hx .hr-layer,.hero.hx .dx-orbit,.sx-orbit'), function (n) {
    n.remove();
  });

  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var boxes = Array.prototype.slice.call(document.querySelectorAll('#expertise .tech-icon-box'));
  var names = ['HTML5', 'CSS3', 'JavaScript', 'React', 'Tailwind CSS', 'Node.js', 'PHP', 'MySQL', 'Supabase', 'Git', 'Bootstrap', 'Java', 'Laravel', 'C#'];
  var rings = [
    { r: 1, roll: -0.12 },
    { r: 0.92, roll: 0.12 }
  ];
  var tilt = 0.42;

  var orbit = document.createElement('div');
  orbit.className = 'sx-orbit';
  orbit.setAttribute('aria-hidden', 'true');

  function layer(cls) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'sx-lines ' + cls);
    orbit.appendChild(s);
    return rings.map(function () {
      var p = document.createElementNS(NS, 'path');
      s.appendChild(p);
      return p;
    });
  }

  var backs = layer('sx-back');
  var fronts = layer('sx-front');

  var chips = [];
  names.forEach(function (name) {
    var box = boxes.filter(function (b) {
      var t = b.querySelector('.tech-tip-name');
      return t && t.textContent.trim() === name;
    })[0];
    var icon = box && box.querySelector(':scope > .fb-icon img, :scope > .fb-icon svg');
    if (!icon) return;
    var chip = document.createElement('div');
    chip.className = 'sx-chip';
    var copy = icon.cloneNode(true);
    copy.removeAttribute('style');
    if (copy.tagName === 'IMG') copy.loading = 'eager';
    chip.appendChild(copy);
    orbit.appendChild(chip);
    chips.push(chip);
  });
  wrap.appendChild(orbit);

  var cx = 0, cy = 0, R = 0, key = '', angle = 0, last = 0;

  function place(ring, a) {
    var r = R * ring.r;
    var s = Math.sin(a);
    var x = r * Math.cos(a);
    var y = r * s * Math.sin(tilt);
    var z = r * s * Math.cos(tilt);
    var c = Math.cos(ring.roll);
    var n = Math.sin(ring.roll);
    var k = 1100 / (1100 - z);
    return { x: cx + (x * c - y * n) * k, y: cy + (x * n + y * c) * k, z: s, k: k };
  }

  function arc(ring, from) {
    var d = '';
    for (var i = 0; i <= 60; i++) {
      var p = place(ring, from + i / 60 * Math.PI);
      d += (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    }
    return d;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!reduce && last) angle += Math.min(now - last, 48) * 0.00022;
    last = now;

    var ratio = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0.747;
    var w = Math.min(img.offsetWidth, img.offsetHeight * ratio);
    var h = w / ratio;
    cx = img.offsetLeft + img.offsetWidth / 2;
    cy = img.offsetTop + img.offsetHeight - h * 0.53;
    R = w * 0.46;

    var next = [cx, cy, R].join();
    if (next !== key) {
      key = next;
      rings.forEach(function (ring, i) {
        fronts[i].setAttribute('d', arc(ring, 0));
        backs[i].setAttribute('d', arc(ring, Math.PI));
      });
    }

    chips.forEach(function (chip, i) {
      var p = place(rings[0], angle + i / chips.length * Math.PI * 2);
      chip.style.zIndex = p.z >= 0 ? 3 : 0;
      chip.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + p.k.toFixed(3) + ')';
    });
  }

  requestAnimationFrame(frame);
})();

;(function () {
  var card = document.querySelector('.hero.hx .hx-card');
  var left = document.querySelector('.hero.hx .hx-left');
  if (!card || !left) return;
  card.classList.add('hx-pill');
  left.insertBefore(card, left.firstChild);
})();

;(function () {
  var section = document.getElementById('expertise');
  if (!section) return;
  var boxes = Array.prototype.slice.call(section.querySelectorAll('.tech-icon-box'));
  if (!boxes.length) return;

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var order = ['HTML5', 'CSS3', 'Tailwind CSS', 'JavaScript', 'Bootstrap', 'React', 'PHP', 'Laravel', 'Node.js', 'Java', 'C#', '.NET MAUI', 'ASP.NET', 'MySQL', 'SQLite', 'MongoDB', 'Supabase', 'Git', 'GitHub', 'Vercel'];

  var data = boxes.map(function (b) {
    function text(s) {
      var n = b.querySelector(s);
      return n ? n.textContent.trim() : '';
    }
    return {
      name: text('.tech-tip-name'),
      tag: text('.tech-tip-tag'),
      desc: text('.tech-tip-desc'),
      icon: b.querySelector(':scope > .fb-icon img, :scope > .fb-icon svg')
    };
  }).filter(function (d) { return d.icon; });

  function rank(d) {
    var i = order.indexOf(d.name);
    return i < 0 ? order.length : i;
  }
  data.sort(function (a, b) { return rank(a) - rank(b); });

  function icon(d) {
    var c = d.icon.cloneNode(true);
    c.removeAttribute('style');
    c.removeAttribute('width');
    c.removeAttribute('height');
    if (c.tagName === 'IMG') c.loading = 'eager';
    if (/^(GitHub|Vercel|Render|MX Linux)$/.test(d.name)) c.classList.add('inv');
    return c;
  }

  var root = make('div', 'kx');
  root.appendChild(make('h2', '', 'Technical Stacks'));
  root.appendChild(make('p', '', 'Hover or tap an icon to see what it does.'));
  var grid = make('div', 'kx-grid');
  root.appendChild(grid);

  var pop = make('div', 'kx-pop');
  pop.setAttribute('role', 'tooltip');
  var card = make('div', 'kx-card');
  pop.appendChild(card);
  document.body.appendChild(pop);

  var active = null;
  var pinned = false;

  function close() {
    if (active) {
      active.classList.remove('on');
      active.style.removeProperty('--rx');
      active.style.removeProperty('--ry');
    }
    active = null;
    pinned = false;
    pop.classList.remove('open');
  }

  function open(key, d) {
    if (active === key) return;
    close();
    active = key;
    key.classList.add('on');
    card.textContent = '';
    var top = make('div', 'kx-top');
    var holder = make('span', 'kx-ico');
    holder.appendChild(icon(d));
    var title = make('div');
    title.appendChild(make('b', '', d.name));
    title.appendChild(make('small', '', d.tag));
    top.appendChild(holder);
    top.appendChild(title);
    card.appendChild(top);
    card.appendChild(make('p', '', d.desc));
    var r = key.getBoundingClientRect();
    var w = pop.offsetWidth;
    var h = pop.offsetHeight;
    var y = r.top - h - 22;
    if (y < 12) y = r.bottom + 18;
    pop.style.left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12)) + 'px';
    pop.style.top = y + 'px';
    void pop.offsetWidth;
    pop.classList.add('open');
  }

  data.forEach(function (d, i) {
    var cell = make('div', 'kx-cell');
    cell.style.setProperty('--d', (i * 0.035).toFixed(3) + 's');
    var key = make('button', 'kx-key');
    key.type = 'button';
    key.setAttribute('aria-label', d.name);
    key.appendChild(icon(d));
    cell.appendChild(key);
    grid.appendChild(cell);

    key.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse' && !pinned) open(key, d);
    });
    key.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || active !== key) return;
      var r = key.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      [key, card].forEach(function (n) {
        n.style.setProperty('--ry', (x * 26).toFixed(1) + 'deg');
        n.style.setProperty('--rx', (-y * 26).toFixed(1) + 'deg');
      });
    });
    key.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse' && !pinned) close();
    });
    key.addEventListener('click', function () {
      if (active === key && pinned) {
        close();
        return;
      }
      open(key, d);
      pinned = true;
    });
  });

  section.appendChild(root);

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting) return;
      Array.prototype.forEach.call(grid.children, function (c) { c.classList.add('in'); });
      io.disconnect();
    }, { threshold: 0.15 });
    io.observe(grid);
  } else {
    Array.prototype.forEach.call(grid.children, function (c) { c.classList.add('in'); });
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.kx-key')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });
  window.addEventListener('scroll', close, { passive: true });
  window.addEventListener('resize', close);
})();

;(function () {
  var section = document.getElementById('projects');
  if (!section) return;
  var sources = Array.prototype.slice.call(section.querySelectorAll('.pc-card'));
  if (!sources.length) return;

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tilt(el, power) {
    if (!fine || reduce) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      var y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', ((x - 0.5) * power).toFixed(1) + 'deg');
      el.style.setProperty('--rx', ((0.5 - y) * power).toFixed(1) + 'deg');
      el.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
      el.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
    }, { passive: true });
    el.addEventListener('pointerleave', function () {
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
    });
  }

  var root = make('div', 'wx');
  root.appendChild(make('h2', '', 'Selected Works'));
  var grid = make('div', 'wx-grid');
  root.appendChild(grid);

  sources.forEach(function (source, i) {
    var title = source.querySelector('h3').textContent.trim();
    var image = source.querySelector('img');
    var more = source.querySelector('.pc-more');
    var cell = make('div', 'wx-cell');
    cell.style.setProperty('--d', (i * 0.12).toFixed(2) + 's');
    var card = make('article', 'wx-card');
    var shot = make('div', 'wx-shot');
    var img = make('img');
    img.src = image.getAttribute('src');
    img.alt = image.alt;
    img.draggable = false;
    shot.appendChild(img);
    var btn = make('button', 'wx-btn', 'View project');
    btn.type = 'button';
    btn.appendChild(make('small', '', /AI Companion/.test(title) ? 'PRIVATE' : 'LIVE'));
    card.appendChild(shot);
    card.appendChild(make('h3', '', title));
    card.appendChild(make('p', '', source.querySelector('.pc-desc').textContent.trim()));
    card.appendChild(btn);
    card.addEventListener('click', function () { more.click(); });
    tilt(card, 16);
    cell.appendChild(card);
    grid.appendChild(cell);
  });

  section.appendChild(root);

  var shotBox = document.querySelector('.pm-overlay .pm-shot');
  if (shotBox) tilt(shotBox, 14);

  function show() {
    Array.prototype.forEach.call(grid.children, function (c) { c.classList.add('in'); });
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting) return;
      show();
      io.disconnect();
    }, { threshold: 0.1 });
    io.observe(grid);
  } else {
    show();
  }
})();

;(function () {
  var section = document.getElementById('certificates');
  if (!section) return;
  var items = Array.prototype.slice.call(section.querySelectorAll('.cert-grid .cert-item'));
  if (!items.length) return;

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var root = make('div', 'zx');
  root.appendChild(make('h2', '', 'Programming Certifications'));
  root.appendChild(make('p', '', 'Drag or swipe to explore. Click a certificate to view it.'));
  section.appendChild(root);

  var half = Math.ceil(items.length / 2);
  var rows = [build(items.slice(0, half), -1), build(items.slice(half), 1)];

  function build(list, dir) {
    var row = make('div', 'zx-row');
    root.appendChild(row);
    var cards = [];
    var offset = 0, step = 290, drag = false, moved = 0, lastX = 0, speed = 0, hover = false;

    function add(item, clone) {
      var card = make('button', 'zx-card');
      card.type = 'button';
      if (clone) card.tabIndex = -1;
      var inner = make('span', 'zx-in');
      var frame = make('span', 'zx-frame');
      var img = make('img');
      img.src = item.querySelector('img').getAttribute('src');
      img.alt = '';
      img.draggable = false;
      frame.appendChild(img);
      inner.appendChild(frame);
      inner.appendChild(make('b', '', item.querySelector('h4').textContent.trim()));
      inner.appendChild(make('small', '', item.querySelector('p').textContent.trim()));
      card.appendChild(inner);
      row.appendChild(card);
      cards.push(card);

      card.addEventListener('click', function () {
        if (moved < 6) item.click();
      });
      if (fine && !reduce) {
        card.addEventListener('pointermove', function (e) {
          var r = inner.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width;
          var y = (e.clientY - r.top) / r.height;
          inner.style.setProperty('--ry', ((x - 0.5) * 20).toFixed(1) + 'deg');
          inner.style.setProperty('--rx', ((0.5 - y) * 20).toFixed(1) + 'deg');
          inner.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
          inner.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
        }, { passive: true });
        card.addEventListener('pointerleave', function () {
          inner.style.removeProperty('--rx');
          inner.style.removeProperty('--ry');
        });
      }
    }

    list.forEach(function (item) { add(item, false); });
    var needed = Math.ceil(window.screen.width / 220) + 3;
    while (cards.length < needed) list.forEach(function (item) { add(item, true); });

    row.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = true;
      moved = 0;
      speed = 0;
      lastX = e.clientX;
    });
    row.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      offset += dx;
      speed = dx;
      if (moved >= 6 && !row.classList.contains('drag')) {
        row.classList.add('drag');
        row.setPointerCapture(e.pointerId);
      }
    });
    function end() {
      drag = false;
      row.classList.remove('drag');
    }
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
    row.addEventListener('pointerenter', function (e) { hover = e.pointerType === 'mouse'; });
    row.addEventListener('pointerleave', function () {
      hover = false;
      if (!row.classList.contains('drag')) end();
    });

    return {
      el: row,
      visible: true,
      tick: function (dt) {
        var width = row.clientWidth;
        step = cards[0].offsetWidth + 20;
        var total = step * cards.length;
        if (!drag) {
          if (!reduce && !hover) offset += dir * dt * 0.04;
          offset += speed;
          speed *= 0.92;
          if (Math.abs(speed) < 0.05) speed = 0;
        }
        cards.forEach(function (card, i) {
          var x = (((i * step + offset) % total) + total) % total - total / 2;
          var t = Math.max(-1.4, Math.min(1.4, x / (width / 2 || 1)));
          card.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + (60 - t * t * 190).toFixed(1) + 'px) rotateY(' + (-t * 32).toFixed(1) + 'deg)';
          card.style.zIndex = Math.round(100 - Math.abs(t) * 50);
          card.style.opacity = Math.max(0, 1 - Math.abs(t) * 0.45).toFixed(2);
        });
      }
    };
  }

  if ('IntersectionObserver' in window) {
    rows.forEach(function (r) {
      new IntersectionObserver(function (en) { r.visible = en[en.length - 1].isIntersecting; }).observe(r.el);
    });
  }

  var last = 0;
  function loop(now) {
    var dt = Math.min(48, last ? now - last : 16);
    last = now;
    rows.forEach(function (r) { if (r.visible) r.tick(dt); });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

;(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('#certificates .cert-grid .cert-item img'));

  items.forEach(function (original) {
    var src = original.getAttribute('src');
    if (!/simplilearn|freecodecamp|Cognitive/i.test(src)) return;
    var source = new Image();
    source.onload = function () {
      var scale = Math.min(1, 1400 / source.naturalWidth);
      var w = Math.round(source.naturalWidth * scale);
      var h = Math.round(source.naturalHeight * scale);
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(source, 0, 0, w, h);
      var data = ctx.getImageData(0, 0, w, h).data;

      function blank(start, step, count) {
        var marks = 0;
        for (var i = 0; i < count; i++) {
          var p = (start + i * step) * 4;
          if (data[p + 3] > 10 && (data[p] < 238 || data[p + 1] < 238 || data[p + 2] < 238)) marks++;
        }
        return marks <= count * 0.01;
      }

      var top = 0, bottom = h - 1, left = 0, right = w - 1;
      while (top < bottom && blank(top * w, 1, w)) top++;
      while (bottom > top && blank(bottom * w, 1, w)) bottom--;
      while (left < right && blank(left, w, h)) left++;
      while (right > left && blank(right, w, h)) right--;

      var cut = document.createElement('canvas');
      cut.width = right - left + 1;
      cut.height = bottom - top + 1;
      cut.getContext('2d').drawImage(canvas, left, top, cut.width, cut.height, 0, 0, cut.width, cut.height);
      var url = cut.toDataURL('image/png');
      original.src = url;
      Array.prototype.forEach.call(document.querySelectorAll('.zx-frame img'), function (img) {
        if (img.getAttribute('src') === src) img.src = url;
      });
    };
    source.src = src;
  });
})();

;(function () {
  var section = document.getElementById('education');
  if (!section) return;
  var cols = Array.prototype.slice.call(section.querySelectorAll('.edu-col'));
  if (!cols.length) return;

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function read(parent, selector) {
    var n = parent.querySelector(selector);
    return n ? n.textContent.trim() : '';
  }

  var root = make('div', 'ux');
  root.appendChild(make('h2', '', 'Education & Milestones'));
  var grid = make('div', 'ux-grid');
  root.appendChild(grid);

  cols.forEach(function (col, i) {
    var wrap = make('div', 'ux-col');
    wrap.style.setProperty('--d', (i * 0.3) + 's');
    wrap.appendChild(make('span', 'ux-year', read(col, '.edu-year')));
    wrap.appendChild(make('span', 'ux-beam'));
    wrap.appendChild(make('span', 'ux-gem'));
    var card = make('article', 'ux-card');
    card.appendChild(make('h3', '', read(col, '.edu-school h3')));
    card.appendChild(make('p', '', read(col, '.edu-course')));
    card.appendChild(make('span', '', read(col, '.edu-range').toUpperCase()));
    var list = make('div', 'ux-list');

    Array.prototype.forEach.call(col.querySelectorAll('.edu-item'), function (li) {
      var item = make('div', 'ux-item');
      var title = read(li, '.edu-item-title');
      item.appendChild(make('b', '', title));
      item.appendChild(make('small', '', read(li, '.edu-item-meta')));
      if (/techtalk/i.test(title)) {
        var button = make('button', '', 'View certificate');
        button.type = 'button';
        button.addEventListener('click', function () {
          var talk = document.querySelector('#certificates .cert-grid img[src*="Techtalk"]');
          if (talk) talk.closest('.cert-item').click();
        });
        item.appendChild(button);
      }
      list.appendChild(item);
    });

    card.appendChild(list);
    wrap.appendChild(card);
    grid.appendChild(wrap);

    if (fine && !reduce) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(1) + 'deg');
        card.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(1) + 'deg');
        card.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
        card.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
      }, { passive: true });
      card.addEventListener('pointerleave', function () {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      });
    }
  });

  section.appendChild(root);

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting) return;
      root.classList.add('in');
      io.disconnect();
    }, { threshold: 0.1 });
    io.observe(grid);
  } else {
    root.classList.add('in');
  }
})();

;(function () {
  var old = document.querySelector('#education .ux');
  if (!old) return;
  var cols = Array.prototype.slice.call(old.querySelectorAll('.ux-col'));
  if (!cols.length) return;

  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var root = make('div', 'ux fd');
  root.appendChild(make('h2', '', 'Education & Milestones'));
  var stack = make('div', 'fd-stack');
  root.appendChild(stack);

  var folders = [];

  function setOpen(index) {
    stack.classList.toggle('has-open', index > -1);
    folders.forEach(function (f, i) {
      var on = i === index;
      f.el.classList.toggle('on', on);
      f.head.setAttribute('aria-expanded', on ? 'true' : 'false');
      f.chev.textContent = on ? '\u2212' : '+';
    });
    try { if (window.SFX) window.SFX.shuffle(); } catch (e) {}
  }

  cols.forEach(function (col, i) {
    var year = col.querySelector('.ux-year');
    var school = col.querySelector('h3');
    var course = col.querySelector('.ux-card > p');
    var range = col.querySelector('.ux-card > span');

    var el = make('article', 'fd-f');
    var head = make('button', 'fd-head');
    head.type = 'button';
    head.setAttribute('aria-expanded', 'false');

    var titles = make('span', 'fd-title');
    titles.appendChild(make('b', '', school ? school.textContent.trim() : ''));
    titles.appendChild(make('small', '', range ? range.textContent.trim() : ''));
    var chev = make('span', 'fd-chev', '+');

    head.appendChild(make('span', 'fd-tab', year ? year.textContent.trim() : ''));
    head.appendChild(titles);
    head.appendChild(chev);

    var panel = make('div', 'fd-panel');
    var inner = make('div', 'fd-inner');
    inner.appendChild(make('p', 'fd-course', course ? course.textContent.trim() : ''));
    var list = make('div', 'fd-list');

    Array.prototype.forEach.call(col.querySelectorAll('.ux-item'), function (item, k) {
      var card = make('div', 'fd-card');
      card.style.setProperty('--k', k);
      var title = item.querySelector('b');
      var meta = item.querySelector('small');
      var cert = item.querySelector('button');
      card.appendChild(make('b', '', title ? title.textContent.trim() : ''));
      if (meta) card.appendChild(make('small', '', meta.textContent.trim()));
      if (cert) {
        var btn = make('button', 'fd-cert', 'View certificate');
        btn.type = 'button';
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          cert.click();
        });
        card.appendChild(btn);
      }
      if (fine && !reduce) {
        card.addEventListener('pointermove', function (e) {
          var r = card.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width;
          var y = (e.clientY - r.top) / r.height;
          card.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(1) + 'deg');
          card.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(1) + 'deg');
          card.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
          card.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
        }, { passive: true });
        card.addEventListener('pointerleave', function () {
          card.style.removeProperty('--rx');
          card.style.removeProperty('--ry');
        });
      }
      list.appendChild(card);
    });

    inner.appendChild(list);
    panel.appendChild(inner);
    el.appendChild(head);
    el.appendChild(panel);
    stack.appendChild(el);

    var entry = { el: el, head: head, chev: chev };
    folders.push(entry);

    head.addEventListener('click', function () {
      setOpen(el.classList.contains('on') ? -1 : i);
    });
  });

  old.parentNode.insertBefore(root, old);
  old.remove();

  var opened = false;
  function reveal() {
    if (opened) return;
    opened = true;
    root.classList.add('in');
    setOpen(folders.length - 1);
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting) return;
      reveal();
      io.disconnect();
    }, { threshold: 0.2 });
    io.observe(stack);
  } else {
    reveal();
  }
})();

;(function () {
  var sec = document.getElementById('education');
  if (!sec) return;
  var src = Array.prototype.slice.call(sec.querySelectorAll('.edu-col'));
  if (!src.length) return;

  Array.prototype.forEach.call(sec.querySelectorAll('.ux, .fd, .tl'), function (n) { n.remove(); });

  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function read(parent, selector) {
    var n = parent.querySelector(selector);
    return n ? n.textContent.trim() : '';
  }

  var root = make('div', 'ux tl');
  root.appendChild(make('h2', '', 'Education & Milestones'));
  var grid = make('div', 'tl-grid');
  grid.style.setProperty('--n', src.length);
  root.appendChild(grid);

  src.forEach(function (col, i) {
    var wrap = make('article', 'tl-col');
    wrap.style.setProperty('--d', (i * 0.35).toFixed(2) + 's');
    if (i === src.length - 1) wrap.classList.add('is-last');

    wrap.appendChild(make('span', 'tl-year', read(col, '.edu-year')));

    var rail = make('div', 'tl-rail');
    rail.appendChild(make('span', 'tl-line'));
    rail.appendChild(make('span', 'tl-node'));
    wrap.appendChild(rail);

    var body = make('div', 'tl-body');
    body.style.setProperty('--gx', '50%');
    body.style.setProperty('--gy', '0%');
    body.appendChild(make('h3', 'tl-school', read(col, '.edu-school h3')));
    body.appendChild(make('p', 'tl-course', read(col, '.edu-course')));
    body.appendChild(make('p', 'tl-range', read(col, '.edu-range')));

    var list = make('div', 'tl-list');
    Array.prototype.forEach.call(col.querySelectorAll('.edu-item'), function (li, k) {
      var item = make('div', 'tl-item');
      item.style.setProperty('--k', k);
      var title = read(li, '.edu-item-title');
      item.appendChild(make('b', '', title));
      var meta = read(li, '.edu-item-meta');
      if (meta) item.appendChild(make('small', '', meta));
      if (/techtalk/i.test(title)) {
        var btn = make('button', 'tl-cert', 'View certificate');
        btn.type = 'button';
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          var img = document.querySelector('#certificates img[src*="Techtalk"]');
          var holder = img && img.closest('.cert-item, .zx-card');
          if (holder) holder.click();
        });
        item.appendChild(btn);
      }
      list.appendChild(item);
    });
    body.appendChild(list);
    wrap.appendChild(body);
    grid.appendChild(wrap);

    if (fine && !reduce) {
      body.addEventListener('pointermove', function (e) {
        var r = body.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        body.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg');
        body.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
        body.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
        body.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
      }, { passive: true });
      body.addEventListener('pointerleave', function () {
        body.style.removeProperty('--rx');
        body.style.removeProperty('--ry');
      });
    }
  });

  sec.appendChild(root);

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting) return;
      root.classList.add('in');
      io.disconnect();
    }, { threshold: 0.12 });
    io.observe(grid);
  } else {
    root.classList.add('in');
  }
})();

;(function () {
  var sec = document.getElementById('testimonials');
  var stage = sec && sec.querySelector('.tq-stage');
  if (!stage) return;

  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var cards = Array.prototype.slice.call(stage.querySelectorAll('.tq-c'));

  ['pointerdown', 'click'].forEach(function (evt) {
    stage.addEventListener(evt, function (e) {
      e.stopImmediatePropagation();
    }, true);
  });

  var note = sec.querySelector('.jx-note');
  if (note) note.textContent = cards.length + ' people';

  cards.forEach(function (c, i) {
    c.style.setProperty('--i', i);
    var inner = c.querySelector('.tq-in');
    if (!inner) return;
    inner.setAttribute('data-tilt', '0');
    if (!fine || reduce) return;

    inner.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      e.stopPropagation();
      var r = inner.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      var y = (e.clientY - r.top) / r.height;
      inner.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(2) + 'deg');
      inner.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg');
      inner.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
      inner.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
    });

    inner.addEventListener('pointerleave', function () {
      inner.style.removeProperty('--rx');
      inner.style.removeProperty('--ry');
    });
  });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting) return;
      stage.classList.add('tg-in');
      io.disconnect();
    }, { threshold: 0.15 });
    io.observe(stage);
  } else {
    stage.classList.add('tg-in');
  }
})();

;(function () {
  var panel = document.querySelector('.cmsg-panel');
  if (!panel) return;

  var fine = false, reduce = false;
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var parts = panel.querySelectorAll('.cmsg-panel-head, .cmsg-row, .cmsg-field, .cmsg-btn');
  Array.prototype.forEach.call(parts, function (el, i) {
    el.style.setProperty('--k', i);
  });

  function tilt(box, maxX, maxY) {
    if (!fine || reduce || !box) return;
    box.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = box.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      var y = (e.clientY - r.top) / r.height;
      box.style.setProperty('--ry', ((x - 0.5) * maxX).toFixed(2) + 'deg');
      box.style.setProperty('--rx', ((0.5 - y) * maxY).toFixed(2) + 'deg');
      box.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
      box.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
    }, { passive: true });
    box.addEventListener('pointerleave', function () {
      box.style.removeProperty('--rx');
      box.style.removeProperty('--ry');
    });
  }

  tilt(panel, 6, 5);
  tilt(document.querySelector('.cmsg-social-panel'), 8, 6);

  Array.prototype.forEach.call(panel.querySelectorAll('input, textarea'), function (f) {
    f.addEventListener('focus', function () {
      var wrap = f.closest('.cmsg-field');
      if (wrap) wrap.classList.add('is-focus');
      try { if (window.SFX) window.SFX.tick(); } catch (e) {}
    });
    f.addEventListener('blur', function () {
      var wrap = f.closest('.cmsg-field');
      if (wrap) wrap.classList.remove('is-focus');
    });
  });

  var layout = document.querySelector('.cmsg-layout');
  if (layout) {
    requestAnimationFrame(function () { layout.classList.add('cm-in'); });
  }
})();

;(function () {
  var header = document.getElementById('header');
  if (!header) return;

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var desk = window.matchMedia('(min-width: 1101px) and (hover: hover) and (pointer: fine)');
  var SEL = '#nav a, .logo';
  var items = Array.prototype.slice.call(header.querySelectorAll(SEL));

  items.forEach(function (el, i) { el.style.setProperty('--i', i); });
  if (reduce) return;

  function reset(el) {
    el.style.setProperty('--lx', '0deg');
    el.style.setProperty('--ly', '0deg');
    el.classList.remove('snav-press');
  }

  header.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !desk.matches) return;
    var el = e.target.closest ? e.target.closest(SEL) : null;
    if (!el) return;
    var r = el.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width;
    var y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ly', ((x - 0.5) * 22).toFixed(1) + 'deg');
    el.style.setProperty('--lx', ((0.5 - y) * 18).toFixed(1) + 'deg');
    el.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
    el.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
  }, { passive: true });

  header.addEventListener('pointerout', function (e) {
    var el = e.target.closest ? e.target.closest(SEL) : null;
    if (!el || el.contains(e.relatedTarget)) return;
    reset(el);
  });

  header.addEventListener('pointerleave', function () { items.forEach(reset); });

  header.addEventListener('pointerdown', function (e) {
    var el = e.target.closest ? e.target.closest(SEL) : null;
    if (el) el.classList.add('snav-press');
  });
  ['pointerup', 'pointercancel'].forEach(function (evt) {
    window.addEventListener(evt, function () {
      items.forEach(function (el) { el.classList.remove('snav-press'); });
    });
  });

  var links = Array.prototype.slice.call(header.querySelectorAll('#nav a:not(.nav-ext)'));
  if ('MutationObserver' in window && links[0] && links[0].animate) {
    var mo = new MutationObserver(function (records) {
      records.forEach(function (rec) {
        var el = rec.target;
        var was = (rec.oldValue || '').split(' ').indexOf('active') > -1;
        var now = el.classList.contains('active');
        if (now && !was && desk.matches) {
          el.animate(
            [
              { rotate: 'x -80deg', opacity: 0.35 },
              { rotate: 'x 12deg', opacity: 1, offset: 0.7 },
              { rotate: 'x 0deg', opacity: 1 }
            ],
            { duration: 520, easing: 'cubic-bezier(.2,.9,.25,1.1)' }
          );
        }
      });
    });
    links.forEach(function (a) {
      mo.observe(a, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    });
  }
})();

window.addEventListener('click', function (e) {
  if (!/\/contact(\.html)?$/.test(window.location.pathname)) return;
  var link = e.target.closest && e.target.closest('a[href]');
  if (!link) return;
  var url = new URL(link.getAttribute('href'), window.location.href);
  if (url.origin !== window.location.origin) return;
  var isHome = /(\/|\/index(\.html)?)$/.test(url.pathname);
  var isSection = /^#(home|projects|expertise|education|certificates|testimonials|feedback)$/.test(url.hash);
  if (!isHome && !isSection) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  var target = new URL('index.html', window.location.href);
  target.searchParams.set('return', 'contact');
  target.hash = url.hash;
  window.location.href = target.href;
}, true);

;(function () {
  var wrap = document.querySelector('.hero.hx .photo-wrap');
  if (!wrap) return;

  var phone = window.matchMedia('(max-width: 960px)');
  var raf = window.requestAnimationFrame.bind(window);
  var visible = true;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      visible = e[e.length - 1].isIntersecting;
    }).observe(wrap);
  }

  window.requestAnimationFrame = function (fn) {
    var src = String(fn);
   
    if (src.indexOf('rings[0]') === -1 || src.indexOf('chips.forEach') === -1) return raf(fn);

    var start = performance.now();
    return raf(function wait(now) {
      if (phone.matches && (!visible || now - start < 32)) return raf(wait);
      fn(now);
    });
  };
})();

;(function () {
  var wrap = document.querySelector('.hero.hx .photo-wrap');
  var img = wrap && wrap.querySelector('.portrait-img');
  if (!img) return;

  var canvas = document.createElement('canvas');
  canvas.width = 528;
  canvas.height = 752;
  var gl = canvas.getContext('webgl', { premultipliedAlpha: true });
  if (!gl) return;

  function shader(type, code) {
    var s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    return s;
  }

  var program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D t;varying vec2 v;void main(){vec3 c=texture2D(t,vec2(v.x,v.y*.5)).rgb;float a=clamp((texture2D(t,vec2(v.x,v.y*.5+.5)).r-.02)/.96,0.,1.);gl_FragColor=vec4(c*a,a);}'));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  var video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.autoplay = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
  video.src = 'chibi.mp4';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', img.alt);
  canvas.style.cssText = 'position:absolute;z-index:1;object-fit:contain;object-position:center bottom;pointer-events:none;visibility:hidden';
  wrap.appendChild(video);
  wrap.appendChild(canvas);

  function fit() {
    canvas.style.left = img.offsetLeft + 'px';
    canvas.style.top = img.offsetTop + 'px';
    canvas.style.width = img.offsetWidth + 'px';
    canvas.style.height = img.offsetHeight + 'px';
  }

  var shown = false;
  var lastTime = -1;

  function draw() {
    requestAnimationFrame(draw);
    if (video.readyState < 2 || video.currentTime === lastTime) return;
    lastTime = video.currentTime;
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    } catch (e) {
      return;
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!shown && lastTime > 0) {
      shown = true;
      var source = img.parentNode.querySelector('source');
      if (source) source.remove();
      img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='528' height='752'/%3E";
      img.style.visibility = 'hidden';
      canvas.style.visibility = 'visible';
      fit();
    }
  }

  function play() {
    var played = video.play();
    if (played) played.catch(function () {});
  }

  img.addEventListener('load', fit);
  window.addEventListener('resize', fit);
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(wrap);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) play(); });
  document.addEventListener('touchstart', play, { once: true, passive: true });

  play();
  requestAnimationFrame(draw);
})();

(() => {
  const USER = "danmarkdev";

  const style = document.createElement("style");
  style.textContent = `
    #gh3d{max-width:1180px;margin:64px auto;padding:28px;background:#000;color:#fff;border:1px solid #2a2a2a;box-sizing:border-box;width:calc(100% - 32px)}
    #gh3d h2{margin:0 0 8px;font-size:clamp(24px,4vw,36px);color:#fff}
    #gh3d p{margin:0;color:#aaa;font-size:14px}
    #gh3d a{color:#fff}
    #gh3d .wrap{overflow-x:auto;margin-top:16px}
    #gh3d svg{display:block;width:100%;min-width:640px;height:auto}
    #gh3d .day{cursor:pointer;transition:transform .2s}
    #gh3d .day:hover{transform:translateY(-7px)}
    #gh3d .day:hover polygon{fill:#fff}
    @media (prefers-reduced-motion:reduce){#gh3d .day{transition:none}}
  `;
  document.head.appendChild(style);

  const box = document.createElement("section");
  box.id = "gh3d";
  box.innerHTML = `<h2>GitHub contributions</h2>
    <p class="info">Loading…</p><div class="wrap"></div>
    <p><a href="https://github.com/${USER}" target="_blank" rel="noopener">View GitHub profile</a></p>`;

  const after = document.getElementById("expertise");
  if (after) after.after(box);
  else document.body.appendChild(box);

  document.addEventListener("click", e => {
    if (e.target.closest('a[href="#gh3d"]')) closeMenu();
  });

  const info = box.querySelector(".info");
  const SHADES = [
    ["#1c1c1c", "#111", "#161616"],
    ["#555", "#333", "#444"],
    ["#888", "#555", "#6e6e6e"],
    ["#bbb", "#777", "#999"],
    ["#f5f5f5", "#999", "#ccc"]
  ];

  fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
      const days = data.contributions;
      const offset = new Date(days[0].date + "T00:00:00Z").getUTCDay();
      const weeks = Math.ceil((days.length + offset) / 7);
      const W = 10, H = 5;
      const summary = `${data.total.lastYear.toLocaleString()} contributions in the last year. Hover or tap a day.`;

      const cubes = days.map((day, i) => {
        const w = Math.floor((i + offset) / 7), d = (i + offset) % 7;
        const x = (w - d) * W + 7 * W;
        const y = (w + d) * H + 50;
        const t = y - (3 + day.level * 9);
        const [top, left, right] = SHADES[day.level];
        const text = `${day.count} contributions on ${day.date}`;
        return `<g class="day" data-t="${text}"><title>${text}</title>
          <polygon fill="${left}" points="${x - W},${t} ${x},${t + H} ${x},${y + H} ${x - W},${y}"/>
          <polygon fill="${right}" points="${x},${t + H} ${x + W},${t} ${x + W},${y} ${x},${y + H}"/>
          <polygon fill="${top}" points="${x},${t - H} ${x + W},${t} ${x},${t + H} ${x - W},${t}"/></g>`;
      }).join("");

      box.querySelector(".wrap").innerHTML =
        `<svg viewBox="0 0 ${(weeks + 7) * W} ${(weeks + 7) * H + 60}" role="img" aria-label="${data.total.lastYear} GitHub contributions in the last year">${cubes}</svg>`;
      info.textContent = summary;

      box.addEventListener("click", e => {
        const g = e.target.closest(".day");
        info.textContent = g ? g.dataset.t : summary;
      });
    })
    .catch(() => { info.textContent = "Couldn't load contributions right now."; });
})();

(() => {
  const USER = "danmarkdev";
  const box = document.getElementById("gh3d");
  if (!box) return;

  const projects = document.getElementById("projects");
  if (projects) projects.before(box);

  const style = document.createElement("style");
  style.textContent = `
    #gh3d{scroll-margin-top:80px}
    #gh3d .repos{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}
    #gh3d .repos a{display:block;padding:14px;border:1px solid #333;text-decoration:none;overflow-wrap:anywhere;box-shadow:4px 4px 0 #333;transition:transform .2s,box-shadow .2s}
    #gh3d .repos a:hover{transform:translate(-3px,-3px);box-shadow:7px 7px 0 #fff}
    #gh3d .repos small{display:block;margin-top:6px;color:#999}
    @media (max-width:700px){
      #gh3d{margin:32px auto;padding:18px;width:calc(100% - 24px)}
      #gh3d .wrap{-webkit-overflow-scrolling:touch}
      #gh3d svg{min-width:720px}
      #gh3d .repos{grid-template-columns:1fr}
    }
  `;
  document.head.appendChild(style);

  const wrap = box.querySelector(".wrap");
  new MutationObserver((_, observer) => {
    wrap.scrollLeft = wrap.scrollWidth;
    observer.disconnect();
  }).observe(wrap, { childList: true });

  const list = document.createElement("div");
  list.className = "repos";
  wrap.after(list);

  fetch(`https://api.github.com/users/${USER}/repos?sort=created&per_page=6`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(repos => {
      repos.forEach(repo => {
        const a = document.createElement("a");
        a.href = repo.html_url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = repo.name;
        const small = document.createElement("small");
        small.textContent = repo.language || "Repository";
        a.appendChild(small);
        list.appendChild(a);
      });
    })
    .catch(() => list.remove());
})();

(() => {
  const box = document.getElementById("gh3d");
  if (!box) return;
  const wrap = box.querySelector(".wrap");

  const style = document.createElement("style");
  style.textContent = `
    #gh3d{position:relative;background:#0a0a0a;padding:28px 26px}
    #gh3d .tag{margin-bottom:12px;color:#fff;font:700 11px monospace;letter-spacing:.14em;text-transform:uppercase}
    #gh3d h2{font-weight:500;line-height:1.1;max-width:70%}
    #gh3d .info{margin-top:24px;min-height:22px}
    #gh3d .grid{display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,auto);grid-auto-columns:minmax(12px,1fr);gap:6px;padding:4px 3px}
    #gh3d .grid .day{aspect-ratio:1;background:#1a1a1a;border:1px solid #2c2c2c;box-shadow:2px 2px 0 #000}
    #gh3d .grid .day:hover{transform:translate(-2px,-2px);box-shadow:4px 4px 0 #555}
    #gh3d .grid .l1{background:#444}
    #gh3d .grid .l2{background:#777}
    #gh3d .grid .l3{background:#aaa}
    #gh3d .grid .l4{background:#fff}
    #gh3d .chibi{position:absolute;right:6%;top:-24px;height:340px;pointer-events:none;filter:drop-shadow(8px 10px 8px #000)}
    @media (max-width:700px){
      #gh3d{padding:20px 16px;margin-top:56px}
      #gh3d h2{max-width:65%}
      #gh3d .chibi{right:8px;top:-44px;height:150px}
    }
  `;
  document.head.appendChild(style);

  const title = box.querySelector("h2");
  title.innerHTML = "My coding<br>activity.";

  const tag = document.createElement("p");
  tag.className = "tag";
  tag.textContent = "GitHub activity";
  title.before(tag);

  const chibi = document.createElement("img");
  chibi.className = "chibi";
  chibi.src = "danmarrkk.webp";
  chibi.alt = "";
  box.appendChild(chibi);

  const levels = { "#1c1c1c": 0, "#555": 1, "#888": 2, "#bbb": 3, "#f5f5f5": 4 };

  const observer = new MutationObserver(() => {
    const days = [...wrap.querySelectorAll("svg .day")];
    if (!days.length) return;
    observer.disconnect();

    const grid = document.createElement("div");
    grid.className = "grid";
    days.forEach((day, i) => {
      const cell = document.createElement("div");
      const top = day.querySelectorAll("polygon")[2].getAttribute("fill");
      cell.className = "day l" + levels[top];
      cell.dataset.t = day.dataset.t;
      cell.title = day.dataset.t;
      if (i === 0) {
        const date = day.dataset.t.split(" on ")[1];
        cell.style.gridRowStart = new Date(date + "T00:00:00Z").getUTCDay() + 1;
      }
      grid.appendChild(cell);
    });

    wrap.replaceChildren(grid);
    wrap.scrollLeft = wrap.scrollWidth;
  });
  observer.observe(wrap, { childList: true });
})();

(() => {
  const box = document.getElementById("gh3d");
  if (!box) return;

  box.querySelector(".chibi")?.remove();
  box.querySelector("h2").textContent = "My coding activity.";

  const style = document.createElement("style");
  style.textContent = `
    #gh3d .tag,#gh3d h2,#gh3d .info{text-align:center}
    #gh3d .tag{font-size:12px;margin:0 0 10px}
    #gh3d h2{max-width:none;margin:0 auto;font-size:36px}
    #gh3d .info{margin-top:12px;font-size:15px}
    @media (max-width:700px){
      #gh3d{margin-top:32px}
      #gh3d .tag{font-size:11px}
      #gh3d h2{max-width:none;font-size:26px}
      #gh3d .info{font-size:13px}
    }
  `;
  document.head.appendChild(style);
})();

(() => {
  const box = document.getElementById("gh3d");
  if (!box) return;
  const wrap = box.querySelector(".wrap");

  const style = document.createElement("style");
  style.textContent = `
    #gh3d .grid{grid-template-rows:repeat(8,auto)}
    #gh3d .month{grid-row:1;width:0;min-width:100%;white-space:nowrap;color:#aaa;font-size:12px;line-height:18px}
    #gh3d .month.end{direction:rtl}
    @media (max-width:700px){#gh3d .month{font-size:10px}}
  `;
  document.head.appendChild(style);

  const addMonths = () => {
    const grid = wrap.querySelector(".grid");
    if (!grid || grid.querySelector(".month")) return false;
    const cells = [...grid.querySelectorAll(".day")];
    if (!cells.length) return false;

    const dateOf = cell => new Date(cell.dataset.t.split(" on ")[1] + "T00:00:00Z");
    const offset = dateOf(cells[0]).getUTCDay();
    const labels = [];
    let previous = -1;

    cells.forEach((cell, i) => {
      const column = Math.floor((i + offset) / 7) + 1;
      const row = (i + offset) % 7 + 2;
      cell.style.gridColumnStart = column;
      cell.style.gridRowStart = row;
      if (row !== 2 && i !== 0) return;
      const date = dateOf(cell);
      if (date.getUTCMonth() === previous) return;
      previous = date.getUTCMonth();
      const name = date.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
      const last = labels[labels.length - 1];
      if (last && column - last.column < 3) labels.pop();
      labels.push({ column, name });
    });

    const total = Math.ceil((cells.length + offset) / 7);
    labels.forEach(({ column, name }) => {
      const label = document.createElement("span");
      label.className = column > total - 2 ? "month end" : "month";
      label.textContent = name;
      label.style.gridColumnStart = column;
      grid.appendChild(label);
    });
    wrap.scrollLeft = wrap.scrollWidth;
    return true;
  };

  if (addMonths()) return;
  const observer = new MutationObserver(() => {
    if (addMonths()) observer.disconnect();
  });
  observer.observe(wrap, { childList: true });
})();

(() => {
  const box = document.getElementById("gh3d");
  if (!box) return;
  const wrap = box.querySelector(".wrap");

  box.querySelector(".repos")?.remove();

  const style = document.createElement("style");
  style.textContent = `
    #gh3d .wrap{overflow:visible}
    #gh3d .months{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin:8px 0 20px}
    #gh3d .mcard{padding:16px;background:#000;border:1px solid #333;border-radius:18px;box-shadow:0 6px 0 #222;transition:transform .2s,border-color .2s,box-shadow .2s}
    #gh3d .mcard:hover{transform:translateY(-5px);border-color:#fff;box-shadow:0 11px 0 #444}
    #gh3d .mhead{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;color:#fff}
    #gh3d .mhead b{font-size:15px}
    #gh3d .mhead span{font-size:12px;color:#999}
    #gh3d .dots{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
    #gh3d .months .day{aspect-ratio:1;border-radius:50%;background:#1c1c1c;transition:transform .15s}
    #gh3d .months .day:hover{transform:scale(1.35)}
    #gh3d .months .l1{background:#4a4a4a}
    #gh3d .months .l2{background:#7c7c7c}
    #gh3d .months .l3{background:#b4b4b4}
    #gh3d .months .l4{background:#fff;box-shadow:0 0 8px #fff}
    #gh3d>p:last-child{text-align:center}
    @media (max-width:900px){#gh3d .months{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media (max-width:600px){
      #gh3d .months{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      #gh3d .mcard{padding:10px;border-radius:14px}
      #gh3d .dots{gap:3px}
    }
  `;
  document.head.appendChild(style);

  const build = () => {
    const cells = [...wrap.querySelectorAll(".grid .day")];
    if (!cells.length) return false;

    const groups = new Map();
    cells.forEach(cell => {
      const date = cell.dataset.t.split(" on ")[1];
      const key = date.slice(0, 7);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ cell, date });
    });

    const months = document.createElement("div");
    months.className = "months";

    [...groups.values()].slice(-12).forEach(days => {
      const first = new Date(days[0].date + "T00:00:00Z");
      const total = days.reduce((sum, d) => sum + parseInt(d.cell.dataset.t, 10), 0);

      const card = document.createElement("div");
      card.className = "mcard";

      const head = document.createElement("div");
      head.className = "mhead";
      const name = document.createElement("b");
      name.textContent = first.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
      const count = document.createElement("span");
      count.textContent = total.toLocaleString();
      head.append(name, count);

      const dots = document.createElement("div");
      dots.className = "dots";
      days.forEach(({ cell }, i) => {
        cell.removeAttribute("style");
        if (i === 0) cell.style.gridColumnStart = first.getUTCDay() + 1;
        dots.appendChild(cell);
      });

      card.append(head, dots);
      months.appendChild(card);
    });

    wrap.replaceChildren(months);
    box.querySelector(".repos")?.remove();
    return true;
  };

  if (build()) return;
  const observer = new MutationObserver(() => {
    if (build()) observer.disconnect();
  });
  observer.observe(wrap, { childList: true });
})();

(() => {
  const USER = "danmarkdev";
  const old = document.getElementById("gh3d");
  const projects = document.getElementById("projects");
  if (!old && !projects) return;

  const box = document.createElement("section");
  box.id = "github";
  box.innerHTML = `
    <p class="tag">GitHub activity</p>
    <h2>My coding activity.</h2>
    <p class="info">Loading…</p>
    <div class="panel">
      <div class="scroll"><div class="graph"></div></div>
      <div class="legend">Less<i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>More</div>
    </div>`;

  if (old) old.replaceWith(box);
  else projects.before(box);

  document.querySelectorAll('a[href="#gh3d"]').forEach(a => {
    a.setAttribute("href", "#github");
    a.addEventListener("click", () => closeMenu());
  });

  const style = document.createElement("style");
  style.textContent = `
    #github{width:calc(100% - 32px);max-width:1000px;margin:64px auto;text-align:center;scroll-margin-top:80px}
    #github .tag{color:#fff;font:700 12px monospace;letter-spacing:.14em;text-transform:uppercase;margin-bottom:10px}
    #github h2{color:#fff;font-size:36px;line-height:1.2}
    #github .info{margin:10px 0 20px;color:#aaa;font-size:15px}
    #github .panel{padding:16px;border:1px solid #30363d;border-radius:6px;background:#0d0d0d}
    #github .scroll{overflow-x:auto;padding-bottom:4px}
    #github .graph{display:grid;grid-template-columns:30px repeat(var(--weeks,53),minmax(10px,1fr));gap:3px;min-width:720px}
    #github .m,#github .w{color:#c9d1d9;font-size:11px;text-align:left;white-space:nowrap}
    #github .m{grid-row:1;width:0;line-height:16px}
    #github .w{grid-column:1;height:0;min-height:100%;line-height:0;align-self:center;display:flex;align-items:center}
    #github i{display:block;aspect-ratio:1;border-radius:2px;background:#1b1b1b;box-shadow:inset 0 0 0 1px rgba(255,255,255,.05)}
    #github i.l1{background:#484848}
    #github i.l2{background:#777}
    #github i.l3{background:#b0b0b0}
    #github i.l4{background:#fff}
    #github .graph i:hover{outline:1px solid #fff}
    #github .legend{display:flex;justify-content:flex-end;align-items:center;gap:4px;margin-top:10px;color:#999;font-size:11px}
    #github .legend i{width:11px}
    @media (max-width:700px){
      #github{margin:32px auto}
      #github h2{font-size:26px}
      #github .info{font-size:13px}
      #github .panel{padding:12px}
    }
  `;
  document.head.appendChild(style);

  const info = box.querySelector(".info");
  const graph = box.querySelector(".graph");
  const scroll = box.querySelector(".scroll");

  const add = (tag, cls, column, row, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    el.style.gridColumn = column;
    el.style.gridRow = row;
    if (text) el.textContent = text;
    graph.appendChild(el);
    return el;
  };

   fetch("/api/contributions", { cache: "no-store" })
    .then(r => r.ok ? r : fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
      const days = data.contributions;
      const dateOf = day => new Date(day.date + "T00:00:00Z");
      const offset = dateOf(days[0]).getUTCDay();
      const weeks = Math.ceil((days.length + offset) / 7);
      const summary = `${data.total.lastYear.toLocaleString()} contributions in the last year. Hover or tap a day.`;
      const labels = [];
      let previous = -1;

      graph.style.setProperty("--weeks", weeks);
      ["Mon", "Wed", "Fri"].forEach((name, i) => add("span", "w", 1, i * 2 + 3, name));

      days.forEach((day, i) => {
        const week = Math.floor((i + offset) / 7);
        const weekday = (i + offset) % 7;
        const text = `${day.count} contributions on ${day.date}`;
        const cell = add("i", "l" + day.level, week + 2, weekday + 2);
        cell.title = text;
        cell.addEventListener("click", () => { info.textContent = text; });

        const month = dateOf(day).getUTCMonth();
        if ((weekday === 0 || i === 0) && month !== previous) {
          previous = month;
          const last = labels[labels.length - 1];
          if (last && week - last.week < 3) labels.pop();
          labels.push({ week, name: dateOf(day).toLocaleString("en-US", { month: "short", timeZone: "UTC" }) });
        }
      });

      labels
        .filter(label => label.week < weeks - 2)
        .forEach(label => add("span", "m", label.week + 2, 1, label.name));

      info.textContent = summary;
      scroll.scrollLeft = scroll.scrollWidth;
    })
    .catch(() => { info.textContent = "Couldn't load contributions right now."; });
})();

(() => {
  const style = document.createElement("style");
  style.textContent = `
    #github{max-width:1100px;padding:28px 22px;background:#0b0b0b;border:1px solid #262626}
    #github .panel{padding:0;border:0;background:transparent}
    #github .m,#github .w{display:none}
    #github .graph{grid-template-columns:0 repeat(var(--weeks,53),minmax(11px,1fr));gap:6px;min-width:900px;margin:-6px 0 0 -6px;padding:2px}
    #github .scroll{padding:0 0 6px 6px}
    #github i{border-radius:0;background:#1a1a1a;border:1px solid #2e2e2e;box-shadow:none}
    #github i.l1{background:#444}
    #github i.l2{background:#777}
    #github i.l3{background:#aaa}
    #github i.l4{background:#fff}
    #github .legend{justify-content:center;gap:6px;margin-top:16px;font-size:12px}
    #github .legend i{width:12px}
    @media (max-width:700px){
      #github{padding:20px 12px}
      #github .panel{padding:0}
    }
  `;
  document.head.appendChild(style);
})();

(() => {
  const style = document.createElement("style");
  style.textContent = `
    #github .m{display:block;overflow:visible;margin-bottom:4px;color:#aaa;font-size:12px;line-height:16px}
    #github .graph{margin-top:0}
    @media (max-width:700px){#github .m{font-size:11px}}
  `;
  document.head.appendChild(style);
})();

(() => {
  const style = document.createElement("style");
  style.textContent = `
    @media (min-width:701px){
      #github{width:calc(100% - 32px);max-width:1315px;padding:36px 22px 32px}
      #github .tag{font-size:13px}
      #github h2{font-size:42px}
      #github .info{font-size:17px;margin:14px 0 28px}
      #github .graph{gap:7px;margin-left:-7px}
      #github .m{font-size:13px}
      #github .legend{font-size:13px;margin-top:22px}
      #github .legend i{width:15px}
    }
  `;
  document.head.appendChild(style);
})();

(() => {
  const box = document.getElementById("github");
  if (!box) return;
  const graph = box.querySelector(".graph");
  const panel = box.querySelector(".panel");

  const style = document.createElement("style");
  style.textContent = `
    #github .info{display:none}
    #github .meta{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:26px 0 14px;text-align:left}
    #github .total{color:#999;font-size:14px}
    #github .total b{color:#fff;font-size:19px;margin-right:8px}
    #github .hint{color:#999;font:11px monospace;letter-spacing:.06em;text-transform:uppercase;text-align:right}
    #github .graph i[data-n]{cursor:pointer;transition:transform .15s}
    #github .graph i.sel{transform:scale(1.55);outline:2px solid #fff;outline-offset:2px;position:relative;z-index:2}
    #ghpop{position:fixed;z-index:1500;width:270px;display:grid;grid-template-columns:86px 1fr;background:#fff;color:#000;border-radius:14px;overflow:hidden;box-shadow:0 8px 0 #555,0 24px 40px #000;text-align:left;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .18s,transform .18s}
    #ghpop.open{opacity:1;visibility:visible;transform:none}
    #ghpop .num{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px 6px;background:#000;color:#fff;border:1px solid #fff;border-radius:14px 0 0 14px}
    #ghpop .num b{font-size:34px;line-height:1}
    #ghpop .num small{margin-top:6px;font:9px monospace;letter-spacing:.14em;text-transform:uppercase}
    #ghpop .body{padding:14px 34px 14px 14px;border-left:2px dashed #000}
    #ghpop .week{font:10px monospace;letter-spacing:.14em;text-transform:uppercase;color:#555}
    #ghpop .date{display:block;margin:3px 0 12px;font-size:15px}
    #ghpop .meter{display:flex;gap:3px}
    #ghpop .meter i{flex:1;height:8px;background:#ddd}
    #ghpop .meter i.on{background:#000}
    #ghpop button{position:absolute;top:6px;right:8px;border:0;background:none;color:#000;font-size:20px;line-height:1;cursor:pointer}
    @media (max-width:700px){
      #github .meta{flex-direction:column;align-items:flex-start;gap:6px}
      #github .hint{text-align:left;font-size:10px}
      #github .graph{min-width:1040px;gap:5px}
      #ghpop{left:12px!important;right:12px;top:auto!important;bottom:calc(14px + env(safe-area-inset-bottom,0px));width:auto;grid-template-columns:100px 1fr}
    }
  `;
  document.head.appendChild(style);

  const meta = document.createElement("div");
  meta.className = "meta";
  meta.innerHTML = `<p class="total"></p><p class="hint">Hover or tap a day</p>`;
  panel.before(meta);

  const pop = document.createElement("div");
  pop.id = "ghpop";
  pop.innerHTML = `
    <div class="num"><b></b><small></small></div>
    <div class="body">
      <span class="week"></span><strong class="date"></strong>
      <div class="meter"><i></i><i></i><i></i><i></i><i></i></div>
    </div>
    <button type="button" aria-label="Close">×</button>`;
  document.body.appendChild(pop);

  const mobile = window.matchMedia("(max-width:700px)");
  let selected = null;
  let pinned = false;

  const close = () => {
    selected?.classList.remove("sel");
    selected = null;
    pinned = false;
    pop.classList.remove("open");
  };

  const open = cell => {
    selected?.classList.remove("sel");
    selected = cell;
    cell.classList.add("sel");

    const count = Number(cell.dataset.n);
    const date = new Date(cell.dataset.d + "T00:00:00Z");
    const format = options => date.toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
    const level = Number(cell.className.match(/l(\d)/)[1]);

    pop.querySelector(".num b").textContent = count;
    pop.querySelector(".num small").textContent = count === 1 ? "commit" : "commits";
    pop.querySelector(".num small").textContent = count === 1 ? "activity" : "activities";
    pop.querySelector(".week").textContent = format({ weekday: "long" });
    pop.querySelector(".date").textContent = format({ month: "long", day: "numeric", year: "numeric" });
    pop.querySelectorAll(".meter i").forEach((bar, i) => bar.classList.toggle("on", i <= level && count > 0));
    pop.classList.add("open");

    if (mobile.matches) return;
    const r = cell.getBoundingClientRect();
    const left = Math.max(12, Math.min(r.left + r.width / 2 - pop.offsetWidth / 2, window.innerWidth - pop.offsetWidth - 12));
    let top = r.bottom + 14;
    if (top + pop.offsetHeight > window.innerHeight - 12) top = r.top - pop.offsetHeight - 18;
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  };

  graph.addEventListener("pointerover", e => {
    const cell = e.target.closest("i[data-n]");
    if (cell && e.pointerType === "mouse" && !pinned) open(cell);
  });
  graph.addEventListener("pointerleave", e => {
    if (e.pointerType === "mouse" && !pinned) close();
  });
  graph.addEventListener("click", e => {
    const cell = e.target.closest("i[data-n]");
    if (!cell) return;
    open(cell);
    pinned = true;
  });

  pop.querySelector("button").addEventListener("click", close);
  document.addEventListener("click", e => {
    if (!e.target.closest("#ghpop, #github .graph i")) close();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") close();
  });
  window.addEventListener("scroll", () => {
    if (!mobile.matches) close();
  }, { passive: true });

  const prepare = () => {
    const cells = [...graph.querySelectorAll("i[title]")];
    if (!cells.length) return false;
    let sum = 0;
    cells.forEach(cell => {
      const [text, date] = cell.title.split(" on ");
      cell.dataset.n = parseInt(text, 10);
      cell.dataset.d = date;
      cell.setAttribute("aria-label", cell.title);
      cell.removeAttribute("title");
      sum += Number(cell.dataset.n);
    });
    const total = meta.querySelector(".total");
    const strong = document.createElement("b");
    strong.textContent = sum.toLocaleString();
    total.replaceChildren(strong, "contributions in the last year");
    return true;
  };

  if (prepare()) return;
  const observer = new MutationObserver(() => {
    if (prepare()) observer.disconnect();
  });
  observer.observe(graph, { childList: true });
})();

(() => {
  const box = document.getElementById("github");
  const pop = document.getElementById("ghpop");
  if (!box || !pop) return;

  box.querySelector(".hint").textContent = "Hover or tap a day to inspect project activity.";
  box.querySelector("h2").innerHTML = 'My coding <br class="brk">activity.';

  const msg = document.createElement("p");
  msg.className = "msg";
  msg.textContent = "GitHub reported activity for this day.";
  pop.querySelector(".body").appendChild(msg);
  pop.querySelector(".meter").remove();

  const style = document.createElement("style");
  style.textContent = `
    #github .brk{display:none}
    #ghpop{display:block;width:306px;max-width:calc(100vw - 24px);padding:15px;background:#0b0b0b;color:#fff;border:1px solid #fff;border-radius:0;box-shadow:0 20px 40px #000;overflow:visible}
    #ghpop .body{padding:0;border:0}
    #ghpop .week{display:block;font-size:0}
    #ghpop .week::before{content:"Selected contribution day";font:10px monospace;letter-spacing:.04em;text-transform:uppercase;color:#999}
    #ghpop .date{margin:4px 0 0;padding-bottom:14px;border-bottom:1px solid #333;font-size:14px;color:#fff}
    #ghpop .msg{margin:14px 0 2px;color:#bbb;font-size:12px;line-height:1.6}
    #ghpop .num{position:absolute;top:19px;right:54px;display:flex;flex-direction:row;align-items:baseline;gap:4px;padding:0;background:none;border:0;border-radius:0;font:700 10px monospace;text-transform:uppercase}
    #ghpop .num b{font-size:10px}
    #ghpop .num small{margin:0;font-size:0}
    #ghpop .num small::after{content:"total";font-size:10px;letter-spacing:.04em}
    #ghpop button{top:15px;right:15px;width:26px;height:26px;border:1px solid #444;color:#fff;font-size:14px}
    @media (max-width:700px){
      #github{width:calc(100% - 24px);padding:22px 16px;text-align:left}
      #github .tag,#github h2,#github .info{text-align:left}
      #github h2{font-size:23px;line-height:1.15}
      #github .brk{display:inline}
      #github .meta{gap:14px;margin:30px 0 18px}
      #github .hint{font-size:9px;line-height:1.6}
      #github .graph{min-width:740px;gap:3px;margin-left:-3px}
      #github .scroll{padding-bottom:12px}
      #github .scroll::-webkit-scrollbar{display:block;height:6px}
      #github .scroll::-webkit-scrollbar-track{background:#161616}
      #github .scroll::-webkit-scrollbar-thumb{background:#555;border-radius:6px}
    }
  `;
  document.head.appendChild(style);

  const place = () => {
    const cell = box.querySelector(".graph i.sel");
    if (!cell) return;
    const count = Number(pop.querySelector(".num b").textContent);
    msg.textContent = `GitHub reported ${count} ${count === 1 ? "contribution" : "contributions"} for this day.`;

    const r = cell.getBoundingClientRect();
    const left = Math.max(12, Math.min(r.left + r.width / 2 - pop.offsetWidth / 2, window.innerWidth - pop.offsetWidth - 12));
    let top = r.bottom + 12;
    if (top + pop.offsetHeight > window.innerHeight - 90) top = Math.max(12, r.top - pop.offsetHeight - 12);
    pop.style.setProperty("left", left + "px", "important");
    pop.style.setProperty("top", top + "px", "important");
    pop.style.setProperty("right", "auto", "important");
    pop.style.setProperty("bottom", "auto", "important");
  };

  new MutationObserver(place).observe(pop.querySelector(".date"), { childList: true });

  const close = () => {
    if (window.matchMedia("(max-width:700px)").matches && pop.classList.contains("open")) {
      pop.querySelector("button").click();
    }
  };
  window.addEventListener("scroll", close, { passive: true });
  box.querySelector(".scroll").addEventListener("scroll", close, { passive: true });
})();

(() => {
  const style = document.createElement("style");
  style.textContent = `
    #github .scroll{padding:12px 12px 12px 18px}
    @media (max-width:700px){
      #github{text-align:center}
      #github .tag,#github h2{text-align:center;margin-left:auto;margin-right:auto}
      #github h2{font-size:clamp(20px,6.4vw,26px);white-space:nowrap}
      #github .brk{display:none}
    }
  `;
  document.head.appendChild(style);
})();

(() => {
  const style = document.createElement("style");
  style.textContent = `
    #ghpop button{display:none}
    #ghpop .num{right:15px}
    #ghpop{background:linear-gradient(145deg,#222,#080808);border:1px solid #fff;border-radius:10px;box-shadow:0 1px 0 #ddd,0 3px 0 #aaa,0 5px 0 #777,0 7px 0 #555,0 9px 0 #333,0 22px 30px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,255,255,.25);transform:perspective(700px) rotateX(18deg) translateY(10px)}
    #ghpop.open{transform:perspective(700px) rotateX(6deg)}
    #ghpop .date,#ghpop .num{text-shadow:0 2px 0 #000}
    #github .graph i.sel{box-shadow:1px 1px 0 #999,2px 2px 0 #555}
  `;
  document.head.appendChild(style);
})();

(() => {
  const style = document.createElement("style");
  style.textContent = `
    #github{background:linear-gradient(160deg,#181818,#080808 60%);border:1px solid #777;border-radius:12px;box-shadow:0 1px 0 #999,0 3px 0 #666,0 5px 0 #555,0 7px 0 #444,0 9px 0 #333,0 11px 0 #222,0 30px 45px rgba(0,0,0,.9),0 0 30px rgba(255,255,255,.06),inset 0 1px 0 rgba(255,255,255,.2)}
    #github h2{text-shadow:0 1px 0 #bbb,0 2px 0 #888,0 3px 0 #555,0 4px 0 #333,0 8px 12px #000}
    #github .tag,#github .total b{text-shadow:0 2px 0 #444}
    #github .graph i{box-shadow:1px 2px 0 #000}
    #github .graph i.sel{box-shadow:1px 1px 0 #999,2px 2px 0 #555}
  `;
  document.head.appendChild(style);
})();

(() => {
  const style = document.createElement("style");
  style.textContent = `
    @media (min-width:701px){
      #github{width:calc(100% - 80px);margin-top:80px;margin-bottom:80px}
    }
  `;
  document.head.appendChild(style);
})();

(() => {
  const title = document.querySelector("#github h2");
  if (!title) return;
  title.innerHTML = 'My coding <br class="brk">activity';

  const style = document.createElement("style");
  style.textContent = `
    #github .graph i:hover,#github .graph i.sel{outline:0}
  `;
  document.head.appendChild(style);
})();

(() => {
  const links = [...document.querySelectorAll('#nav a[href^="#"], #mnav a[href^="#"]')];
  if (!links.some(a => a.getAttribute("href") === "#github")) return;

  let lock = null;
  links.forEach(a => a.addEventListener("click", () => {
    lock = a.getAttribute("href").slice(1);
    paint();
  }));
  ["wheel", "touchstart", "mousedown", "keydown"].forEach(type => {
    window.addEventListener(type, e => {
      if (!e.target.closest?.("#nav, #mnav")) lock = null;
    }, { passive: true });
  });

  const paint = () => {
    const sections = [...document.querySelectorAll("section[id]")].filter(s => s.offsetParent !== null);
    if (!sections.length) return;
    let current = sections[0].id;
    sections.forEach(s => {
      if (s.getBoundingClientRect().top <= Math.min(window.innerHeight * 0.5, 480)) current = s.id;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = sections[sections.length - 1].id;
    }
    links.forEach(a => {
      const active = a.getAttribute("href") === "#" + (lock || current);
      if (a.classList.contains("active") !== active) a.classList.toggle("active", active);
    });
  };

  const observer = new MutationObserver(paint);
  links.forEach(a => observer.observe(a, { attributes: true, attributeFilter: ["class"] }));
  window.addEventListener("scroll", () => requestAnimationFrame(paint), { passive: true });
  window.addEventListener("load", paint);
  paint();
})();

(() => {
  const style = document.createElement("style");
  style.textContent = `
    #ghpop,#ghpop.open{transform:none}
  `;
  document.head.appendChild(style);
})();

(() => {
  const box = document.getElementById("github");
  if (!box || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const style = document.createElement("style");
  style.textContent = `
    #github{transition:opacity .7s,transform .7s cubic-bezier(.2,.8,.2,1)}
    #github.pop-wait{opacity:0;transform:perspective(1200px) rotateX(16deg) translateY(60px)}
  `;
  document.head.appendChild(style);
  box.classList.add("pop-wait");

  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    box.classList.remove("pop-wait");
    observer.disconnect();
  }, { threshold: 0.15 });
  observer.observe(box);
})();

(() => {
  const box = document.getElementById("github");
  if (!box) return;

  const style = document.createElement("style");
  style.textContent = `
    #github .total{min-height:24px}
    #github .graph:empty{min-height:161px}
    @media (max-width:700px){#github .graph:empty{min-height:122px}}
  `;
  document.head.appendChild(style);

  if ("ResizeObserver" in window) {
    new ResizeObserver(() => window.dispatchEvent(new Event("scroll"))).observe(box);
  }
})();

/* On refresh, return to the section named in the URL */
window.addEventListener('load', () => {
  const hash = location.hash;
  if (!hash || hash === '#home') return;
  const link = document.querySelector('#nav a[href="' + hash + '"]');
  if (link) setTimeout(() => link.click(), 100);
});
