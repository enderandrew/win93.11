/*/////////////////////////////////////////////////////////////////////////////

@title   : Demoscene Fire
@author  : Windows 93 v3
@desc    : The classic fire effect, fed from the bottom by the spectrum: the
           bass end burns on the left, the treble on the right.

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#ff7a00',
    pixelArt: true
  },
  init: function(div, canvas, ctx, frequencyBinCount) {
    var WIDTH = this.width;
    var HEIGHT = this.height;
    var SCALE = Math.max(2, Math.round(Math.max(WIDTH / 200, HEIGHT / 130)));
    var W = Math.ceil(WIDTH / SCALE);
    var H = Math.ceil(HEIGHT / SCALE) + 2;

    var fire = new Uint8Array(W * H);
    var small = document.createElement('canvas');
    small.width = W;
    small.height = H - 2;
    var sctx = small.getContext('2d');
    var img = sctx.createImageData(W, H - 2);
    var px = new Uint32Array(img.data.buffer);
    var kick = $player.createKick();

    // black, red, orange, yellow, white (ABGR for the Uint32 view)
    var palette = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var r = Math.min(255, i * 3);
      var g = Math.max(0, Math.min(255, (i - 85) * 3));
      var b = Math.max(0, Math.min(255, (i - 170) * 3));
      palette[i] = (255 << 24) | (b << 16) | (g << 8) | r;
    }

    ctx.imageSmoothingEnabled = false;

    return {
      render: function(frequencyData) {
        var isKick = kick.update(frequencyData);
        var x, y, v, bin;
        var usable = frequencyBinCount * 0.6;

        // feed the bottom two rows from the spectrum
        for (x = 0; x < W; x++) {
          bin = Math.floor(Math.pow(x / W, 1.6) * usable);
          v = frequencyData[bin] * (1.1 + x / W * 0.5);
          v = v * (0.7 + Math.random() * 0.5) + (isKick ? 60 : 0);
          v = Math.min(255, v);
          fire[(H - 1) * W + x] = v;
          fire[(H - 2) * W + x] = v;
        }

        // spread upwards and cool down
        for (y = 0; y < H - 2; y++) {
          var row = y * W, below = (y + 1) * W, below2 = (y + 2) * W;
          for (x = 0; x < W; x++) {
            var l = x ? x - 1 : x, r2 = x < W - 1 ? x + 1 : x;
            v = (fire[below + l] + fire[below + x] + fire[below + r2] + fire[below2 + x]) * 0.2475;
            v -= 0.6;
            fire[row + x] = v > 0 ? v : 0;
          }
        }

        for (i = 0; i < W * (H - 2); i++) px[i] = palette[fire[i]];
        sctx.putImageData(img, 0, 0);
        ctx.drawImage(small, 0, 0, W * SCALE, (H - 2) * SCALE);
      }
    };
  }
});
