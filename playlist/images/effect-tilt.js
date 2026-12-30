/* Tilt: the page turns half a degree per minute while it is open, so after
 * a long listening session it is lying on its side. */
GBSFM.effects.tilt = (function () {
  var DEGREES_PER_MINUTE = 0.5;
  var speed = 1,  // 20 times faster on the /effects preview
      started = 0, timer = null, blocks = [];
  function turn() {
    var angle = (Date.now() - started) / 60000 * DEGREES_PER_MINUTE * speed;
    blocks = GBSFM.pivot.blocks().slice();
    blocks.forEach(function (el) {
      el.style.transition = 'rotate 2s linear';
      el.style.rotate = angle.toFixed(3) + 'deg';
    });
  }
  return {
    start: function () {
      GBSFM.pivot.use();
      speed = GBSFM.preview ? 20 : 1;
      started = Date.now();
      turn();
      timer = window.setInterval(turn, 2000);
    },
    stop: function () {
      window.clearInterval(timer);
      GBSFM.pivot.blocks().concat(blocks).forEach(function (el) {
        GBSFM.clearStyle(el, ['rotate', 'transition']);
      });
      GBSFM.pivot.release();
      blocks = [];
      timer = null;
    }
  };
})();
