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
    playerColor: '#0f8',
    canvas: false
  },
  init: function(div, canvas, ctx, frequencyBinCount) {

    // based on https://github.com/stuartmemo/wavy-jones

    var WIDTH = this.width;
    var HEIGHT = this.height;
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

    div.appendChild(paper);

    var noDataPoints = 5;
    var oscHeight = HEIGHT/2;
    var OFFSET = WIDTH / frequencyBinCount;
    var graphDebut = 'M0, ' + oscHeight;
    var i, step, graphStr, point;

    return {
      // return the render function called in an requestAnimationFrame loop
      render: function(frequencyData, timeDomainData) {
        step = 0;
        graphStr = graphDebut;

        for (i = 0; i < frequencyBinCount; i++) {
          if (i % noDataPoints == 0) {
            point = HEIGHT - ((frequencyData[i] / 128) * (oscHeight));
            graphStr += 'L' + step + ', ' + point;
          }
          step += OFFSET;
        }

        oscLine.setAttribute("d", graphStr);
      }
    }
  }
});
