/*/////////////////////////////////////////////////////////////////////////////

@title   : Plasma
@author  : Windows 93 v3
@desc    : Old-school sine plasma. The bass speeds it up, the mids stretch it
           and every kick shifts the palette.

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#ff40ff',
    pixelArt: true
  },
  init: function(div, canvas, ctx, frequencyBinCount) {
    var WIDTH = this.width;
    var HEIGHT = this.height;
    var SCALE = Math.max(2, Math.round(Math.max(WIDTH / 220, HEIGHT / 140)));
    var W = Math.ceil(WIDTH / SCALE);
    var H = Math.ceil(HEIGHT / SCALE);

    var small = document.createElement('canvas');
    small.width = W;
    small.height = H;
    var sctx = small.getContext('2d');
    var img = sctx.createImageData(W, H);
    var px = new Uint32Array(img.data.buffer);
    var kick = $player.createKick();

    var palette = new Uint32Array(256);
    var hueShift = 0;
    function makePalette() {
      for (var i = 0; i < 256; i++) {
        var a = i / 256 * Math.PI * 2;
        var r = 128 + 127 * Math.sin(a + hueShift);
        var g = 128 + 127 * Math.sin(a * 2 + hueShift + 2.1);
        var b = 128 + 127 * Math.sin(a + hueShift + 4.2);
        palette[i] = (255 << 24) | (b << 16) | (g << 8) | r;
      }
    }
    makePalette();

    var SIN = new Float32Array(1024);
    for (var i = 0; i < 1024; i++) SIN[i] = Math.sin(i / 1024 * Math.PI * 2);
    function s(v) { return SIN[((v * 162.97) | 0) & 1023]; } // 1024 / 2π

    var t = 0;
    var mids = 0;
    ctx.imageSmoothingEnabled = false;

    return {
      render: function(frequencyData) {
        var isKick = kick.update(frequencyData);
        var bass = kick.current / 255;
        var m = 0, n = 0;
        for (var k = Math.floor(frequencyBinCount * 0.05); k < frequencyBinCount * 0.3; k++) { m += frequencyData[k]; n++; }
        mids = mids * 0.9 + (m / n / 255) * 0.1;

        t += 0.02 + bass * 0.08;
        if (isKick) { hueShift += 0.6; makePalette(); }

        var zoom = 0.06 + mids * 0.12;
        var p = 0;
        for (var y = 0; y < H; y++) {
          var fy = y * zoom;
          for (var x = 0; x < W; x++) {
            var fx = x * zoom;
            var v = s(fx + t) + s(fy * 0.8 - t * 1.3) + s((fx + fy) * 0.6 + t * 0.7) +
              s(Math.sqrt((fx - 8) * (fx - 8) + (fy - 6) * (fy - 6)) - t * 2);
            px[p++] = palette[((v + 4) * 32) & 255];
          }
        }
        sctx.putImageData(img, 0, 0);
        ctx.drawImage(small, 0, 0, W * SCALE, H * SCALE);
      }
    };
  }
});
