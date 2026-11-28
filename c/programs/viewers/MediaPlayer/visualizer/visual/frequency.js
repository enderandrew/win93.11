/*///////////////////////////////////////////////////////////////////////////

@title   : DerpVizu
@author  : John Doe
@website : www.exemple.com
@comment : Just an exemple keeping most infos about demos/visualizations
inside the js file... Change it as you like, bisous ♥

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#c3ff00'
  },
  init: function(div, canvas, ctx, frequencyBinCount) {

    var WIDTH = this.width;
    var HEIGHT = this.height;

    var SPACER_WIDTH = 2;
    var BAR_WIDTH = 1;
    var NUMBARS = Math.ceil((WIDTH + SPACER_WIDTH) / SPACER_WIDTH);
    var OFFSET = frequencyBinCount / NUMBARS;
    var i, step, analData, magnitude;

    return {
      // return the render function called in an requestAnimationFrame loop
      render: function(frequencyData, timeDomainData) {
        step = 0;
        ctx.clearRect(0, 0, WIDTH, HEIGHT);
        ctx.fillStyle = $player.color; //'#0f8';
        for (i = 0; i < NUMBARS; ++i) {
          step += OFFSET;
          magnitude = Math.floor(frequencyData[Math.floor(step)] * HEIGHT / 255);
          ctx.fillRect(i * SPACER_WIDTH, HEIGHT, BAR_WIDTH, -magnitude);
        }
      }
    }
  }
});
