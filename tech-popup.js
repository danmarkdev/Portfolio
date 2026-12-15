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
