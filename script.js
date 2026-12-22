;(function () {
  if (!window.matchMedia('(max-width: 960px)').matches) return;
  var wrap = document.querySelector('.hero.hx .photo-wrap');
  var img = wrap && wrap.querySelector('.portrait-img');
  if (!img) return;

  var canvas = document.createElement('canvas');
  canvas.width = 700;
  canvas.height = 1000;
  canvas.setAttribute('aria-hidden', 'true');
  var gl = canvas.getContext('webgl');
  if (!gl) return;

  function shader(type, code) {
    var s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    return s;
  }
  var prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER,
    'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x+1.,1.-p.y)*.5;gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER,
    'precision mediump float;uniform sampler2D t;varying vec2 v;void main(){' +
    'float a=texture2D(t,vec2(v.x,.5+v.y*.5)).r;' +
    'gl_FragColor=vec4(min(texture2D(t,vec2(v.x,v.y*.5)).rgb,vec3(a)),a);}'));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) {
    gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  });
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  var video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.src = 'chibi.mp4';

  function place() {
    canvas.style.cssText = 'position:absolute;z-index:1;pointer-events:none;object-fit:contain;object-position:center bottom;' +
      'left:' + img.offsetLeft + 'px;top:' + img.offsetTop + 'px;width:' + img.offsetWidth + 'px;height:' + img.offsetHeight + 'px';
  }

  var shown = false;
  function draw() {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!shown) {
      shown = true;
      wrap.appendChild(canvas);
      place();
      // itigil ang pag-decode ng webp pero panatilihin ang sukat
      var source = wrap.querySelector('picture source');
      if (source) source.remove();
      img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="700" height="1000"/>';
      img.alt = '';
      img.onload = place;
      if ('ResizeObserver' in window) new ResizeObserver(place).observe(img);
    }
    next();
  }
  function next() {
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(draw);
    else window.requestAnimationFrame(draw);
  }

  video.addEventListener('playing', next, { once: true });
  function play() {
    var q = video.play();
    if (q) q.catch(function () {});
  }
  play();
  document.addEventListener('touchstart', play, { once: true, passive: true });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) play(); });
})();
