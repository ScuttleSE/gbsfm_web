/* Zalgo: letters slowly collect combining marks above and below them until
 * the page looks cursed. Stopping puts the original text back. */
GBSFM.effects.zalgo = (function () {
  var MAX_MARKS = 8;  // per letter, so lines don't grow without end
  var edits = null, timer = null;

  function mark() {
    // U+0300..U+036F: combining diacritical marks
    return String.fromCharCode(0x300 + Math.floor(Math.random() * 0x70));
  }

  function curse() {
    var nodes = GBSFM.textNodes(document.body, true);
    for (var round = 0; round < 3 && nodes.length; round++) {
      var node = GBSFM.pick(nodes), text = node.nodeValue;
      var i = Math.floor(Math.random() * text.length);
      if (!/[A-Za-z0-9]/.test(text[i])) continue;
      var end = i + 1;
      while (end < text.length && /[\u0300-\u036F]/.test(text[end])) end++;
      if (end - i - 1 >= MAX_MARKS) continue;
      var added = '';
      for (var k = Math.floor(GBSFM.rand(1, 3)); k > 0; k--) added += mark();
      edits.set(node, text.slice(0, end) + added + text.slice(end));
    }
  }

  return {
    start: function () {
      edits = GBSFM.textEdits();
      timer = window.setInterval(function () { if (!document.hidden) curse(); }, 700);
    },
    stop: function () {
      window.clearInterval(timer);
      if (edits) edits.restore();
      edits = timer = null;
    }
  };
})();
