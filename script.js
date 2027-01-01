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
      if (window.CERT_DRAGGING) {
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

  function frame() {
    queued = false;
    var y = window.scrollY || 0;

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

var obs = new IntersectionObserver(function (entries) {
  entries.forEach(function (e, i) {
    if (e.isIntersecting) {
      setTimeout(function () { e.target.classList.add('visible'); }, i * 60);
      obs.unobserve(e.target);
    }
  });
}, { threshold: .05, rootMargin: '0px 0px 120px 0px' });
document.querySelectorAll('.reveal').forEach(function (el) { obs.observe(el); });

var PAGE_LOADED = Date.now();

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
    var nextSrc = thumb.dataset.fullSrc || thumb.currentSrc || thumb.src;
    clearTimeout(clearT);
    overlay.classList.remove('zoomed');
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
    img.setAttribute('role', 'button');
    img.setAttribute('tabindex', '0');
    img.setAttribute('aria-label', 'Tap to zoom certificate');
    img.style.cursor = 'zoom-in';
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

  function toggleCertificateZoom() {
    if (!overlay.classList.contains('open')) return;
    var zoomed = overlay.classList.toggle('zoomed');
    img.setAttribute('aria-label', zoomed ? 'Certificate zoomed in. Tap to fit.' : 'Tap to zoom certificate');
    img.style.cursor = zoomed ? 'zoom-out' : 'zoom-in';
  }
  img.addEventListener('click', function (event) {
    event.stopPropagation();
    toggleCertificateZoom();
  });
  img.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleCertificateZoom();
    }
  });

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
      'transform:translateY(24px);',
      'transition:opacity .45s ease,transform .45s ease;',
      'will-change:opacity,transform',
    '}',
    '.reveal.visible{',
      'opacity:1;',
      'transform:none;',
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
  var secs = Array.prototype.slice.call(document.querySelectorAll('section[id]:not(#assistantPanel)'));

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
    'html body .reveal:not(.visible){transform:translateY(24px)}';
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
    ['Node.js', 'GitHub Actions', 'Supabase'],
    ['Vercel', 'Supabase', 'Python']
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
  var sphereRaf = 0;
  var lastSphereDraw = 0;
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
    sphereRaf = 0;
    if (!visible || document.hidden) return;
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;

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
    if (!lastSphereDraw || now - lastSphereDraw >= 32) {
      lastSphereDraw = now;
      draw();
    }
    sphereRaf = requestAnimationFrame(frame);
  }

  function updateSphere() {
    var shouldRun = visible && !document.hidden;
    if (shouldRun && !sphereRaf) {
      last = 0;
      lastSphereDraw = 0;
      sphereRaf = requestAnimationFrame(frame);
    } else if (!shouldRun && sphereRaf) {
      cancelAnimationFrame(sphereRaf);
      sphereRaf = 0;
    }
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
      updateSphere();
    }, { rootMargin: '80px' }).observe(panel);
  }
  document.addEventListener('visibilitychange', updateSphere);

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
  updateSphere();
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
    },

    'Request Flood Protection & Monitoring System': {
      kicker: '// SECURITY & MONITORING',
      badge: 'LIVE DEPLOYMENT',
      name: 'DDoS Shield',
      visitLabel: 'View Live Shield Dashboard',
      intro: 'A request flood protection system built for this portfolio with Vercel Routing Middleware and Supabase. DDoS Shield counts the requests from each IP, temporarily blocks the ones that go over the limit, and reports the activity on a live dashboard.',
      points: [
        ['Automatic Blocking:', 'More than 60 requests in 10 seconds from one IP gets a 429 Too Many Requests response with a Retry-After header that says how long to wait.'],
        ['Escalating Blocks:', 'Blocks start at 30 seconds and double for repeat offenders up to 10 minutes, while other visitors can keep browsing the site as usual.'],
        ['Layered Defense:', 'Works alongside Vercel DDoS mitigation and a Vercel Firewall rate limit rule, so the custom middleware is not the only line of protection.'],
        ['Live Dashboard:', 'A console on GitHub Pages refreshes every 4 seconds with request totals, a traffic graph and a searchable attacker log with masked IPs.'],
        ['Python Monitor:', 'A script with no extra packages runs on a GitHub Actions schedule, raises an alert for each new attacker and saves the history to a CSV file.']
      ],
      tech: ['Vercel Routing Middleware', 'Vercel Firewall', 'Supabase (PostgreSQL)', 'JavaScript ES6+', 'Python', 'GitHub Actions', 'HTML5 and CSS3', 'GitHub Pages']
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
    overlay.classList.toggle('pm-automated-db', norm(cardTitle) === norm('Automated Cloud Database Keep-Alive System') || norm(cardTitle) === norm('Request Flood Protection & Monitoring System'));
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
    var normalizedName = name.trim().toLowerCase();
    if (normalizedName === 'benedict') card.classList.add('fb-card-benedict');
    var profileCardClass = {
      'danmark': 'fb-card-danmark',
      'reb': 'fb-card-reb',
      'vince': 'fb-card-vince',
      'christian mhel': 'fb-card-christian-mhel',
      'zian': 'fb-card-zian',
      'heart': 'fb-card-heart',
      'rama': 'fb-card-rama',
      'stephanie': 'fb-card-stephanie',
      'stephen': 'fb-card-stephen',
      'benedict': 'fb-card-benedict'
    }[normalizedName];
    if (profileCardClass) card.classList.add(profileCardClass);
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
    api(TABLE + '?select=*&name=not.ilike.Test%20User%25&message=not.ilike.Test%20message%25&order=pinned.desc,created_at.desc&limit=' + LIMIT)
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
  var selector = '.pc-card,.pj-row,.tq-in,.fb-card,.tech-icon-box';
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
  var portrait = document.querySelector('.hero.hx .photo-wrap .portrait-img');
  if (!portrait) return;
  var desktopSource = portrait.dataset.src || portrait.getAttribute('src');
  var mobileSource = portrait.dataset.mobileSrc;
  if (!desktopSource) return;
  portrait.decoding = 'async';
  portrait.fetchPriority = 'high';

  var mobileQuery = window.matchMedia('(max-width: 960px)');
  function selectPortraitSource() {
    var source = mobileQuery.matches && mobileSource ? mobileSource : desktopSource;
    if (portrait.dataset.activeSource === source) return;
    portrait.dataset.activeSource = source;
    portrait.src = source;
  }

  selectPortraitSource();
  if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', selectPortraitSource);
  else if (mobileQuery.addListener) mobileQuery.addListener(selectPortraitSource);
})();

