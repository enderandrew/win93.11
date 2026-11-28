/*/////////////////////////////////////////////////////////////////////////////

@title   : Classic Bars
@author  : Windows 93 v3
@desc    : The spectrum analyzer from every 1998 MP3 player: LED bars, a
           dotted background and peaks that hang in the air before falling.

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#00e000',
    pixelArt: true
  },
  init: function(div, canvas, ctx, frequencyBinCount) {
    var WIDTH = this.width;
    var HEIGHT = this.height;
    var BARS = Math.max(10, Math.min(48, Math.floor(WIDTH / 14)));
    var GAP = 2;
    var BAR_W = Math.max(2, Math.floor((WIDTH - GAP) / BARS) - GAP);
    var LEFT = Math.floor((WIDTH - BARS * (BAR_W + GAP) + GAP) / 2);
    var TOP = 6;
    var FLOOR = HEIGHT - 6;
    var RANGE = FLOOR - TOP;

    // logarithmic bands, like the ear hears (and like the classics drew them)
    var lo = [], hi = [];
    var minBin = 1, maxBin = Math.floor(frequencyBinCount * 0.75);
    for (var b = 0; b < BARS; b++) {
      lo[b] = Math.floor(minBin * Math.pow(maxBin / minBin, b / BARS));
      hi[b] = Math.max(lo[b] + 1, Math.floor(minBin * Math.pow(maxBin / minBin, (b + 1) / BARS)));
    }

    var levels = new Float32Array(BARS);
    var peaks = new Float32Array(BARS);
    var hold = new Uint8Array(BARS);
    var fall = new Float32Array(BARS);

    // red at the top, yellow in the middle, green at the bottom
    var grad = ctx.createLinearGradient(0, TOP, 0, FLOOR);
    grad.addColorStop(0, '#ff2020');
    grad.addColorStop(0.3, '#ffd000');
    grad.addColorStop(0.55, '#a0ff00');
    grad.addColorStop(1, '#00a000');

    // the dotted background, drawn once
    var bg = document.createElement('canvas');
    bg.width = WIDTH;
    bg.height = HEIGHT;
    var bgc = bg.getContext('2d');
    bgc.fillStyle = '#000';
    bgc.fillRect(0, 0, WIDTH, HEIGHT);
    bgc.fillStyle = '#1a2a1a';
    for (var y = TOP; y < FLOOR; y += 3) {
      for (var x = 0; x < WIDTH; x += 2) bgc.fillRect(x, y, 1, 1);
    }

    return {
      render: function(frequencyData) {
        ctx.drawImage(bg, 0, 0);
        ctx.fillStyle = grad;
        var b, i, sum, v, h, x;
        for (b = 0; b < BARS; b++) {
          sum = 0;
          for (i = lo[b]; i < hi[b]; i++) sum = Math.max(sum, frequencyData[i]);
          v = sum / 255;
          // a little lift for the treble, which is always quieter
          v = Math.min(1, v * (1 + b / BARS * 0.35));
          levels[b] = v > levels[b] ? v : levels[b] * 0.82 + v * 0.18;
          h = Math.round(levels[b] * RANGE);
          x = LEFT + b * (BAR_W + GAP);
          ctx.fillRect(x, FLOOR - h, BAR_W, h);

          if (h >= peaks[b]) {
            peaks[b] = h;
            hold[b] = 18;
            fall[b] = 0;
          } else if (hold[b] > 0) {
            hold[b]--;
          } else {
            fall[b] += 0.25;
            peaks[b] = Math.max(0, peaks[b] - fall[b]);
          }
        }

        // the LED stripes
        ctx.fillStyle = '#000';
        for (var y = FLOOR - 1; y > TOP; y -= 3) ctx.fillRect(0, y, WIDTH, 1);

        // peaks
        ctx.fillStyle = '#d0d0d0';
        for (b = 0; b < BARS; b++) {
          if (peaks[b] < 1) continue;
          ctx.fillRect(LEFT + b * (BAR_W + GAP), FLOOR - Math.round(peaks[b]) - 2, BAR_W, 2);
        }
      }
    };
  }
});
