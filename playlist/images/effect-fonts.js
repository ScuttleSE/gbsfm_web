/* Font roulette: every word gets a random font from the ones most computers
 * have. */
GBSFM.effects.fonts = (function () {
  var FONTS = ['"Comic Sans MS", "Comic Neue", cursive', 'Impact, Haettenschweiler, "Arial Black", sans-serif',
               '"Courier New", Courier, monospace', 'Papyrus, fantasy', '"Times New Roman", Times, serif',
               '"Brush Script MT", "Segoe Script", cursive', 'Georgia, serif', '"Trebuchet MS", sans-serif',
               '"Lucida Console", Monaco, monospace', '"Arial Black", Gadget, sans-serif'];
  var text = GBSFM.wrapText({
    className: 'gbsfm-fonts',
    unit: 'word',
    make: function (word) {
      var span = document.createElement('span');
      span.style.fontFamily = GBSFM.pick(FONTS);
      span.textContent = word;
      return span;
    }
  });
  return {start: text.start, stop: text.stop};
})();
