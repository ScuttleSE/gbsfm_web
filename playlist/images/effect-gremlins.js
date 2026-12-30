/* Gremlins: letters slowly swap places with their neighbour or turn into
 * look-alikes (o -> 0, e -> 3, ...). It starts with one change every few
 * seconds and gets faster the longer the page is open. On the /effects
 * preview it goes much faster, so it can be seen at all. Stopping puts the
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
    // Every 4 s at first, down to every 0.5 s after half an hour; on the
    // preview every 1.5 s down to 0.3 s.
    var minutes = (Date.now() - started) / 60000;
    timer = window.setTimeout(next, GBSFM.preview ? Math.max(300, 1500 - minutes * 120)
                                                  : Math.max(500, 4000 - minutes * 120));
  }

  return {
    start: function () {
      edits = GBSFM.textEdits();
      started = Date.now();
      if (GBSFM.preview) for (var i = 0; i < 3; i++) mischief();  // something to see right away
      timer = window.setTimeout(next, GBSFM.preview ? 1000 : 1500);
    },
    stop: function () {
      window.clearTimeout(timer);
      if (edits) edits.restore();
      edits = timer = null;
    }
  };
})();
