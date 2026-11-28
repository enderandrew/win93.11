/*/////////////////////////////////////////////////////////////////////////////

@title   : Oscilloscope 93
@author  : Windows 93 v3
@desc    : A green phosphor CRT scope with afterglow. The trace is triggered
           on a rising zero crossing so it stands still on steady notes.

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#33ff66'
  },
  init: function(div, canvas, ctx) {
    var WIDTH = this.width;
    var HEIGHT = this.height;
    var MID = HEIGHT / 2;
    var kick = $player.createKick();

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    function grid() {
      ctx.strokeStyle = 'rgba(40, 120, 60, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      var cols = 10, rows = 8, i;
      for (i = 1; i < cols; i++) {
        var x = Math.round(i * WIDTH / cols) + 0.5;
        ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT);
      }
      for (i = 1; i < rows; i++) {
        var y = Math.round(i * HEIGHT / rows) + 0.5;
        ctx.moveTo(0, y); ctx.lineTo(WIDTH, y);
      }
      ctx.stroke();
      // the little ticks on the centre lines
      ctx.fillStyle = 'rgba(60, 160, 80, 0.5)';
      for (i = 0; i < WIDTH; i += WIDTH / 50) ctx.fillRect(Math.round(i), MID - 2, 1, 5);
    }

    return {
      render: function(frequencyData, timeDomainData) {
        // afterglow: fade what was there instead of clearing it
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(0, 8, 2, 0.35)';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        grid();

        var isKick = kick.update(frequencyData);
        var n = timeDomainData.length;
        var span = Math.floor(n / 2);

        // trigger: first rising edge through the middle in the first half
        var start = 0;
        for (var i = 1; i < n - span; i++) {
          if (timeDomainData[i - 1] < 128 && timeDomainData[i] >= 128) { start = i; break; }
        }

        var color = $player.color;
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = isKick ? 18 : 8;
        ctx.lineWidth = isKick ? 3 : 2;
        ctx.beginPath();
        for (var j = 0; j < span; j++) {
          var x = j / (span - 1) * WIDTH;
          var y = MID + (timeDomainData[start + j] - 128) / 128 * MID * 0.9;
          if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = 'source-over';
      }
    };
  }
});
