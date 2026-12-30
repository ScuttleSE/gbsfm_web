/* Blurry: the whole page is blurred except a sharp circle around the mouse
 * pointer (or the finger on touch screens). A see-through layer with a
 * backdrop blur and a hole cut out by a mask; clicks go through it. */
GBSFM.effects.blur = (function () {
  var RADIUS = 90;  // px, sharp part around the pointer
  var layer = null, style = null;

  function moveTo(x, y) {
    if (!layer) return;
    layer.style.setProperty('--gbsfm-x', x + 'px');
    layer.style.setProperty('--gbsfm-y', y + 'px');
  }
  function onMouse(event) { moveTo(event.clientX, event.clientY); }
  function onTouch(event) {
    if (event.touches.length) moveTo(event.touches[0].clientX, event.touches[0].clientY);
  }

  return {
    start: function () {
      var mask = 'radial-gradient(circle at var(--gbsfm-x) var(--gbsfm-y), ' +
                 'transparent ' + (RADIUS - 15) + 'px, #000 ' + RADIUS + 'px)';
      style = document.createElement('style');
      style.textContent =
        '#gbsfm-blur{position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;' +
        'z-index:9990;-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);' +
        '-webkit-mask-image:' + mask + ';mask-image:' + mask + '}' +
        // Keep the sidebar on/off link readable above the blur.
        '#effect-toggle-box{position:relative;z-index:9995}';
      document.head.appendChild(style);
      layer = document.createElement('div');
      layer.id = 'gbsfm-blur';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
      moveTo(window.innerWidth / 2, window.innerHeight / 2);
      document.addEventListener('mousemove', onMouse, {passive: true});
      document.addEventListener('touchstart', onTouch, {passive: true});
      document.addEventListener('touchmove', onTouch, {passive: true});
    },
    stop: function () {
      document.removeEventListener('mousemove', onMouse);
      document.removeEventListener('touchstart', onTouch);
      document.removeEventListener('touchmove', onTouch);
      if (layer) layer.parentNode.removeChild(layer);
      if (style) style.parentNode.removeChild(style);
      layer = style = null;
    }
  };
})();