;(function () {
  var wrap = document.querySelector('.hero.hx .photo-wrap');
  var img = wrap && wrap.querySelector('.portrait-img');
  if (!img) return;

  var st = document.createElement('style');
  st.textContent =
    '.sx-orbit{position:absolute;inset:0;pointer-events:none}' +
    '.sx-lines{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;fill:none}' +
    '.sx-back{z-index:0;stroke:rgba(255,255,255,.48);stroke-width:1.1}' +
    '.sx-front{z-index:2;stroke:rgba(255,255,255,.75);stroke-width:1.2;filter:drop-shadow(0 0 4px rgba(255,255,255,.45))}' +
    '.sx-chip{position:absolute;left:0;top:0;width:32px;height:32px}' +
    '.sx-chip img,.sx-chip svg{display:block;width:100%;height:100%;object-fit:contain}' +
    '@media(max-width:960px){.sx-chip{width:23px;height:23px}}';
  document.head.appendChild(st);

  Array.prototype.forEach.call(document.querySelectorAll('.hero.hx .sx-orbit'), function (n) {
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

  var visible = true;
  var orbitRaf = 0;
  var lastOrbitDraw = 0;
  function frame(now) {
    orbitRaf = 0;
    if (!visible || document.hidden) return;
    if (lastOrbitDraw && now - lastOrbitDraw < 32) {
      orbitRaf = requestAnimationFrame(frame);
      return;
    }
    lastOrbitDraw = now;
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
    if (!reduce) orbitRaf = requestAnimationFrame(frame);
  }

  function updateOrbit() {
    var shouldRun = visible && !document.hidden;
    if (shouldRun && !orbitRaf) {
      last = 0;
      lastOrbitDraw = 0;
      if (reduce) frame(performance.now());
      else orbitRaf = requestAnimationFrame(frame);
    } else if (!shouldRun && orbitRaf) {
      cancelAnimationFrame(orbitRaf);
      orbitRaf = 0;
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      updateOrbit();
    }, { rootMargin: '80px' }).observe(wrap);
  }
  document.addEventListener('visibilitychange', updateOrbit);
  updateOrbit();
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
      if (e.pointerType !== 'touch') open(key, d);
    });
    key.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      if (active !== key) open(key, d);
      var r = key.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      [key, card].forEach(function (n) {
        n.style.setProperty('--ry', (x * 26).toFixed(1) + 'deg');
        n.style.setProperty('--rx', (-y * 26).toFixed(1) + 'deg');
      });
    });
    key.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'touch' && active === key && !pinned) close();
    });
    key.addEventListener('click', function () {
      if (window.matchMedia('(min-width: 961px) and (hover: hover) and (pointer: fine)').matches) {
        open(key, d);
        return;
      }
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

  grid.tabIndex = 0;
  grid.setAttribute('aria-label', 'Projects, swipe or use the arrow keys');

  var down = false, moved = false, startX = 0, startLeft = 0;
  grid.addEventListener('pointerdown', function (e) {
    moved = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    startX = e.clientX;
    startLeft = grid.scrollLeft;
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      grid.classList.add('drag');
    }
    if (moved) grid.scrollLeft = startLeft - dx;
  });
  function endDrag() {
    if (!down) return;
    down = false;
    grid.classList.remove('drag');
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  grid.addEventListener('click', function (e) {
    if (!moved) return;
    moved = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);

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
  root.appendChild(make('p', '', 'Swipe to explore. Tap a certificate to view it, then tap the image to zoom.'));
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
      img.loading = 'eager';
      img.decoding = 'async';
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
          card.style.opacity = '1';
        });
      }
    };
  }

  if ('IntersectionObserver' in window) {
    rows.forEach(function (r) {
      new IntersectionObserver(function (en) {
        r.visible = en[en.length - 1].isIntersecting;
        wakeProjectRows();
      }).observe(r.el);
    });
  }

  var last = 0;
  var projectRaf = 0;
  function wakeProjectRows() {
    if (!projectRaf && !document.hidden && rows.some(function (r) { return r.visible; })) {
      last = 0;
      projectRaf = requestAnimationFrame(loop);
    }
  }
  function loop(now) {
    projectRaf = 0;
    var dt = Math.min(48, last ? now - last : 16);
    last = now;
    rows.forEach(function (r) { if (r.visible) r.tick(dt); });
    wakeProjectRows();
  }
  document.addEventListener('visibilitychange', wakeProjectRows);
  wakeProjectRows();
})();

