/* Gremlins: letters slowly swap places with their neighbour or turn into
 * look-alikes (o -> 0, e -> 3, ...). It starts with a change every second
 * or so and gets faster the longer the page is open (on the /effects
 * preview it starts as if it had been open for a while). Stopping puts the
 * original text back. */
GBSFM.effects.gremlins = (function () {
  var LOOKALIKES = {o: '0', O: '0', e: '3', E: '3', l: '1', i: '1', I: '1', a: '4', A: '4',
                    s: '5', S: '5', t: '7', T: '7', b: '6', B: '8', g: '9', z: '2', Z: '2',
                    0: 'O', 1: 'l', 3: 'E', 5: 'S'};
  var LETTER = /[A-Za-z0-9\u00C0-\u024F]/;
  var edits = null, timer = null, started = 0;

  function mischief() {
    var nodes = GBSFM.textNodes(document.body, true);
    for (var attempt = 0; attempt < 20 && nodes.length; attempt++) {
      var node = GBSFM.pick(nodes), text = node.nodeValue;
      var i = Math.floor(Math.random() * text.length);
      if (!LETTER.test(text[i])) continue;
      if (Math.random() < 0.5 && i + 1 < text.length && LETTER.test(text[i + 1]) && text[i] !== text[i + 1]) {
        edits.set(node, text.slice(0, i) + text[i + 1] + text[i] + text.slice(i + 2));
        return;
      }
      if (LOOKALIKES[text[i]]) {
        edits.set(node, text.slice(0, i) + LOOKALIKES[text[i]] + text.slice(i + 1));
        return;
      }
    }
  }

  function next() {
    if (!document.hidden) mischief();
    // Every 1.5 s at first, down to every 0.3 s after ten minutes.
    var minutes = (Date.now() - started) / 60000;
    timer = window.setTimeout(next, Math.max(300, 1500 - minutes * 120));
  }

  return {
    start: function () {
      edits = GBSFM.textEdits();
      started = Date.now() - (GBSFM.preview ? 8 * 60000 : 0);
      for (var i = 0; i < 3; i++) mischief();  // something to notice right away
      timer = window.setTimeout(next, 1000);
    },
    stop: function () {
      window.clearTimeout(timer);
      if (edits) edits.restore();
      edits = timer = null;
    }
  };
})();
