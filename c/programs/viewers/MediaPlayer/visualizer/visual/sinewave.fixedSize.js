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
    playerColor: '#0ff',
    adaptSize: false // if canvas has a fixed width or height
  },
  init: function(div, canvas, ctx, frequencyBinCount) {

    // container div and canvas style and class attribute are reset each
    // time a visualization is loaded, so you can change them as you will
    div.setAttribute('style','background: #111;');
    canvas.setAttribute('style', 'background: #000; border-radius: 400px');

    var WIDTH = canvas.width = 400;
    var HEIGHT = canvas.height = 400;
    canvas.style.width = '400px';
    canvas.style.height = '400px';

    var SPACER_WIDTH = 1;
    var BAR_WIDTH = 1;
    var NUMBARS = Math.round((WIDTH + SPACER_WIDTH) / SPACER_WIDTH);
    var OFFSET = frequencyBinCount / NUMBARS;
    var i, step, magnitude;

    return {
      // return the render function called in an requestAnimationFrame loop
      render: function(frequencyData, timeDomainData) {
        step = 0;
        ctx.clearRect(0, 0, WIDTH, HEIGHT);
        ctx.fillStyle = $player.color; //'#0ff';
        for (i = 0; i < NUMBARS; ++i) {
          step += OFFSET;
          magnitude = Math.floor(timeDomainData[Math.floor(step)] * HEIGHT / 255);
          ctx.fillRect(i * SPACER_WIDTH, (-magnitude) + 400, BAR_WIDTH, 2);
        }
      }
    }
  }
});
