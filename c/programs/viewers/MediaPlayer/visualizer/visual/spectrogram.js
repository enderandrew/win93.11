/*///////////////////////////////////////////////////////////////////////////

@title   : Spectrogram
@author  : @josdirksen
@website : http://www.smartjava.org/examples/webaudio/example4.html

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
  	fileType: '*',
    playerColor: '#ed0043',
    pixelArt: false,
    stats: true,
    assets: ['visual/libs/chroma.min.js']
  },
  init: function(div, canvas, ctx) {

  	var WIDTH = this.width;
  	var HEIGHT = this.height;

  	// create a temp canvas we use for copying
  	var tempCanvas = document.createElement("canvas"),
  	    tempCtx = tempCanvas.getContext("2d");

  	tempCanvas.width = WIDTH;
  	tempCanvas.height = HEIGHT;

  	// used for color distribution
    var scale = new chroma.scale(['#000000', '#00002E', '#960025', '#c3ff00', '#ffffff'], [0, .25, .6, .9, 1]);

    // in case of a spectrogramm we want more than a 512 fftSize
    // so we create an anaylyser automaticaly connected to the audio context
    var analyser = $player.createAnalyser({fftSize: 2048, maxDecibels:-30, minDecibels:-100});
    var pixel = 2;
    var frequencyData;

    return {
      // return a destroy function when changing song or visual presets
      destroy: function() {
        analyser.disconnect();
      },
      // return the render function called in an requestAnimationFrame loop
      render: function() {

        frequencyData = analyser.frequency();

        tempCtx.drawImage(canvas, 0, 0, WIDTH, HEIGHT);

        // iterate over the elements from the array
        for (var i = 0, l = frequencyData.length; i < l; i++) {
          // draw each pixel with the specific color
          ctx.fillStyle = scale(frequencyData[i] / 255);
          // draw the line at the right side of the canvas
          ctx.fillRect(WIDTH - pixel, HEIGHT - i, pixel, 1);
        }

        // set translate on the canvas
        ctx.translate(-pixel, 0);
        // draw the copied image
        ctx.drawImage(tempCanvas, 0, 0, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);

        // reset the transformation matrix
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    }
  }
});
