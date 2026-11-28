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
    fps: 30,
    canvas: false
  },
  init: function(div, canvas, ctx, frequencyBinCount) {

    // based on https://github.com/stuartmemo/wavy-jones

    // container div and canvas style and class attribute are reset each
    // time a visualization is loaded, so you can change them as you will
    div.setAttribute('style','background: #111; display:flex');

    var WIDTH = 404; //this.width;
    var HEIGHT = 200; //this.height;
    var LINECOLOR = $player.color;//'#0f8';
    var LINETHICKNESS = 2;

    var svgNamespace = "http://www.w3.org/2000/svg";
    var paper = document.createElementNS(svgNamespace, "svg");
    paper.setAttribute('width', WIDTH);
    paper.setAttribute('height', HEIGHT);
    paper.setAttributeNS("http://www.w3.org/2000/xmlns/", "xmlns:xlink", "http://www.w3.org/1999/xlink");

    var oscLine = document.createElementNS(svgNamespace, "path");
    oscLine.setAttribute("stroke", LINECOLOR);
    oscLine.setAttribute("stroke-width", LINETHICKNESS);
    oscLine.setAttribute("fill","none");
    paper.appendChild(oscLine);

    var container = document.createElement('div');
    container.setAttribute('style',
        'background: #000;'
      + 'position: relative;'
      + 'overflow: hidden;'
      + 'width: 400px;'
      + 'height: 400px;'
      + 'margin: auto;'
      + 'border-radius: 400px'
    );
    paper.setAttribute('style',
        'position: absolute;'
      + 'top: 100px;'
      + 'left: -2px;'
    );
    container.appendChild(paper);
    div.appendChild(container);

    var noDataPoints = 10;
    var oscHeight = HEIGHT/2;
    var OFFSET = WIDTH / frequencyBinCount;
    var graphDebut = 'M0, ' + oscHeight;
    var i, step, graphStr, point;

    // return the render function called in an requestAnimationFrame loop
    return {
      render: function(frequencyData, timeDomainData) {
        step = 0;
        graphStr = graphDebut;

        for (i = 0; i < timeDomainData.length; i++) {
          if (i % noDataPoints) {
            point = (timeDomainData[i] / 128) * (oscHeight);
            graphStr += 'L' + step + ', ' + point;
          }
          step += OFFSET;
        }

        oscLine.setAttribute("d", graphStr);
      }
    }
  }
});