;(function () {
  var section = document.getElementById('certificates');
  if (!section) return;
  var items = Array.prototype.slice.call(section.querySelectorAll('.cert-grid .cert-item img')).filter(function (img) {
    return /simplilearn|freecodecamp|Cognitive/i.test(img.getAttribute('src') || '');
  });
  return;

  var index = 0;
  function scheduleNext() {
    if (index >= items.length) return;
    if ('requestIdleCallback' in window) requestIdleCallback(processNext, { timeout: 1000 });
    else setTimeout(processNext, 80);
  }

  function processNext() {
    var original = items[index++];
    var src = original.getAttribute('src');
    var source = new Image();
    source.onload = function () {
      var scale = Math.min(1, 700 / source.naturalWidth);
      var w = Math.round(source.naturalWidth * scale);
      var h = Math.round(source.naturalHeight * scale);
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      if (!ctx) { scheduleNext(); return; }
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
      var cutContext = cut.getContext('2d');
      if (cutContext) {
        cutContext.drawImage(canvas, left, top, cut.width, cut.height, 0, 0, cut.width, cut.height);
        var url = cut.toDataURL('image/png');
        original.dataset.fullSrc = src;
        original.src = url;
        Array.prototype.forEach.call(document.querySelectorAll('.zx-frame img'), function (img) {
          if (img.getAttribute('src') === src) img.src = url;
        });
      }
      scheduleNext();
    };
    source.onerror = scheduleNext;
    source.src = src;
  }

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      scheduleNext();
    }, { rootMargin: '480px 0px' });
    observer.observe(section);
  } else {
    window.addEventListener('load', scheduleNext, { once: true });
  }
})();

