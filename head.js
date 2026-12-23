  (function () {
    var KEY = 'danmarkScrollY';
    addEventListener('pagehide', function () {
      try { sessionStorage.setItem(KEY, String(scrollY)); } catch (e) {}
    });
    var nav = performance.getEntriesByType('navigation')[0];
    var saved = null;
    try { saved = sessionStorage.getItem(KEY); } catch (e) {}
    if (!nav || nav.type !== 'reload' || saved === null) return;
    history.scrollRestoration = 'manual';
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    var stop = false;
    ['wheel', 'touchstart', 'mousedown', 'keydown'].forEach(function (t) {
      addEventListener(t, function () { stop = true; }, { once: true, passive: true });
    });
    function restore() { if (!stop) scrollTo({ top: +saved, behavior: 'instant' }); }
    addEventListener('DOMContentLoaded', restore);
    addEventListener('load', function () { [0, 300, 900].forEach(function (ms) { setTimeout(restore, ms); }); });
  })();
try{var n=performance.getEntriesByType('navigation')[0],c=new URLSearchParams(location.search).get('return')==='contact'||/\/contact(\.html)?([?#]|$)/.test(document.referrer),k='danmarkPortfolioEnteredSession';if(c)sessionStorage.setItem(k,'1');if(c||(n&&n.type!=='navigate'&&sessionStorage.getItem(k)==='1'))document.documentElement.classList.add('portfolio-entered')}catch(e){}

document.documentElement.classList.add('nav-still');
addEventListener('load', function () {
  setTimeout(function () { document.documentElement.classList.remove('nav-still'); }, 1200);
});
