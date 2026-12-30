/* Flashlight: the page is dark except a torch-lit circle around the mouse
 * pointer (or finger). Clicks go through the dark. */
GBSFM.effects.flashlight = (function () {
  var RADIUS = 130;  // px
  var layer = null, style = null, unfollow = null, unhole = null;

  function moveTo(x, y) {
    layer.style.setProperty('--gbsfm-x', x + 'px');
    layer.style.setProperty('--gbsfm-y', y + 'px');
  }

  return {
    start: function () {
      style = GBSFM.addStyle(
        '#gbsfm-flashlight{position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;' +
        'z-index:9990;background:rgba(5,5,15,0.94);' + GBSFM.maskCss(GBSFM.holeMask(RADIUS, 60)) + '}' +
        // A warm tint inside the beam.
        '#gbsfm-flashlight-beam{position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;' +
        'z-index:9989;mix-blend-mode:multiply;background:radial-gradient(circle at var(--gbsfm-x) ' +
        'var(--gbsfm-y), #fff6d8 0, #ffe9b0 ' + RADIUS + 'px, transparent ' + (RADIUS + 1) + 'px)}');
      layer = GBSFM.fx(document.createElement('div'));
      layer.id = 'gbsfm-flashlight';
      var beam = GBSFM.fx(document.createElement('div'));
      beam.id = 'gbsfm-flashlight-beam';
      layer.appendChild(beam);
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
