/* Mirrored: every letter and every image is flipped on its own, in place.
 * The text still runs left to right in the same order; only each glyph is
 * mirrored. Text the page adds later (new comments, the now-playing title,
 * ...) is mirrored as it appears; stopping puts the original text back. */
GBSFM.effects.mirror = (function () {
  var style = null;
  var text = GBSFM.wrapText({
    className: 'gbsfm-mirror',
    unit: 'letter',
    make: function (letter) {
      var span = document.createElement('span');
      span.className = 'gbsfm-mirror-letter';
      span.textContent = letter;
      return span;
    }
  });
  return {
    start: function () {
      style = GBSFM.addStyle('.gbsfm-mirror-letter{display:inline-block;transform:scaleX(-1)}' +
                             'img:not([data-gbsfm-fx]){transform:scaleX(-1)}');
      text.start();
    },
    stop: function () {
      text.stop();
      if (style) style.parentNode.removeChild(style);
      style = null;
    }
  };
})();
