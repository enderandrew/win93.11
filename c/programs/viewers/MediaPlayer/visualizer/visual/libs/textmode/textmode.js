/////////////////////////////////////////////////////////////////////////////
// http://www.evilpaul.org/wp/2013/01/30/textmode-in-your-browser-with-html-and-javascript/
// textmode.js by evilpaul
// tweaked by zombectro
/////////////////////////////////////////////////////////////////////////////

!function(global) { 'use strict';



  // Create a canvas for the text layer
  /////////////////////////////////////////////////////////////////////////////
  var textLayerCanvas = document.createElement('canvas');
  var textLayerCtx = textLayerCanvas.getContext("2d");
  textLayerCtx.webkitImageSmoothingEnabled =
  textLayerCtx.oImageSmoothingEnabled =
  textLayerCtx.mozImageSmoothingEnabled =
  textLayerCtx.imageSmoothingEnabled = false;

  // Initialise the textmode object
  /////////////////////////////////////////////////////////////////////////////
  function TextModeScreen(opt) {

    this.context2d = opt.ctx || opt.canvas.getContext("2d");

    // 16 value colour table
    this.colourTable = opt.colourTable || [
      '#000000', '#0000AA', '#00AA00', '#00AAAA',
      '#AA0000', '#AA00AA', '#AA5500', '#AAAAAA',
      '#555555', '#5555FF', '#55FF55', '#55FFFF',
      '#FF5555', '#FF55FF', '#FFFF55', '#FFFFFF'
    ];

    /*'╔', '═', '╗',
      '║', ' ', '║',
      '╚', '═', '╝'*/

    this.defaultBoxMap = opt.defaultBoxMap || [
      201, 205, 187,
      186, ' ', 186,
      200, 205, 188
    ]

    // Setup canvas size and buffers
    this.width = textLayerCanvas.width = opt.canvas.width = opt.nbCols * opt.charsWidth;
    this.height = textLayerCanvas.height = opt.canvas.height = opt.nbRows * opt.charsHeight;
    this.charsWidth = opt.charsWidth;
    this.charsHeight = opt.charsHeight;
    this.nbCols = opt.nbCols;
    this.nbRows = opt.nbRows;
    this.charBuffer = new Uint16Array(opt.nbCols * opt.nbRows);
    this.colourBuffer = new Uint8Array(opt.nbCols * opt.nbRows);

    this.ajustTop = opt.ajustTop || 0;
    this.ajustLeft = opt.ajustLeft || 0;
    // Create foreground font colours
    if (typeof opt.sourceFont == 'string') {
      // webfont
      this.colouredFonts = false;
      this.sourceFont = opt.sourceFont
      textLayerCtx.font = opt.sourceFont;
      //this.context2d.textAlign = 'start';
      //this.context2d.textBaseline = 'ideographic';
      //this.context2d.textBaseline = 'middle';
      this.presentToScreen = _fontToScreen;
      var scope = this;
      /*waitForWebfonts([opt.sourceFont], function() {
        //console.log('font loaded', opt.sourceFont);
        textLayerCtx.font = opt.sourceFont;
      });*/
    } else {
      // image font
      this.colouredFonts = new Array(16);
      for (var i = 0; i < 16; i++) {
        this.colouredFonts[i] = document.createElement('canvas');
        this.colouredFonts[i].width = opt.sourceFont.width;
        this.colouredFonts[i].height = opt.sourceFont.height;
        var bufferContext = this.colouredFonts[i].getContext('2d');
        bufferContext.fillStyle = this.colourTable[i];
        bufferContext.fillRect(0, 0, opt.sourceFont.width, opt.sourceFont.height);
        bufferContext.globalCompositeOperation = "destination-atop";
        bufferContext.drawImage(opt.sourceFont, 0, 0);
      }
      this.presentToScreen = _imageFontToScreen;
    }

  }


  // Render buffers to the HTML canvas
  /////////////////////////////////////////////////////////////////////////////

  function _fontToScreen() {
    var readPos = 0;
    var sy = 0;
    textLayerCtx.font = this.sourceFont;
    textLayerCtx.clearRect(0, 0, this.width, this.height);
    for (var y = 0; y < this.nbRows; y++) {
      var sx = 0;
      for (var x = 0; x < this.nbCols; x++) {
        var charId = this.charBuffer[readPos];
        var colourId = this.colourBuffer[readPos];
        readPos++;
        this.context2d.fillStyle = this.colourTable[colourId >> 4];
        this.context2d.fillRect(sx, sy, this.charsWidth, this.charsHeight);
        textLayerCtx.fillStyle = this.colourTable[colourId & 15];
        textLayerCtx.fillText(String.fromCharCode(charId), sx + this.ajustLeft, sy + this.charsHeight + this.ajustTop);
        sx += this.charsWidth;
      }
      sy += this.charsHeight;
    }
    this.context2d.drawImage(textLayerCanvas, 0, 0, this.width, this.height);
  }

  function _imageFontToScreen() {
    var readPos = 0;
    var sy = 0;
    for (var y = 0; y < this.nbRows; y++) {
      var sx = 0;
      for (var x = 0; x < this.nbCols; x++) {
        var charId = this.charBuffer[readPos];
        var colourId = this.colourBuffer[readPos];
        readPos++;
        var cx = (charId & 0x0f) * this.charsWidth;
        var cy = (charId >> 4) * this.charsHeight;
        this.context2d.fillStyle = this.colourTable[colourId >> 4];
        this.context2d.fillRect(sx, sy, this.charsWidth, this.charsHeight);
        this.context2d.drawImage(this.colouredFonts[colourId & 15], cx, cy, this.charsWidth, this.charsHeight, sx + this.ajustLeft, sy + this.ajustTop, this.charsWidth, this.charsHeight);
        sx += this.charsWidth;
      }
      sy += this.charsHeight;
    }
  }

  function _pad(n, width, z) {
    z = z || '0';
    n = n + '';
    return n.length >= width ? n : new Array(width - n.length + 1).join(z) + n;
  }
  function _pad(n, width, z) {
    z = z || '0';
    n = n + '';
    return n.length >= width ? n : new Array(width - n.length + 1).join(z) + n;
  }

  // Print a string
  /////////////////////////////////////////////////////////////////////////////
  TextModeScreen.prototype._print = function(x, y, text, colour, ignore) {
    if (y >= 0 && y < this.nbRows) {
      var writePos = x + y * this.nbCols;
      for (var i = 0; i < text.length; i++) {
        if (x + i >= 0 && x + i < this.nbCols) {
          if (text[i] !== ignore) {
            //console.log(text, text.charCodeAt(i));
            this.charBuffer[writePos] = text.charCodeAt(i);
            if (colour !== null) this.colourBuffer[writePos] = colour;
          }
        }
        writePos++;
      }
    }
  }
  TextModeScreen.prototype.print = function(x, y, text, colour, ignore) {
    var lines = text.split(/\n/);
    for (var i = 0, l = lines.length; i < l; i++) {
      this._print(x, y+i, lines[i], colour, ignore);
    }
  }


  // Print an outlined box
  /////////////////////////////////////////////////////////////////////////////
  function _getChar(ch) {
    return typeof ch == 'string' ? ch : String.fromCharCode(ch);
  }

  function _boxLine(innerWidth, ch) {
    var centerText = _getChar(ch);
    if (centerText.length == 1)
      return Array(innerWidth + 1).join(centerText);
    if (centerText.length >= innerWidth)
      return centerText = centerText.substring(0, innerWidth);
    if (centerText.length < innerWidth)
      return centerText = centerText + Array((innerWidth-centerText.length) + 1).join(' ');

    return '';
  }

  TextModeScreen.prototype.printBox = function(x, y, w, h, colour, boxMap) {
    var innerWidth = w - 2;
    var boxMap = boxMap || this.defaultBoxMap;
    this.print(x, y, _getChar(boxMap[0]) + Array(innerWidth + 1).join(_getChar(boxMap[1])) + _getChar(boxMap[2]), colour);
    for (var j = y + 1; j < y + h - 1; j++) {
      this.print(x, j, _getChar(boxMap[3]) + _boxLine(innerWidth, boxMap[4]) + _getChar(boxMap[5]), colour);
    }
    this.print(x, y + h - 1, _getChar(boxMap[6]) + Array(innerWidth + 1).join(_getChar(boxMap[7])) + _getChar(boxMap[8]), colour);
  }


  // Process a group of characters with a user defined function
  /////////////////////////////////////////////////////////////////////////////
  TextModeScreen.prototype.processBox = function(x, y, w, h, func) {
    for (var sy = y; sy < y + h; sy++) {
      if (sy >= 0 && sy <= this.nbRows) {
        var readWritePos = x + sy * this.nbCols;
        for (var sx = x; sx < x + w; sx++) {
          if (sx >= 0 && sx <= this.nbCols) {
            var charId = this.charBuffer[readWritePos];
            var colourId = this.colourBuffer[readWritePos];
            var results = func(charId, colourId);
            this.charBuffer[readWritePos] = results[0];
            this.colourBuffer[readWritePos] = results[1];
          }
          readWritePos++;
        }
      }
    }
  }

  // from ANIMAL ROMANTICS
  // http://goto80.com/chipflip/07/
  /////////////////////////////////////////////////////////////////////////////
  var darkenedColours = [0, 255, 0, 102, 0, 0, 0, 136, 34, 136, 34, 51, 68, 85, 102, 119];
  TextModeScreen.prototype.darkenColour = function(a) {
    return darkenedColours[(a & 240) >> 4] & 240 | darkenedColours[a & 15] & 15
  };

  global.TextModeScreen = TextModeScreen;

}(this);