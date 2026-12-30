/* Mirrored: every letter and every image is flipped on its own, in place.
 * The text still runs left to right in the same order; only each glyph is
 * mirrored.
 *
 * Each text node becomes a <span class="gbsfm-mirror"> holding one
 * nowrap span per word (so lines still only break between words) with one
 * flipped inline-block span per letter. The original text node is kept and
 * put back on stop(). Text the page adds later (new comments, the
 * now-playing title, ...) is mirrored as it appears. */
GBSFM.effects.mirror = (function () {
  // Elements whose text must stay as it is.
  var SKIP = {SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1,
              OPTION: 1, CANVAS: 1, SVG: 1, IFRAME: 1, TITLE: 1, HEAD: 1};
  var style = null, observer = null, originals = [];

  function graphemes(text) {
    if (window.Intl && Intl.Segmenter) {
      return Array.from(new Intl.Segmenter(undefined, {granularity: 'grapheme'}).segment(text),
                        function (s) { return s.segment; });
    }
    return Array.from(text);  // code points
  }

  function skip(element) {
    for (var e = element; e; e = e.parentElement) {
      if (SKIP[e.nodeName.toUpperCase()] || e.isContentEditable ||
          e.id === 'effect-toggle-box' || e.classList.contains('gbsfm-mirror')) return true;
    }
    return false;
  }

  function mirrorText(node) {
    if (!node.nodeValue.trim() || !node.parentElement || skip(node.parentElement)) return;
    var box = document.createElement('span');
    box.className = 'gbsfm-mirror';
    node.nodeValue.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        box.appendChild(document.createTextNode(part));
        return;
      }
      var word = document.createElement('span');
      word.className = 'gbsfm-mirror-word';
      graphemes(part).forEach(function (letter) {
        var span = document.createElement('span');
        span.className = 'gbsfm-mirror-letter';
        span.textContent = letter;
        word.appendChild(span);
      });
      box.appendChild(word);
    });
    node.parentNode.replaceChild(box, node);
    originals.push([box, node]);
  }

  function mirrorTree(root) {
    if (root.nodeType === Node.TEXT_NODE) return mirrorText(root);
    if (root.nodeType !== Node.ELEMENT_NODE || skip(root)) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(mirrorText);
  }

  function watch() {
    observer.observe(document.body, {childList: true, subtree: true, characterData: true});
  }

  return {
    start: function () {
      style = document.createElement('style');
      style.textContent =
        '.gbsfm-mirror-word{white-space:nowrap}' +
        '.gbsfm-mirror-letter{display:inline-block;transform:scaleX(-1)}' +
        'img{transform:scaleX(-1)}';
      document.head.appendChild(style);
      mirrorTree(document.body);
      observer = new MutationObserver(function (mutations) {
        observer.disconnect();  // our own changes must not trigger us again
        originals = originals.filter(function (pair) { return pair[0].isConnected; });
        mutations.forEach(function (m) {
          if (m.type === 'characterData') mirrorText(m.target);
          else m.addedNodes.forEach(mirrorTree);
        });
        watch();
      });
      watch();
    },
    stop: function () {
      if (observer) observer.disconnect();
      originals.forEach(function (pair) {
        if (pair[0].parentNode) pair[0].parentNode.replaceChild(pair[1], pair[0]);
      });
      originals = [];
      if (style) style.parentNode.removeChild(style);
      style = observer = null;
    }
  };
})();
