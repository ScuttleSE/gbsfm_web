/* Drunk: the page slowly sways and rocks, and the text now and then goes
 * double. */
GBSFM.effects.drunk = (function () {
  var style = null, blocks = [];
  return {
    start: function () {
      style = GBSFM.addStyle(
        '@keyframes gbsfm-drunk{0%,100%{transform:rotate(-1.2deg) translate(-8px,2px)}' +
        '25%{transform:rotate(.5deg) translate(4px,-3px)}50%{transform:rotate(1.4deg) translate(9px,1px)}' +
        '75%{transform:rotate(-.3deg) translate(-3px,3px)}}' +
        '@keyframes gbsfm-double{0%,100%{text-shadow:0 0 0 transparent}' +
        '40%,60%{text-shadow:5px 1px 1px rgba(0,0,0,.35)}}' +
        '[data-gbsfm-drunk]{animation:gbsfm-drunk 9s ease-in-out infinite,gbsfm-double 6.5s ease-in-out infinite}');
      blocks = GBSFM.pivot.use().slice();
      blocks.forEach(function (el) { el.setAttribute('data-gbsfm-drunk', ''); });
    },
    stop: function () {
      blocks.forEach(function (el) { el.removeAttribute('data-gbsfm-drunk'); });
      blocks = [];
      GBSFM.pivot.release();
      if (style) style.parentNode.removeChild(style);
      style = null;
    }
  };
})();
