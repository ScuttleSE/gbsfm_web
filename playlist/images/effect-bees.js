/* Bees: a small swarm of bees chases the mouse pointer (or finger). When
 * the pointer rests, they buzz around it; with no pointer they roam. */
GBSFM.effects.bees = GBSFM.canvasEffect({
  init: function (w, h) {
    var bees = [];
    for (var i = 0; i < 14; i++) {
      bees.push({x: GBSFM.rand(0, w), y: GBSFM.rand(0, h), vx: 0, vy: 0, angle: GBSFM.rand(0, 6.3),
                 orbit: GBSFM.rand(20, 70), spin: GBSFM.rand(1.5, 4) * (Math.random() < 0.5 ? -1 : 1),
                 flap: GBSFM.rand(0, 6.3), speed: GBSFM.rand(220, 340)});
    }
    return {bees: bees, pointer: null, moved: 0, t: 0, unfollow: null};
  },
  onStart: function (s) {
    s.unfollow = GBSFM.followPointer(function (x, y) { s.pointer = [x, y]; s.moved = s.t; });
  },
  onStop: function (s) { s.unfollow(); },
  frame: function (ctx, s, dt, w, h) {
    s.t += dt;
    // Where the swarm goes: the pointer, or a lazy loop if there is none.
    var tx = w / 2 + Math.sin(s.t * 0.3) * w * 0.35, ty = h / 2 + Math.sin(s.t * 0.47) * h * 0.3;
    if (s.pointer && s.t - s.moved < 30) { tx = s.pointer[0]; ty = s.pointer[1]; }
    s.bees.forEach(function (b) {
      b.angle += b.spin * dt;
      var gx = tx + Math.cos(b.angle) * b.orbit, gy = ty + Math.sin(b.angle) * b.orbit * 0.7;
      var dx = gx - b.x, dy = gy - b.y;
      b.vx += (dx * 4 + GBSFM.rand(-400, 400)) * dt;
      b.vy += (dy * 4 + GBSFM.rand(-400, 400)) * dt;
      var v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (v > b.speed) { b.vx *= b.speed / v; b.vy *= b.speed / v; }
      b.vx *= 0.98;
      b.vy *= 0.98;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.flap += dt * 50;
      drawBee(ctx, b);
    });

    function drawBee(c, b) {
      c.save();
      c.translate(b.x, b.y);
      c.rotate(Math.atan2(b.vy, b.vx));
      // wings
      c.fillStyle = 'rgba(220,240,255,0.75)';
      c.strokeStyle = 'rgba(80,80,100,0.5)';
      c.lineWidth = 0.7;
      var wing = 3 + Math.abs(Math.sin(b.flap)) * 3;
      [-1, 1].forEach(function (side) {
        c.beginPath();
        c.ellipse(-1, side * 4, 4, wing, side * 0.4, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      });
      // body with stripes
      c.beginPath();
      c.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2);
      c.fillStyle = '#f5c400';
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = '#1a1a1a';
      c.fillRect(-4, -5, 2.2, 10);
      c.fillRect(0, -5, 2.2, 10);
      c.restore();
      c.lineWidth = 0.8;
      c.strokeStyle = '#1a1a1a';
      c.stroke();
      // stinger and head
      c.beginPath();
      c.moveTo(-7, -1); c.lineTo(-10, 0); c.lineTo(-7, 1);
      c.fill();
      c.beginPath();
      c.arc(7, 0, 2.6, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }
});
