;(function () {
  var wrap = document.querySelector('.hero.hx .photo-wrap');
  var img = wrap && wrap.querySelector('.portrait-img');
  if (!img || !window.matchMedia('(max-width: 960px)').matches) return;

  var ua = navigator.userAgent;
  var apple = /iP(hone|ad|od)/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Android/.test(ua));
  var video = document.createElement('video');
  if (apple || !video.canPlayType('video/webm; codecs="vp9"')) return;

  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.autoplay = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.setAttribute('playsinline', '');
  video.setAttribute('aria-label', img.alt);
  video.style.cssText = 'position:absolute;z-index:1;object-fit:contain;object-position:center bottom;pointer-events:none;visibility:hidden';
  video.src = 'danmarrkk-mobile.webm';
  wrap.appendChild(video);

  function fit() {
    video.style.left = img.offsetLeft + 'px';
    video.style.top = img.offsetTop + 'px';
    video.style.width = img.offsetWidth + 'px';
    video.style.height = img.offsetHeight + 'px';
  }

  video.addEventListener('playing', function () {
    var source = img.parentNode.querySelector('source');
    if (source) source.remove();
    img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='525' height='750'/%3E";
    img.style.visibility = 'hidden';
    video.style.visibility = 'visible';
    fit();
  }, { once: true });

  img.addEventListener('load', fit);
  window.addEventListener('resize', fit);
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(wrap);

  var played = video.play();
  if (played) played.catch(function () {});
})();
