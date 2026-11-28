/*/////////////////////////////////////////////////////////////////////////////

@title   : MilkDrip 0.93
@author  : Windows 93 v3
@desc    : A feedback-loop visualizer in the style of the famous one: each
           frame is the last one zoomed, turned and faded, with the waveform
           drawn on top as a ring. Kicks flip the spin.

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#00e5ff'
  },
  init: function(div, canvas, ctx) {
    var WIDTH = this.width;
    var HEIGHT = this.height;
    var CX = WIDTH / 2, CY = HEIGHT / 2;
    var R = Math.min(WIDTH, HEIGHT) * 0.22;
    var kick = $player.createKick();

    var back = document.createElement('canvas');
    back.width = WIDTH;
    back.height = HEIGHT;
    var bctx = back.getContext('2d');

    var hue = Math.random() * 360;
    var spin = 0.012;
    var zoom = 1.035;
    var t = 0;

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    return {
      render: function(frequencyData, timeDomainData) {
        t++;
        var isKick = kick.update(frequencyData);
        if (isKick) {
          spin = -spin;
          hue = (hue + 40 + Math.random() * 60) % 360;
        }
        var bass = kick.current / 255;
        hue = (hue + 0.6) % 360;

        // copy the last frame, then draw it back zoomed and rotated
        bctx.globalCompositeOperation = 'copy';
        bctx.drawImage(canvas, 0, 0);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.save();
        ctx.globalAlpha = 0.94;
        ctx.translate(CX + Math.sin(t / 90) * 3, CY + Math.cos(t / 70) * 3);
        ctx.rotate(spin * (1 + bass));
        var z = zoom + bass * 0.04;
        ctx.scale(z, z);
        ctx.translate(-CX, -CY);
        ctx.drawImage(back, 0, 0);
        ctx.restore();

        // the waveform, wrapped around a circle
        var n = timeDomainData.length;
        var step = Math.max(1, Math.floor(n / 180));
        ctx.lineWidth = 2 + bass * 3;
        ctx.strokeStyle = 'hsl(' + hue + ', 100%, 60%)';
        ctx.beginPath();
        for (var i = 0, k = 0; i < n; i += step, k++) {
          var a = (i / n) * Math.PI * 2;
          var r = R * (0.75 + bass * 0.5) + (timeDomainData[i] - 128) / 128 * R * 0.7;
          var x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
          if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();

        // sparks on the beat
        if (isKick) {
          ctx.fillStyle = 'hsl(' + ((hue + 180) % 360) + ', 100%, 70%)';
          for (var s = 0; s < 24; s++) {
            var sa = Math.random() * Math.PI * 2, sr = R * (1 + Math.random());
            ctx.fillRect(CX + Math.cos(sa) * sr, CY + Math.sin(sa) * sr, 3, 3);
          }
        }
      }
    };
  }
});