;(function () {
  var sec = document.getElementById('education');
  if (!sec) return;
  var src = Array.prototype.slice.call(sec.querySelectorAll('.edu-col'));
  if (!src.length) return;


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

(() => {
  if (!document.getElementById("projects")) return;
  const USER = "danmarkdev";
  const projects = document.getElementById("projects");
  if (!projects) return;

  const box = document.createElement("section");
  box.id = "github";
  box.innerHTML = `
    <div class="github-section-head">
      <h2>GitHub Activity</h2>
      <p class="description">A live snapshot of my commits and contributions over the past year, refreshed as my GitHub activity updates.</p>
      <p class="info">Loading…</p>
    </div>
    <div class="github-layout">
      <div class="github-card">
        <div class="panel">
          <div class="scroll"><div class="graph"></div></div>
          <div class="legend">Less<i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>More</div>
        </div>
      </div>
    </div>`;

  projects.before(box);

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
      requestAnimationFrame(() => {
        scroll.scrollLeft = window.matchMedia("(max-width: 760px)").matches
          ? scroll.scrollWidth
          : 0;
      });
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
  meta.innerHTML = `<p class="total"></p>`;
  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent = "Hover or tap a day";
  panel.insertBefore(hint, panel.querySelector(".scroll"));
  panel.appendChild(meta);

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
  box.querySelector("h2").textContent = "GitHub Activity";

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
    const card = (box.querySelector(".panel") || box).getBoundingClientRect();
    const mobile = window.innerWidth <= 960;
    const min = mobile ? card.left + 14 : 12;
    const max = (mobile ? card.right - 14 : window.innerWidth - 12) - pop.offsetWidth;
    const left = Math.max(min, Math.min(r.left + r.width / 2 - pop.offsetWidth / 2, max));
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
  title.textContent = "GitHub Activity";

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
    const sections = [...document.querySelectorAll("section[id]:not(#assistantPanel)")].filter(s => s.offsetParent !== null);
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

(() => {
  const scroll = document.querySelector("#github .scroll");
  const graph = document.querySelector("#github .graph");
  if (!scroll || !graph) return;

  const showLatest = () => {
    if (!window.matchMedia("(max-width: 960px)").matches || !graph.children.length) return false;
    requestAnimationFrame(() => { scroll.scrollLeft = scroll.scrollWidth; });
    return true;
  };

  if (showLatest()) return;
  const observer = new MutationObserver(() => {
    if (showLatest()) observer.disconnect();
  });
  observer.observe(graph, { childList: true });
})();


(() => {
  const wrap = document.querySelector(".hero.hx .photo-wrap");
  const img = wrap && wrap.querySelector("img.portrait-img");
  if (!img || !window.matchMedia("(max-width: 960px)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.width = 528;
  canvas.height = 752;
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: "low-power"
  });
  if (!gl) return;

  const vertex = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vertex, "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x+1.0,1.0-p.y)*0.5;gl_Position=vec4(p,0.0,1.0);}");
  gl.compileShader(vertex);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fragment, "precision mediump float;uniform sampler2D t;varying vec2 v;void main(){float a=texture2D(t,vec2(v.x,v.y*0.5+0.5)).r;gl_FragColor=vec4(texture2D(t,vec2(v.x,v.y*0.5)).rgb*a,a);}");
  gl.compileShader(fragment);
  if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS) || !gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) return;

  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.viewport(0, 0, canvas.width, canvas.height);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = "chibbi.mp4";
  canvas.className = "chibi-mobile-render";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;z-index:1;pointer-events:none;display:none";
  img.after(canvas);

  const fit = () => {
    const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 528 / 752;
    const boxWidth = img.offsetWidth;
    const boxHeight = img.offsetHeight;
    const drawWidth = Math.min(boxWidth, boxHeight * ratio);
    const drawHeight = drawWidth / ratio;
    canvas.style.left = img.offsetLeft + (boxWidth - drawWidth) / 2 + "px";
    canvas.style.top = img.offsetTop + boxHeight - drawHeight + "px";
    canvas.style.width = drawWidth + "px";
    canvas.style.height = drawHeight + "px";
  };
  let shown = false;
  let lastTime = -1;
  let scheduled = false;
  const render = () => {
    if (video.readyState >= 2 && video.currentTime !== lastTime) {
      lastTime = video.currentTime;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!shown) {
        shown = true;
        fit();
        canvas.style.display = "block";
        img.style.setProperty("visibility", "hidden", "important");
      }
    }
  };
  const scheduleFrame = () => {
    if (scheduled || video.paused || document.hidden) return;
    scheduled = true;
    if (typeof video.requestVideoFrameCallback === "function") {
      video.requestVideoFrameCallback(() => {
        scheduled = false;
        render();
        scheduleFrame();
      });
    } else {
      requestAnimationFrame(() => {
        scheduled = false;
        render();
        scheduleFrame();
      });
    }
  };
  video.addEventListener("playing", scheduleFrame);
  video.addEventListener("loadeddata", render, { once: true });
  window.addEventListener("resize", fit, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(img);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) video.pause();
    else video.play().catch(() => {});
  });
  video.play().catch(() => {});
})();

