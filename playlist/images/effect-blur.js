/* Blurry: the whole page is blurred except a sharp circle around the mouse
 * pointer (or the finger on touch screens). A see-through layer with a
 * backdrop blur and a hole cut out by a mask; clicks go through it. */
GBSFM.effects.blur = (function () {
  var RADIUS = 90;  // px, sharp part around the pointer
  var layer = null, style = null, unfollow = null, unhole = null;

  function moveTo(x, y) {
    layer.style.setProperty('--gbsfm-x', x + 'px');
    layer.style.setProperty('--gbsfm-y', y + 'px');
  }

  return {
    start: function () {
      style = GBSFM.addStyle(
        '#gbsfm-blur{position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;' +
        'z-index:9990;-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);' +
        GBSFM.maskCss(GBSFM.holeMask(RADIUS, 15)) + '}');
      layer = GBSFM.fx(document.createElement('div'));
      layer.id = 'gbsfm-blur';
      document.body.appendChild(layer);
      moveTo(window.innerWidth / 2, window.innerHeight / 2);
      unfollow = GBSFM.followPointer(moveTo);
      unhole = GBSFM.toggleHole(layer);
    },
    stop: function () {
      if (unfollow) unfollow();
      if (unhole) unhole();
      if (layer) layer.parentNode.removeChild(layer);
      if (style) style.parentNode.removeChild(style);
      layer = style = unfollow = unhole = null;
    }
  };
})();
