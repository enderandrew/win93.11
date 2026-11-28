/*///////////////////////////////////////////////////////////////////////////

@title   : IMage
@author  : ziad87
@website : ziad87.net
@comment : Ahahaha AHAHAHA SMH !!!

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    playerColor: '#ab1597',
    canvas: true,
        stats: true,
    fps: 60
  },
  init: function(div, canvas, ctx, frequencyBinCount) {

    // v3: the picture is the song's cover art, a URL you set, or a banana.
    // (v2 used '/wooz.png' and an image on Discord; neither is around any more.)
    var DEFAULT_IMAGE = 'visual/assets/IMage/banana.svg';
    var saved = null;
    try { saved = localStorage.getItem('bampImage'); } catch (e) {}
    var cover = $player.infos.cover;
    var hasCover = cover && cover != 'blank.png';

    var im = document.createElement('img');
    im.src = saved || (hasCover ? cover : DEFAULT_IMAGE);
    im.id = 'cimg';
    im.onerror = function() { if (im.src.indexOf(DEFAULT_IMAGE) < 0) im.src = DEFAULT_IMAGE; };

    var div2 = document.createElement('div');
    div2.id = 'cntral';

    div2.appendChild(im);
    div.appendChild(div2);

    var kick = $player.createKick();
    var isKick = false;

    var WIDTH = this.width;
    var HEIGHT = this.height;

    var SPACER_WIDTH = 7;
    var BAR_WIDTH = SPACER_WIDTH;
    var NUMBARS = Math.ceil((WIDTH + SPACER_WIDTH) / SPACER_WIDTH);
    var OFFSET = frequencyBinCount / NUMBARS;
    var i, step, analData, magnitude;

    canvas.style.opacity = '0.45';

    var ui = document.createElement('div');
    ui.className = 'bamp-image-ui';

    var txta = document.createElement('input');
    txta.type = 'text';
    txta.placeholder = 'Image URL';
    txta.value = saved || '';
    ui.appendChild(txta);

    var btn = document.createElement('button');
    btn.innerText = 'SET IMAGE URL';

    var btn2 = document.createElement('button');
    btn2.innerText = 'USE COVER ART';

    function setImage(z) {
      if (z == '' || z == ' ') z = null;
      im.src = z || (hasCover ? cover : DEFAULT_IMAGE);
      txta.value = z || '';
      try {
        if (z) localStorage.setItem('bampImage', z);
        else localStorage.removeItem('bampImage');
      } catch (e) {}
    }

    btn.onclick = function() { setImage(txta.value.trim()); };
    txta.onkeydown = function(e) { if (e.key == 'Enter') setImage(txta.value.trim()); };
    btn2.onclick = function() { setImage(null); };

    ui.appendChild(btn);
    if (hasCover) ui.appendChild(btn2);
    div.insertBefore(ui, canvas);

    function color(){
      var letters = '0123456789ABCDEF';
      var color = '#';
      for (var i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
      }
      return color;
    }
    function changeHue(rgb, degree) {
        var hsl = rgbToHSL(rgb);
        hsl.h += degree;
        if (hsl.h > 360) {
            hsl.h -= 360;
        }
        else if (hsl.h < 0) {
            hsl.h += 360;
        }
        return hslToRGB(hsl);
    }

    // exepcts a string and returns an object
    function rgbToHSL(rgb) {

        rgb = rgb.replace(/^\s*#|\s*$/g, '');

        if(rgb.length == 3){
            rgb = rgb.replace(/(.)/g, '$1$1');
        }

        var r = parseInt(rgb.substr(0, 2), 16) / 255,
            g = parseInt(rgb.substr(2, 2), 16) / 255,
            b = parseInt(rgb.substr(4, 2), 16) / 255,
            cMax = Math.max(r, g, b),
            cMin = Math.min(r, g, b),
            delta = cMax - cMin,
            l = (cMax + cMin) / 2,
            h = 0,
            s = 0;

        if (delta == 0) {
            h = 0;
        }
        else if (cMax == r) {
            h = 60 * (((g - b) / delta) % 6);
        }
        else if (cMax == g) {
            h = 60 * (((b - r) / delta) + 2);
        }
        else {
            h = 60 * (((r - g) / delta) + 4);
        }

        if (delta == 0) {
            s = 0;
        }
        else {
            s = (delta/(1-Math.abs(2*l - 1)))
        }

        return {
            h: h,
            s: s,
            l: l
        }
    }

    function hslToRGB(hsl) {
        var h = hsl.h,
            s = hsl.s,
            l = hsl.l,
            c = (1 - Math.abs(2*l - 1)) * s,
            x = c * ( 1 - Math.abs((h / 60 ) % 2 - 1 )),
            m = l - c/ 2,
            r, g, b;

        if (h < 60) {
            r = c;
            g = x;
            b = 0;
        }
        else if (h < 120) {
            r = x;
            g = c;
            b = 0;
        }
        else if (h < 180) {
            r = 0;
            g = c;
            b = x;
        }
        else if (h < 240) {
            r = 0;
            g = x;
            b = c;
        }
        else if (h < 300) {
            r = x;
            g = 0;
            b = c;
        }
        else {
            r = c;
            g = 0;
            b = x;
        }

        r = normalize_rgb_value(r, m);
        g = normalize_rgb_value(g, m);
        b = normalize_rgb_value(b, m);

        return rgbToHex(r,g,b);
    }

    function normalize_rgb_value(color, m) {
        color = Math.floor((color + m) * 255);
        if (color < 0) {
            color = 0;
        }
        return color;
    }

    function rgbToHex(r, g, b) {
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    var oldCol = $player.color;
    var amt = 0;
    //var cdg = 0;
    //var wasKick = false;
    return {
      // return the render function called in an requestAnimationFrame loop
      render: function(frequencyData, timeDomainData) {
        amt++
        isKick = kick.update(frequencyData);

        var mg = kick.current;
        /*if (isKick){
          if (Math.random()>0.5){
            cdg+=Math.floor(Math.random()*3);
          }else{
            cdg-=Math.floor(Math.random()*3);
          }
        }*/
        /*if (isKick!==wasKick){
          if (isKick){
            canvas.style.opacity = '0.55';
          }else{
            canvas.style.opacity = '0.45';
          }
          wasKick = isKick;
        }*/
        im.style.transform = `scale(${isKick?(mg/76):(mg/100)})`
        //im.style.filter = `hue-rotate(${isKick?0:mg}deg)`

        step = 0;
        ctx.clearRect(0, 0, WIDTH, HEIGHT);
        ctx.fillStyle = changeHue(oldCol, 1);
        if(amt%10==0){
          amt=0;
          changeBampColor(ctx.fillStyle, true)
        }
        oldCol = ctx.fillStyle;
        for (i = 0; i < NUMBARS; ++i) {
          ctx.fillStyle = changeHue(ctx.fillStyle, -1); //'#0f8';
          step += OFFSET;
          magnitude = Math.floor(frequencyData[Math.floor(step)] * HEIGHT / 255);
          ctx.fillRect(i * SPACER_WIDTH, HEIGHT, BAR_WIDTH, -magnitude);
        }
      }
    }
  }
});