(() => {
  const pattern = /simplilearn|freecodecamp|Cognitive/i;
  const cache = new Map();

  const trim = source => {
    const scale = Math.min(1, 2000 / source.naturalWidth);
    const w = Math.round(source.naturalWidth * scale);
    const h = Math.round(source.naturalHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(source, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    const blank = (start, step, count) => {
      let marks = 0;
      for (let i = 0; i < count; i++) {
        const p = (start + i * step) * 4;
        if (data[p + 3] > 10 && (data[p] < 238 || data[p + 1] < 238 || data[p + 2] < 238)) marks++;
      }
      return marks <= count * 0.01;
    };

    let top = 0, bottom = h - 1, left = 0, right = w - 1;
    while (top < bottom && blank(top * w, 1, w)) top++;
    while (bottom > top && blank(bottom * w, 1, w)) bottom--;
    while (left < right && blank(left, w, h)) left++;
    while (right > left && blank(right, w, h)) right--;

    top += 2;
    left += 2;
    bottom -= 2;
    right -= 2;

    const cut = document.createElement("canvas");
    cut.width = right - left + 1;
    cut.height = bottom - top + 1;
    cut.getContext("2d").drawImage(canvas, left, top, cut.width, cut.height, 0, 0, cut.width, cut.height);
    return cut.toDataURL("image/jpeg", 0.95);
  };

  const fix = img => {
    const src = img.getAttribute("src");
    if (!src || src.startsWith("data:") || !pattern.test(src)) return;
    const apply = url => { if (img.getAttribute("src") === src) img.src = url; };
    if (cache.has(src)) return apply(cache.get(src));
    const source = new Image();
    source.onload = () => {
      cache.set(src, trim(source));
      apply(cache.get(src));
    };
    source.src = src;
  };

  new MutationObserver(records => {
    records.forEach(record => {
      if (record.target.classList.contains("cert-viewer-img")) fix(record.target);
    });
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["src"] });
})();

(() => {
  const grid = document.getElementById("fbGrid");
  if (!grid) return;

  const match = () => {
    grid.querySelectorAll(".fb-card-benedict").forEach(card => {
      card.classList.replace("fb-card-benedict", "fb-card-vince");
    });
  };

  new MutationObserver(match).observe(grid, { childList: true, subtree: true });
  match();
})();

(() => {
  window.addEventListener("click", event => {
    const target = event.target;
    if (!target.closest || target.closest(".fb-like")) return;
    const card = target.closest("#feedback .fb-card");
    const text = target.closest("#certificates h2, #certificates p");
    const hidden = target.closest("#mnav:not(.open) a");
    if (!card && !text && !hidden) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
})();

(() => {
  const images = [...document.querySelectorAll("#certificates img")];
  const sources = new Set(images.map(img => img.dataset.fullSrc || img.getAttribute("src")));
  window.certCache = [...sources]
    .filter(src => src && !src.startsWith("data:"))
    .map(src => {
      const image = new Image();
      image.fetchPriority = "high";
      image.src = src;
      if (image.decode) image.decode().catch(() => {});
      return image;
    });

  const shape = img => {
    const frame = img.closest(".zx-frame");
    if (!frame) return;
    img.loading = "eager";
    const apply = () => {
      if (img.naturalWidth) {
        frame.style.setProperty("--cert-ratio", `${100 * img.naturalHeight / img.naturalWidth}%`);
      }
    };
    if (!img.naturalWidth) {
      const guess = /hackerr?ank|software/i.test(img.getAttribute("src") || "") ? "75%" : "70%";
      frame.style.setProperty("--cert-ratio", guess);
    }
    img.addEventListener("load", apply);
    apply();
  };

  const run = () => document.querySelectorAll("#certificates .zx-frame img").forEach(img => {
    if (img.dataset.shaped) return;
    img.dataset.shaped = "1";
    shape(img);
  });

  const section = document.getElementById("certificates");
  if (!section) return;
  new MutationObserver(run).observe(section, { childList: true, subtree: true });
  run();
})();

const CONTACT_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbyBNzrXKgOknNPF7wA3HL7Hmh5tL9pThPZ54FUAE_Qy6H1RLnwR48dAwrlP7S3rSUrK/exec";

window.sendMsg = async () => {
  const get = id => document.getElementById(id);
  const button = get("cf-btn");
  const status = get("cf-status");
  if (!button || button.disabled) return;

  const show = (text, color) => {
    status.textContent = text;
    status.style.setProperty("color", color, "important");
  };

  const data = {
    name: get("cf-name").value.trim(),
    email: get("cf-email").value.trim(),
    subject: get("cf-subject").value.trim(),
    message: get("cf-msg").value.trim(),
    website: get("cf-website").value
  };

  if (!data.name || !data.message || !data.email || !get("cf-email").checkValidity()) {
    show("Please enter your name, a valid email and a message.", "#f87171");
    return;
  }

  button.disabled = true;
  show("Sending...", "#a4a7b8");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(CONTACT_WEB_APP_URL, {
      method: "POST",
      body: new URLSearchParams(data),
      signal: controller.signal
    });
    const result = await response.json();
    if (!result.ok) throw new Error();
    ["cf-name", "cf-email", "cf-subject", "cf-msg"].forEach(id => { get(id).value = ""; });
    show("Message sent successfully!", "#4ade80");
  } catch {
    show("Message not sent. Please try again.", "#f87171");
  } finally {
    clearTimeout(timer);
    button.disabled = false;
  }
};

(() => {
  const panel = document.getElementById("assistantPanel");
  const widget = document.getElementById("assistantWidget");
  const launcher = document.getElementById("assistantLauncher");
  const closeButton = document.getElementById("assistantClose");
  const form = document.getElementById("assistantForm");
  const input = document.getElementById("assistantInput");
  const messages = document.getElementById("assistantMessages");
  if (!panel || !launcher || !form || !input || !messages) return;

  const history = [];
  let busy = false;
  const setOpen = open => {
    widget?.classList.toggle("assistant-open", open);
    panel.classList.toggle("open", open);
    panel.setAttribute("aria-hidden", String(!open));
    panel.inert = !open;
    launcher.setAttribute("aria-expanded", String(open));
    launcher.setAttribute("aria-label", open ? "Close AI assistant" : "Open AI assistant");
    if (open) window.setTimeout(() => input.focus({ preventScroll: true }), 160);
  };
  const addMessage = (text, role) => {
    const bubble = document.createElement("article");
    bubble.className = `assistant-message assistant-message-${role}`;
    bubble.textContent = text;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
    return bubble;
  };
  const answerFromPortfolio = question => {
    const q = question.toLowerCase();
    if (/project|work|healthsync|julia|resume|portfolio|bot|ddos/i.test(q)) {
      return "Danmark’s featured work includes HealthSync, a school clinic records system; JuliaAI, an AI companion and quiz platform; an AI resume analyzer; DanIoPing, a cloud database keep-alive tool; and DDoS Shield, a request-monitoring project. Open the Projects section to see them.";
    }
    if (/skill|stack|technology|tech|language|framework/i.test(q)) {
      return "Danmark works with web technologies including HTML, CSS, JavaScript, React, Tailwind CSS, Node.js, PHP, MySQL, Supabase, Git, Bootstrap, Java, Laravel, and C#. The Technical Stacks section has more details.";
    }
    if (/education|school|study|college|university|tup/i.test(q)) {
      return "Danmark studied Mobile App and Web Development at STI College Bacoor and is now studying Computer Programming at the Technological University of the Philippines Manila. You can see milestones in the Education section.";
    }
    if (/contact|email|hire|reach|message/i.test(q)) {
      return "You can reach Danmark through the Email Me button or the contact form. The LinkedIn and GitHub links are also available in the navigation.";
    }
    if (/certificate|certification|award/i.test(q)) {
      return "Danmark’s certificates include HackerRank, freeCodeCamp, Simplilearn, and Cognitive Class credentials. Open the Certificates section to view them.";
    }
    return "I can help with questions about Danmark’s projects, technical skills, education, certificates, or contact details. Try one of the suggested questions, or open the matching section in the portfolio.";
  };

  const submitQuestion = async question => {
    const clean = question.trim();
    if (!clean || busy) return;
    addMessage(clean, "user");
    input.value = "";
    busy = true;
    form.classList.add("is-busy");
    const pending = addMessage("Thinking…", "bot assistant-pending");
    try {
      try {
        const response = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            message: clean,
            history: history.slice(-8).map(item => ({ role: item.role, text: item.text }))
          })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || typeof result.reply !== "string" || !result.reply.trim()) {
          throw new Error(result.error || "Assistant service unavailable");
        }
        pending.textContent = result.reply.trim();
      } catch {
        pending.textContent = answerFromPortfolio(clean);
      }
      history.push({ role: "user", text: clean }, { role: "model", text: pending.textContent });
      if (history.length > 12) history.splice(0, history.length - 12);
    } finally {
      pending.classList.remove("assistant-pending");
      busy = false;
      form.classList.remove("is-busy");
      messages.scrollTop = messages.scrollHeight;
      input.focus({ preventScroll: true });
    }
  };

  launcher.addEventListener("click", () => setOpen(!panel.classList.contains("open")));
  closeButton?.addEventListener("click", () => setOpen(false));
  form.addEventListener("submit", event => {
    event.preventDefault();
    submitQuestion(input.value);
  });
  panel.querySelectorAll("[data-question]").forEach(button => {
    button.addEventListener("click", () => submitQuestion(button.dataset.question));
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && panel.classList.contains("open")) {
      setOpen(false);
      launcher.focus({ preventScroll: true });
    }
  });
})();

