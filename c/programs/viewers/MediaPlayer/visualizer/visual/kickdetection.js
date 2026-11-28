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
    stats: true,
    playerColor: '#f0f'
  },
  init: function(div, canvas, ctx, frequencyBinCount) {

    var WIDTH = this.width;
    var HEIGHT = this.height;

    var SPACER_WIDTH = 2;
    var BAR_WIDTH = 1;
    var NUMBARS = Math.ceil((WIDTH + SPACER_WIDTH) / SPACER_WIDTH);
    var OFFSET = frequencyBinCount / NUMBARS;
    var i, step, analData, magnitude;

    var kick = $player.createKick();
    var isKick = false;

    return {
      // return the render function called in an requestAnimationFrame loop
      render: function(frequencyData, timeDomainData) {
        isKick = kick.update(frequencyData);
        step = 0;
        // background
        ctx.fillStyle = isKick ? '#444' : '#000';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        // frequency bars
        ctx.fillStyle = '#111';
        for (i = 0; i < NUMBARS; ++i) {
          step += OFFSET;
          magnitude = frequencyData[Math.floor(step)] * HEIGHT / 255;
          ctx.fillRect(i * SPACER_WIDTH, HEIGHT, BAR_WIDTH, -magnitude);
        }
        // current kick frequency
        ctx.fillStyle = '#c3ff00';
        ctx.fillRect(0, HEIGHT - (kick.current * HEIGHT / 255), WIDTH, 1);
        // current max frequency
        ctx.fillStyle = '#f0f';
        ctx.fillRect(0, HEIGHT - (kick.max * HEIGHT / 255), WIDTH, 1);
        // current min frequency
        ctx.fillStyle = '#0ff';
        ctx.fillRect(0, HEIGHT - (kick.min * HEIGHT / 255), WIDTH, 1);
        // current average frequency
        ctx.fillStyle = '#666';
        ctx.fillRect(0, HEIGHT - (kick.average * HEIGHT / 255), WIDTH, 1);
        // if current kick frequency is above average, that's probably a drum kick ;)
      }
    }
  }
});
