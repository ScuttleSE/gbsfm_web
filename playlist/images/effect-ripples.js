/* Ripples: clicking (or tapping) anywhere sends a water ripple through the
 * page that really bends what is under it. Now and then a drop falls by
 * itself. Uses an SVG displacement filter on the page's top-level blocks,
 * only while a ripple runs. */
GBSFM.effects.ripples = (function () {
  var DURATION = 1.8;  // s
  var MAX_SIZE = 900;  // px, diameter at the end
  var svg = null, ring = null, blocks = [], ripple = null, frame = null, dropTimer = null;
  var NS = 'http://www.w3.org/2000/svg';

  // A displacement map of a few concentric waves: red and green say how far
  // to push each pixel outwards (128 = not at all).
  function makeRing() {
    var size = 256, c = document.createElement('canvas');
    c.width = c.height = size;
    var ctx = c.getContext('2d'), img = ctx.createImageData(size, size), half = size / 2;
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var dx = x - half + 0.5, dy = y - half + 0.5, d = Math.sqrt(dx * dx + dy * dy) / half, a = 0;
        if (d > 0.45 && d < 1) a = Math.sin(Math.PI * (d - 0.45) / 0.55) * Math.sin(d * Math.PI * 7);
        var i = (y * size + x) * 4, dd = d * half || 1;
        img.data[i] = 128 + 127 * a * dx / dd;
        img.data[i + 1] = 128 + 127 * a * dy / dd;
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  function filterFor(i) {
    var filter = document.createElementNS(NS, 'filter');
    filter.setAttribute('id', 'gbsfm-ripple-' + i);
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    filter.setAttribute('filterUnits', 'userSpaceOnUse');
    filter.setAttribute('x', '-50'); filter.setAttribute('y', '-50');
    filter.setAttribute('width', '100000'); filter.setAttribute('height', '100000');
    filter.innerHTML =
      '<feFlood flood-color="rgb(128,128,128)" result="flat"/>' +
      '<feImage preserveAspectRatio="none" result="ring"/>' +
      '<feMerge result="map"><feMergeNode in="flat"/><feMergeNode in="ring"/></feMerge>' +
      '<feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G"/>';
    filter.querySelector('feImage').setAttribute('href', ring);
    svg.appendChild(filter);
    return filter;
  }

  function drop(x, y) {
    if (document.hidden) return;
    clearBlocks();
    blocks = GBSFM.pageBlocks().map(function (el, i) {
      var filter = svg.querySelector('#gbsfm-ripple-' + i) || filterFor(i);
      var r = el.getBoundingClientRect();
      el.style.filter = 'url(#gbsfm-ripple-' + i + ')';
      return {el: el, image: filter.querySelector('feImage'), map: filter.querySelector('feDisplacementMap'),
              x: x - r.left, y: y - r.top};
    });
    ripple = {start: performance.now()};
    if (frame === null) frame = window.requestAnimationFrame(animate);
  }

  function animate(now) {
    var t = (now - ripple.start) / 1000 / DURATION;
    if (t >= 1) {
      clearBlocks();
      frame = null;
      return;
    }
    var size = 40 + (MAX_SIZE - 40) * (1 - Math.pow(1 - t, 2)), strength = 36 * (1 - t);
    blocks.forEach(function (b) {
      b.image.setAttribute('x', b.x - size / 2);
      b.image.setAttribute('y', b.y - size / 2);
      b.image.setAttribute('width', size);
      b.image.setAttribute('height', size);
      b.map.setAttribute('scale', strength);
    });
    frame = window.requestAnimationFrame(animate);
  }

  function clearBlocks() {
    blocks.forEach(function (b) { GBSFM.clearStyle(b.el, ['filter']); });
    blocks = [];
  }

  function onPointer(e) { drop(e.clientX, e.clientY); }

  function rain() {
    dropTimer = window.setTimeout(function () {
      drop(GBSFM.rand(0.1, 0.9) * window.innerWidth, GBSFM.rand(0.1, 0.8) * window.innerHeight);
      rain();
    }, GBSFM.rand(12000, 25000));
  }

  return {
    start: function () {
      ring = ring || makeRing();
      svg = GBSFM.fx(document.createElementNS(NS, 'svg'));
      svg.setAttribute('width', '0');
      svg.setAttribute('height', '0');
      svg.style.position = 'absolute';
      document.body.appendChild(svg);
      document.addEventListener('pointerdown', onPointer, {passive: true});
      rain();
    },
    stop: function () {
      document.removeEventListener('pointerdown', onPointer);
      window.clearTimeout(dropTimer);
      if (frame !== null) window.cancelAnimationFrame(frame);
      clearBlocks();
      if (svg) svg.parentNode.removeChild(svg);
      svg = frame = dropTimer = ripple = null;
    }
  };
})();