(() => {
  const grid = document.getElementById("fbGrid");
  if (!grid) return;

  const mark = () => {
    grid.querySelectorAll(".fb-card").forEach(card => {
      const avatar = card.querySelector(".fb-avatar");
      const role = card.querySelector(".fb-role");
      if (!avatar || !role || avatar.querySelector(".fb-code-badge")) return;
      if (!/^co[\s-]?dev(eloper)?$/i.test(role.textContent.trim())) return;
      const badge = document.createElement("span");
      badge.className = "fb-code-badge";
      badge.textContent = "</>";
      badge.title = "Co-Developer";
      avatar.classList.add("fb-avatar-codev");
      avatar.appendChild(badge);
    });
  };

  new MutationObserver(mark).observe(grid, { childList: true, subtree: true });
  mark();
})();

(() => {
  const graph = document.querySelector("#github .graph");
  const button = document.querySelector("#ghpop button");
  if (!graph || !button) return;
  graph.addEventListener("pointerover", e => {
    if (e.pointerType === "mouse" && e.target.closest("i[data-n]")) button.click();
  }, true);
  graph.addEventListener("pointerleave", e => {
    if (e.pointerType === "mouse") button.click();
  });
})();

(() => {
  let held = null, timer = 0, touched = false;
  const fire = (key, type) => key.dispatchEvent(new PointerEvent(type, { pointerType: "mouse" }));
  const release = delay => {
    const key = held;
    if (!key) return;
    clearTimeout(timer);
    timer = setTimeout(() => { fire(key, "pointerleave"); held = null; }, delay);
  };
  document.addEventListener("pointerdown", e => {
    touched = e.pointerType === "touch";
    const key = touched && e.target.closest(".kx-key");
    if (!key) return;
    clearTimeout(timer);
    held = key;
    fire(key, "pointerenter");
  }, true);
  document.addEventListener("pointerup", () => release(1500), true);
  document.addEventListener("pointercancel", () => release(0), true);
  document.addEventListener("click", e => {
    if (touched && e.target.closest(".kx-key")) e.stopPropagation();
  }, true);
  document.addEventListener("contextmenu", e => {
    if (e.target.closest(".kx-key")) e.preventDefault();
  });
})();

(() => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch (e) {}
  let ctx = null, last = 0;
  const positions = new WeakMap();

  const unlock = e => {
    if (!e.isTrusted) return;
    if (!ctx) ctx = new Ctx();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  };
  ["pointerup", "touchend", "keydown", "click"].forEach(t => window.addEventListener(t, unlock, true));

  const beep = (from, to, length, volume) => {
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  };

  window.addEventListener("click", e => {
    if (e.isTrusted) beep(900, 300, 0.07, 0.12);
  }, true);

  document.addEventListener("scroll", e => {
    const el = e.target === document ? document.scrollingElement : e.target;
    const pos = el.scrollTop + el.scrollLeft;
    const prev = positions.get(el);
    if (prev === undefined) return void positions.set(el, pos);
    const now = performance.now();
    if (Math.abs(pos - prev) < 90 || now - last < 70) return;
    positions.set(el, pos);
    last = now;
    beep(1800, 1200, 0.025, 0.04);
  }, { capture: true, passive: true });
})();

(() => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch (e) {}
  let ctx = null, room = null, last = 0, hovered = null;
  const positions = new WeakMap();

  const unlock = e => {
    if (!e.isTrusted) return;
    if (!ctx) {
      ctx = new Ctx();
      room = ctx.createDelay();
      room.delayTime.value = 0.085;
      const soft = ctx.createBiquadFilter(), again = ctx.createGain();
      soft.frequency.value = 2200;
      again.gain.value = 0.3;
      room.connect(soft);
      soft.connect(again).connect(room);
      soft.connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  };
  ["pointerup", "touchend", "keydown", "click"].forEach(t => window.addEventListener(t, unlock, true));

  const tone = (type, from, to, length, volume, pan, delay = 0) => {
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime + delay, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    let out = osc.connect(gain);
    if (ctx.createStereoPanner) {
      const side = ctx.createStereoPanner();
      side.pan.value = pan;
      out = out.connect(side);
    }
    out.connect(ctx.destination);
    out.connect(room);
    osc.start(t);
    osc.stop(t + length);
  };

  const panAt = x => Math.max(-0.8, Math.min(0.8, (x / innerWidth) * 2 - 1));

  window.addEventListener("click", e => {
    if (!e.isTrusted) return;
    const pan = panAt(e.clientX);
    tone("sine", 320, 90, 0.14, 0.16, pan);
    tone("triangle", 1400, 900, 0.05, 0.05, -pan, 0.015);
  }, true);

  document.addEventListener("pointerover", e => {
    const el = e.target.closest("a,button,.wx-card,i[data-n],.kx-key");
    if (el === hovered) return;
    hovered = el;
    if (el && (e.pointerType === "mouse" || el.matches(".kx-key"))) tone("sine", 520, 1040, 0.09, 0.05, panAt(e.clientX));
  }, true);

  document.addEventListener("scroll", e => {
    const el = e.target === document ? document.scrollingElement : e.target;
    const pos = el.scrollTop + el.scrollLeft;
    const prev = positions.get(el);
    if (prev === undefined) return void positions.set(el, pos);
    const now = performance.now();
    if (Math.abs(pos - prev) < 90 || now - last < 90) return;
    const down = pos > prev;
    positions.set(el, pos);
    last = now;
    if (el !== document.scrollingElement && el.scrollWidth > el.clientWidth + 10) tone("sine", down ? 380 : 760, down ? 760 : 380, 0.12, 0.09, down ? 0.7 : -0.7);
    else tone("triangle", down ? 700 : 420, down ? 420 : 700, 0.06, 0.035, down ? 0.35 : -0.35);
  }, { capture: true, passive: true });
})();

(() => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  let welcomed = false, thinking = 0;

  const tone = (freq, delay, length, volume, pan) => {
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    const t = ctx.currentTime + delay, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    let out = osc.connect(gain);
    if (ctx.createStereoPanner) {
      const side = ctx.createStereoPanner();
      side.pan.setValueAtTime(-pan, t);
      side.pan.linearRampToValueAtTime(pan, t + length);
      out = out.connect(side);
    }
    out.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  };

  const welcome = () => {
    if (welcomed || ctx.state !== "running") return;
    welcomed = true;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.5, 0.18, i % 2 ? 0.7 : -0.7));
  };
  ctx.onstatechange = welcome;
  welcome();
  ["pointerup", "touchend", "keydown", "click"].forEach(t => window.addEventListener(t, e => {
    if (e.isTrusted && ctx.state !== "running") ctx.resume().then(welcome).catch(() => {});
  }, true));

  const box = document.querySelector(".assistant-messages");
  if (!box) return;
  const stop = () => { clearInterval(thinking); thinking = 0; };
  new MutationObserver(list => list.forEach(m => {
    if (m.type === "childList") {
      m.addedNodes.forEach(n => {
        if (!n.classList) return;
        if (n.classList.contains("assistant-message-user")) {
          tone(600, 0, 0.12, 0.22, 0.6);
          tone(1200, 0.07, 0.14, 0.15, 0.8);
        }
        if (n.classList.contains("assistant-pending") && !thinking) {
          let side = 1;
          thinking = setInterval(() => {
            side = -side;
            tone(side > 0 ? 440 : 370, 0, 0.25, 0.09, side * 0.8);
          }, 450);
        }
      });
    } else if (thinking && /assistant-pending/.test(m.oldValue) && !m.target.classList.contains("assistant-pending")) {
      stop();
      tone(784, 0, 0.25, 0.22, -0.6);
      tone(1175, 0.12, 0.45, 0.2, 0.6);
    }
  })).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
})();

(() => {
  const panel = document.getElementById("assistantPanel");
  if (!panel) return;
  const body = document.body;
  let y = null;
  const sync = () => {
    const open = panel.classList.contains("open");
    if (open && y === null && matchMedia("(max-width: 700px)").matches) {
      y = scrollY;
      Object.assign(body.style, { position: "fixed", top: -y + "px", left: "0", right: "0" });
    } else if (!open && y !== null) {
      Object.assign(body.style, { position: "", top: "", left: "", right: "" });
      scrollTo({ top: y, behavior: "instant" });
      y = null;
    }
  };
  new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("click", e => {
    if (y !== null && !panel.contains(e.target) && e.target.closest('a[href^="#"]')) {
      document.getElementById("assistantClose")?.click();
      sync();
    }
  }, true);
})();
