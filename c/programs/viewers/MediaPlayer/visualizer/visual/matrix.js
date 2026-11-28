/*/////////////////////////////////////////////////////////////////////////////

@title   : Digital Rain
@author  : Windows 93 v3
@desc    : Falling glyphs; each column falls as fast as its part of the
           spectrum is loud. There is no spoon. There is a dolphin.

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#20ff40'
  },
  init: function(div, canvas, ctx, frequencyBinCount) {
    var WIDTH = this.width;
    var HEIGHT = this.height;
    var FONT = Math.max(10, Math.round(Math.min(WIDTH, HEIGHT) / 26));
    var COLS = Math.ceil(WIDTH / FONT);
    var GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789934293WINDOWS:.=*+-<>¦|';
    var drops = [];
    for (var i = 0; i < COLS; i++) drops.push(Math.random() * -HEIGHT / FONT);
    var kick = $player.createKick();
    var usable = frequencyBinCount * 0.7;
    var hidden = 'TRUST ME IM A DOLPHIN ';

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.textBaseline = 'top';

    return {
      render: function(frequencyData) {
        var isKick = kick.update(frequencyData);
        ctx.fillStyle = isKick ? 'rgba(0, 20, 0, 0.18)' : 'rgba(0, 0, 0, 0.1)';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.font = FONT + 'px "MS Gothic", "Courier New", monospace';

        var color = $player.color;
        for (var c = 0; c < COLS; c++) {
          var bin = Math.floor(Math.pow((c % COLS) / COLS, 1.5) * usable);
          var level = frequencyData[bin] / 255;
          drops[c] += 0.15 + level * 0.9;
          var y = Math.floor(drops[c]);
          if (y < 0) continue;
          var ch = Math.random() < 0.002
            ? hidden[(c + y) % hidden.length]
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          // a white leading glyph, then the color takes over
          ctx.fillStyle = color;
          ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], c * FONT, (y - 1) * FONT);
          ctx.fillStyle = level > 0.6 ? '#fff' : '#cfffcf';
          ctx.fillText(ch, c * FONT, y * FONT);
          if (y * FONT > HEIGHT && Math.random() > 0.96 - level * 0.05) drops[c] = Math.random() * -8;
        }
      }
    };
  }
});
