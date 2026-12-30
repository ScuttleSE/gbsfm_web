/* Emoji creep: now and then a word on the screen is replaced by an emoji
 * that sort of fits; words without one get a random emoji now and then.
 * Stopping puts the original text back. */
GBSFM.effects.emoji = (function () {
  var EMOJI = {
    music: '\uD83C\uDFB5', song: '\uD83C\uDFB6', songs: '\uD83C\uDFB6', radio: '\uD83D\uDCFB', listen: '\uD83C\uDFA7', listeners: '\uD83C\uDFA7', guitar: '\uD83C\uDFB8',
    drum: '\uD83E\uDD41', piano: '\uD83C\uDFB9', rock: '\uD83E\uDD18', metal: '\uD83E\uDD18', dance: '\uD83D\uDC83', party: '\uD83C\uDF89', vote: '\uD83D\uDDF3\uFE0F', votes: '\uD83D\uDDF3\uFE0F',
    upload: '\u2B06\uFE0F', uploading: '\u2B06\uFE0F', up: '\u2B06\uFE0F', down: '\u2B07\uFE0F', love: '\u2764\uFE0F', heart: '\u2764\uFE0F', hearts: '\uD83D\uDC95',
    heartbeats: '\uD83D\uDC93', happy: '\uD83D\uDE00', sad: '\uD83D\uDE22', cry: '\uD83D\uDE2D', laugh: '\uD83D\uDE02', cool: '\uD83D\uDE0E', hot: '\uD83D\uDD25', fire: '\uD83D\uDD25',
    cold: '\uD83E\uDD76', ice: '\uD83E\uDDCA', snow: '\u2744\uFE0F', rain: '\uD83C\uDF27\uFE0F', sun: '\u2600\uFE0F', moon: '\uD83C\uDF19', night: '\uD83C\uDF03', star: '\u2B50',
    stars: '\u2728', heaven: '\uD83D\uDE07', hell: '\uD83D\uDE08', devil: '\uD83D\uDE08', angel: '\uD83D\uDE07', ghost: '\uD83D\uDC7B', skull: '\uD83D\uDC80', dead: '\uD83D\uDC80',
    bee: '\uD83D\uDC1D', bees: '\uD83D\uDC1D', bzzzz: '\uD83D\uDC1D', zzz: '\uD83D\uDE34', cat: '\uD83D\uDC31', dog: '\uD83D\uDC36', fish: '\uD83D\uDC1F', bird: '\uD83D\uDC26',
    robot: '\uD83E\uDD16', alien: '\uD83D\uDC7D', space: '\uD83D\uDE80', rocket: '\uD83D\uDE80', time: '\u23F0', new: '\uD83C\uDD95', year: '\uD83D\uDCC5', home: '\uD83C\uDFE0',
    world: '\uD83C\uDF0D', water: '\uD83D\uDCA7', sea: '\uD83C\uDF0A', ocean: '\uD83C\uDF0A', tree: '\uD83C\uDF33', flower: '\uD83C\uDF38', rose: '\uD83C\uDF39', apple: '\uD83C\uDF4E',
    banana: '\uD83C\uDF4C', pizza: '\uD83C\uDF55', beer: '\uD83C\uDF7A', coffee: '\u2615', cake: '\uD83C\uDF82', money: '\uD83D\uDCB0', gold: '\uD83E\uDD47', king: '\uD83D\uDC51',
    queen: '\uD83D\uDC51', crown: '\uD83D\uDC51', eye: '\uD83D\uDC41\uFE0F', eyes: '\uD83D\uDC40', hand: '\u270B', ok: '\uD83D\uDC4C', yes: '\u2705', no: '\u274C',
    hello: '\uD83D\uDC4B', bye: '\uD83D\uDC4B', phone: '\uD83D\uDCF1', computer: '\uD83D\uDCBB', car: '\uD83D\uDE97', train: '\uD83D\uDE86', boat: '\u26F5', ship: '\uD83D\uDEA2',
    plane: '\u2708\uFE0F', running: '\uD83C\uDFC3', hill: '\u26F0\uFE0F', mountain: '\uD83C\uDFD4\uFE0F', glory: '\uD83C\uDFC6', box: '\uD83D\uDCE6', back: '\uD83D\uDD19',
    sorry: '\uD83D\uDE4F', turn: '\uD83D\uDD04', rules: '\uD83D\uDCCF', ai: '\uD83E\uDD16', garbage: '\uD83D\uDDD1\uFE0F', search: '\uD83D\uDD0E', stats: '\uD83D\uDCCA',
    favourites: '\u2B50', playlist: '\uD83D\uDCDC', comments: '\uD83D\uDCAC', rating: '\u2B50', paragraph: '\uD83D\uDCDD', letters: '\uD83D\uDD24',
    words: '\uD83D\uDD24', text: '\uD83D\uDCDD', page: '\uD83D\uDCC4', lizard: '\uD83E\uDD8E', robotic: '\uD83E\uDD16', heartbeat: '\uD83D\uDC93'
  };
  var RANDOM = ['\uD83E\uDD14', '\u2728', '\uD83D\uDCA5', '\uD83D\uDC1D', '\uD83E\uDD86', '\uD83C\uDF46', '\uD83C\uDF2D', '\uD83E\uDDC0', '\uD83E\uDD74', '\uD83E\uDEE0', '\uD83D\uDC41\uFE0F', '\uD83E\uDD80'];
  var edits = null, timer = null;

  function creep() {
    var nodes = GBSFM.textNodes(document.body, true), candidates = [];
    nodes.forEach(function (node) {
      var re = /[A-Za-z]{2,}/g, m;
      while ((m = re.exec(node.nodeValue))) {
        var emoji = EMOJI[m[0].toLowerCase()];
        if (emoji) candidates.push([node, m.index, m[0].length, emoji]);
      }
    });
    if (!candidates.length || Math.random() < 0.15) {
      // Nothing fits (or just for fun): a random word gets a random emoji.
      for (var attempt = 0; attempt < 10 && nodes.length; attempt++) {
        var node = GBSFM.pick(nodes), words = [], re = /[A-Za-z]{3,}/g, m;
        while ((m = re.exec(node.nodeValue))) words.push([m.index, m[0].length]);
        if (words.length) {
          var w = GBSFM.pick(words);
          candidates = [[node, w[0], w[1], GBSFM.pick(RANDOM)]];
          break;
        }
      }
    }
    if (!candidates.length) return;
    var c = GBSFM.pick(candidates), text = c[0].nodeValue;
    edits.set(c[0], text.slice(0, c[1]) + c[3] + text.slice(c[1] + c[2]));
  }

  return {
    start: function () {
      edits = GBSFM.textEdits();
      timer = window.setInterval(function () { if (!document.hidden) creep(); }, GBSFM.preview ? 800 : 2500);
    },
    stop: function () {
      window.clearInterval(timer);
      if (edits) edits.restore();
      edits = timer = null;
    }
  };
})();
