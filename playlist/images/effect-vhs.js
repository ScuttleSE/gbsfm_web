/* VHS: scan lines, colour fringes on the text, a tracking band that rolls
 * down the screen now and then, and the on-screen display of an old video
 * recorder. Nothing flashes. */
GBSFM.effects.vhs = (function () {
  var MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var layer = null, band = null, clock = null, style = null, clockTimer = null, bandTimer = null;

  function tick() {
    var d = new Date(), h = d.getHours();
    clock.textContent = (h < 12 ? 'AM ' : 'PM ') + ((h + 11) % 12 + 1) + ':' +
      ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2) + '\n' +
      MONTHS[d.getMonth()] + '.' + ('0' + d.getDate()).slice(-2) + ' ' + d.getFullYear();
  }

  function roll() {
    bandTimer = window.setTimeout(function () {
      band.classList.remove('gbsfm-rolling');
      void band.offsetWidth;  // restart the animation
      if (!document.hidden) band.classList.add('gbsfm-rolling');
      roll();
    }, GBSFM.rand(8000, 20000));
  }

  function el(id, text) {
    var e = GBSFM.fx(document.createElement('div'));
    e.id = id;
    if (text) e.textContent = text;
    layer.appendChild(e);
    return e;
  }

  return {
    start: function () {
      style = GBSFM.addStyle(
        'body{text-shadow:-1px 0 rgba(255,0,70,.5),1px 0 rgba(0,200,255,.5)}' +
        '#gbsfm-vhs{position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9990;' +
        'background:repeating-linear-gradient(rgba(0,0,0,.13) 0 1px,transparent 1px 3px),' +
        'radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,.35) 100%)}' +
        '#gbsfm-vhs-band{position:absolute;left:0;width:100%;height:70px;top:-80px;' +
        '-webkit-backdrop-filter:blur(1.5px) saturate(1.8) brightness(1.15);' +
        'backdrop-filter:blur(1.5px) saturate(1.8) brightness(1.15);' +
        'background:repeating-linear-gradient(transparent 0 6px,rgba(255,255,255,.18) 6px 7px,transparent 7px 13px)}' +
        '#gbsfm-vhs-band.gbsfm-rolling{animation:gbsfm-vhs-roll 3.5s linear}' +
        '@keyframes gbsfm-vhs-roll{from{top:-80px}to{top:100%}}' +
        '#gbsfm-vhs-play,#gbsfm-vhs-clock{position:absolute;font:bold 22px/1.2 "Courier New",monospace;' +
        'color:#fff;letter-spacing:2px;white-space:pre;' +
        'text-shadow:2px 2px 0 rgba(0,0,0,.6),-1px 0 rgba(255,0,70,.6),1px 0 rgba(0,200,255,.6)}' +
        '#gbsfm-vhs-play{top:18px;right:28px}' +
        '#gbsfm-vhs-clock{bottom:115px;right:28px;text-align:right}');
      layer = GBSFM.fx(document.createElement('div'));
      layer.id = 'gbsfm-vhs';
      band = el('gbsfm-vhs-band');
      el('gbsfm-vhs-play', 'PLAY \u25B6');
      clock = el('gbsfm-vhs-clock');
      document.body.appendChild(layer);
      tick();
      clockTimer = window.setInterval(tick, 1000);
      roll();
    },
    stop: function () {
      window.clearInterval(clockTimer);
      window.clearTimeout(bandTimer);
      if (layer) layer.parentNode.removeChild(layer);
      if (style) style.parentNode.removeChild(style);
      layer = band = clock = style = clockTimer = bandTimer = null;
    }
  };
})();
