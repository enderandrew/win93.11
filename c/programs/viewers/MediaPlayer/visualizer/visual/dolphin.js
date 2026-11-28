/*/////////////////////////////////////////////////////////////////////////////

@title   : Dolphin Dance
@author  : Windows 93 v3
@desc    : A dolphin jumps out of a sunset sea on every kick. The waves
           follow the bass; the sun pulses with the mids. Trust it.

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#ff71ce'
  },
  init: function(div, canvas, ctx, frequencyBinCount) {
    var WIDTH = this.width;
    var HEIGHT = this.height;
    var SEA = HEIGHT * 0.66;
    var kick = $player.createKick();
    var t = 0;

    var sky = ctx.createLinearGradient(0, 0, 0, SEA);
    sky.addColorStop(0, '#1a0033');
    sky.addColorStop(0.6, '#8a1f7a');
    sky.addColorStop(1, '#ff8a3d');
    var sea = ctx.createLinearGradient(0, SEA, 0, HEIGHT);
    sea.addColorStop(0, '#2a0a5e');
    sea.addColorStop(1, '#05011a');

    var stars = [];
    for (var i = 0; i < 60; i++) stars.push([Math.random() * WIDTH, Math.random() * SEA * 0.7, Math.random()]);

    // jumping dolphins: x, launch time, height, direction
    var jumps = [];
    var splashes = [];
    var size = Math.max(16, Math.min(WIDTH, HEIGHT) * 0.09);

    function drawDolphin(x, y, angle, dir) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir * size / 40, size / 40);
      ctx.rotate(angle * dir);
      ctx.fillStyle = '#7fd4ff';
      ctx.strokeStyle = '#0b3a5c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      // body, snout to tail
      ctx.moveTo(42, 2);
      ctx.quadraticCurveTo(36, -2, 26, -6);
      ctx.quadraticCurveTo(0, -16, -28, -4);
      ctx.lineTo(-40, -14);
      ctx.quadraticCurveTo(-38, -2, -44, 8);
      ctx.lineTo(-30, 3);
      ctx.quadraticCurveTo(0, 14, 26, 6);
      ctx.quadraticCurveTo(36, 6, 42, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // dorsal fin
      ctx.beginPath();
      ctx.moveTo(4, -12);
      ctx.quadraticCurveTo(-2, -26, -10, -28);
      ctx.quadraticCurveTo(-8, -18, -10, -11);
      ctx.fill();
      ctx.stroke();
      // flipper
      ctx.beginPath();
      ctx.moveTo(10, 6);
      ctx.quadraticCurveTo(4, 16, -4, 18);
      ctx.quadraticCurveTo(0, 10, 0, 8);
      ctx.fill();
      ctx.stroke();
      // belly + eye
      ctx.fillStyle = '#e8f8ff';
      ctx.beginPath();
      ctx.moveTo(30, 5);
      ctx.quadraticCurveTo(4, 12, -20, 5);
      ctx.quadraticCurveTo(4, 6, 30, 3);
      ctx.fill();
      ctx.fillStyle = '#0b3a5c';
      ctx.beginPath();
      ctx.arc(26, -3, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function waveY(x, amp) {
      return SEA + Math.sin(x / 40 + t * 0.06) * amp + Math.sin(x / 17 - t * 0.09) * amp * 0.4;
    }

    return {
      render: function(frequencyData) {
        t++;
        var isKick = kick.update(frequencyData);
        var bass = kick.current / 255;
        var mids = 0;
        for (var k = 20; k < 80; k++) mids += frequencyData[k] || 0;
        mids = mids / 60 / 255;

        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, WIDTH, SEA);

        stars.forEach(function(s) {
          ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.7 * Math.abs(Math.sin(t / 40 + s[2] * 9))) + ')';
          ctx.fillRect(s[0], s[1], 1.5, 1.5);
        });

        // the sun, striped like it's 1986
        var sunR = Math.min(WIDTH, HEIGHT) * (0.16 + mids * 0.08);
        var sunG = ctx.createLinearGradient(0, SEA - sunR, 0, SEA);
        sunG.addColorStop(0, '#fff36b');
        sunG.addColorStop(1, '#ff3d7f');
        ctx.fillStyle = sunG;
        ctx.beginPath();
        ctx.arc(WIDTH / 2, SEA, sunR, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#8a1f7a';
        for (var b = 0; b < 5; b++) {
          var by = SEA - sunR * (0.1 + b * 0.16);
          ctx.fillRect(WIDTH / 2 - sunR, by, sunR * 2, 1 + b * 0.8);
        }

        if (isKick && jumps.length < 3) {
          var dir = Math.random() < 0.5 ? 1 : -1;
          jumps.push({ x: WIDTH * (0.2 + Math.random() * 0.6), t: 0, h: SEA * (0.35 + bass * 0.45), dir: dir, span: WIDTH * 0.25 });
        }

        // the sea
        var amp = 3 + bass * HEIGHT * 0.05;
        ctx.fillStyle = sea;
        ctx.beginPath();
        ctx.moveTo(0, HEIGHT);
        for (var x = 0; x <= WIDTH; x += 6) ctx.lineTo(x, waveY(x, amp));
        ctx.lineTo(WIDTH, HEIGHT);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = $player.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (x = 0; x <= WIDTH; x += 6) ctx.lineTo(x, waveY(x, amp));
        ctx.stroke();

        // sun reflection
        ctx.fillStyle = 'rgba(255, 140, 120, 0.35)';
        for (var r = 0; r < 6; r++) {
          var ry = SEA + 8 + r * (HEIGHT - SEA) / 7;
          var rw = sunR * (1 - r / 7) * (0.8 + Math.sin(t / 10 + r) * 0.2);
          ctx.fillRect(WIDTH / 2 - rw, ry, rw * 2, 2);
        }

        // dolphins
        var DUR = 70;
        jumps = jumps.filter(function(j) {
          j.t++;
          var p = j.t / DUR;
          if (p > 1) {
            splashes.push({ x: j.x + j.dir * j.span / 2, t: 0 });
            return false;
          }
          var x = j.x + j.dir * (p - 0.5) * j.span;
          var y = SEA + 10 - Math.sin(p * Math.PI) * j.h;
          var angle = -Math.cos(p * Math.PI) * 0.9;
          if (j.t === 1) splashes.push({ x: x, t: 0 });
          drawDolphin(x, y, angle, j.dir);
          return true;
        });

        // splashes
        ctx.fillStyle = '#d8f4ff';
        splashes = splashes.filter(function(s) {
          s.t++;
          for (var d = 0; d < 8; d++) {
            var a = Math.PI + (d / 7) * Math.PI;
            var dist = s.t * 1.6;
            ctx.fillRect(s.x + Math.cos(a) * dist, SEA + Math.sin(a) * dist + s.t * s.t * 0.05, 3, 3);
          }
          return s.t < 22;
        });
      }
    };
  }
});
