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
    playerColor: '#5555FF',
    stats: true,
    adaptSize: false, // if canvas has a fixed width or height
    fps: 25,
    assets: [
      'visual/libs/textmode/font.png',
      'visual/libs/textmode/textmode.js'
    ]
  },
  init: function(div, canvas, ctx, frequencyBinCount) {

    // Initialise the textmode library
    var screenManager = new TextModeScreen({
      nbCols: 55,
      nbRows: 25,
      charsWidth: 16,
      charsHeight: 24,
      canvas: canvas,
      sourceFont: this.assets[0]
    });

    var OFFSET = frequencyBinCount / (screenManager.nbCols + 1);
    var i, step, magnitude;

    var kick = $player.createKick();
    var isKick = false;
    var title = this.title;
    var lastColor = 0;
    return {
      // return the render function called in an requestAnimationFrame loop
      render: function(frequencyData, timeDomainData) {



        isKick = kick.update(frequencyData);

        // Fill the screen with random characters and colours
        for (i = 0; i < screenManager.nbCols * screenManager.nbRows; i++) {
          screenManager.charBuffer[i] = isKick ? kick.current : 0; //Math.random() * 255;
          screenManager.colourBuffer[i] = isKick ? kick.current : 0x9a; // Math.random() * 255; //0x9a; //Math.random() * 255;
          //console.log(screenManager.colourBuffer[i])
          //console.log(isKick?kick.current:false)
          /*var c = isKick ? kick.current : 0x9a;
          if (lastColor!=c){
            lastColor = c;
            changeBampColor(screenManager.colourTable[c>>4])
            //changeBampColor()
          }*/
        }

        step = 0;
        for (var j = 0; j < screenManager.nbCols; j++) {
          step += OFFSET;
          var freq = frequencyData[Math.floor(step)];
          magnitude = Math.floor(freq * screenManager.nbRows / 255);
          screenManager.processBox(j, screenManager.nbRows - magnitude, 1, magnitude, function(charId, colourId) { return [freq, freq]; });
        };

        // Shadow an area of the screen, draw an outlined box and write some text in it
        if (title.length>(screenManager.nbCols-4)) title = title.substring(0, screenManager.nbCols-7) + '...';
        var len = title.length + 2;
        screenManager.processBox(2, 2, len, 3, function(charId, colourId) { return [charId, colourId & 0x77]; });
        screenManager.printBox(1, 1, len, 3, 0xf0);
        screenManager.print(2, 2, title, 0xf0);

        // Render the textmode screen to our canvas
        screenManager.presentToScreen();
      }
    }
  }
});
