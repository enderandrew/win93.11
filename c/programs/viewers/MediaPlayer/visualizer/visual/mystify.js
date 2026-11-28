/*/////////////////////////////////////////////////////////////////////////////

@title   : Mystify Your Speakers
@author  : Windows 93 v3
@desc    : The screensaver everyone left running, now moving to the music.
           Louder is faster; a kick picks new colors.

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#40a0ff'
  },
  init: function(div, canvas, ctx) {
    var WIDTH = this.width;
    var HEIGHT = this.height;
    var TRAIL = 7;
    var kick = $player.createKick();

    function randColor() {
      return 'hsl(' + Math.floor(Math.random() * 360) + ', 100%, 60%)';
    }

    function makeShape() {
      var pts = [];
      for (var i = 0; i < 4; i++) {
        pts.push({
          x: Math.random() * WIDTH,
          y: Math.random() * HEIGHT,
          dx: (Math.random() * 2 + 1) * (Math.random() < 0.5 ? -1 : 1),
          dy: (Math.random() * 2 + 1) * (Math.random() < 0.5 ? -1 : 1)
        });
      }
      return { pts: pts, history: [], color: randColor() };
    }
    var shapes = [makeShape(), makeShape()];

    return {
      render: function(frequencyData) {
        var isKick = kick.update(frequencyData);
        var loud = 0;
        for (var i = 0; i < 64; i++) loud += frequencyData[i];
        var speed = 0.4 + (loud / 64 / 255) * 3.2;

        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.lineWidth = 1;

        shapes.forEach(function(shape) {
          if (isKick) shape.color = randColor();
          shape.pts.forEach(function(p) {
            p.x += p.dx * speed;
            p.y += p.dy * speed;
            if (p.x < 0) { p.x = 0; p.dx = Math.abs(p.dx); }
            if (p.x > WIDTH) { p.x = WIDTH; p.dx = -Math.abs(p.dx); }
            if (p.y < 0) { p.y = 0; p.dy = Math.abs(p.dy); }
            if (p.y > HEIGHT) { p.y = HEIGHT; p.dy = -Math.abs(p.dy); }
          });
          shape.history.unshift({ pts: shape.pts.map(function(p) { return [p.x, p.y]; }), color: shape.color });
          if (shape.history.length > TRAIL * 3) shape.history.length = TRAIL * 3;

          // every third frame of history, so the copies spread out like the real one
          for (var h = shape.history.length - 1; h >= 0; h -= 3) {
            var frame = shape.history[h];
            ctx.globalAlpha = 1 - h / (TRAIL * 3);
            ctx.strokeStyle = frame.color;
            ctx.beginPath();
            ctx.moveTo(frame.pts[0][0], frame.pts[0][1]);
            for (var k = 1; k < 4; k++) ctx.lineTo(frame.pts[k][0], frame.pts[k][1]);
            ctx.closePath();
            ctx.stroke();
          }
        });
        ctx.globalAlpha = 1;
      }
    };
  }
});
