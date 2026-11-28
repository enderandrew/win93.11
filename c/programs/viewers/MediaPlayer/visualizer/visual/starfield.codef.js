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
    //canvas: false,
    assets: [
      //'visual/libs/codef/codef_core.js'
      'visual/libs/codef/codef_starfield.js'
    ]
  },
  init: function() {

    var WIDTH = this.width;
    var HEIGHT = this.height;
    var ctx = this.ctx;

    ctx.fillStyle = '#000';

    //var mycanvas = new canvas(640,480,"divDemo");
    var mystarfield = new starfield3D({canvas: this.canvas, contex: this.ctx}, 500, 5, WIDTH, HEIGHT, WIDTH/2, HEIGHT/2,'#FFFFFF', 100,0,0);

    var kick = $player.createKick();
    var isKick = false;

    return {
      // return the render function called in an requestAnimationFrame loop
      render: function(frequencyData, timeDomainData) {
        //mycanvas.fill('#000000');
        isKick = kick.update(frequencyData);
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        mystarfield.star_speed = isKick ? 10 : 7;
        mystarfield.star_ratio = kick.current / 1.5;
        mystarfield.draw();
      }
    }

  }
});
