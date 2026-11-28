/*///////////////////////////////////////////////////////////////////////////

@title   : JankenTest
@author  : Jankenpopp
@website : www.jankenpopp.com
@comment : ♥

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    pixelArt: false,
    canvas: false,
    playerColor: '#f0f',
    assets: ['visual/libs/3d/three.min.js']
  },
  init: function(div, canvas, ctx) {

    div.setAttribute('style',
      'background: linear-gradient(to bottom,  #0ff 0%, #f0f 100%);'
    );
    //div.className = 'ef_acid';

    var sceneW = this.width; //div.clientWidth;
    var sceneH = this.height; //div.clientHeight;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(75, sceneW / sceneH, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({
      antialias: false,
      logarithmicDepthBuffer: false,
      alpha: true
    });
    renderer.setSize(sceneW, sceneH);
    div.appendChild(renderer.domElement);

    var path = "visual/assets/JankenTest/skybox/";
    var format = '.jpg';
    var urls = [
      path + 'px' + format, path + 'nx' + format,
      path + 'py' + format, path + 'ny' + format,
      path + 'pz' + format, path + 'nz' + format
    ];

    var textureCube = THREE.ImageUtils.loadTextureCube( urls );
    var material = new THREE.MeshBasicMaterial( { color: 0xffffff, envMap: textureCube } );

    var cube = [];
    var geometry = new THREE.BoxGeometry(8, .1, .1);

    var NUMBARS = 40;
    var OFFSET = (this.frequencyBinCount - 1) / NUMBARS;
    var isFreq = true; // switch data from analyser.getByteFrequencyData() or analyser.getByteTimeDomainData()
    var step = 0;

    for (var i = NUMBARS - 1; i >= 0; i--) {
      cube[i] = new THREE.Mesh(geometry, material);
      cube[i].rotation.x = (i/40*360)*(Math.PI/180);
      cube[i].rotation.y = (i/40*360)*(Math.PI/180);
      cube[i].rotation.z = (i/40*360)*(Math.PI/180);
      scene.add(cube[i]);
    };

    camera.position.z = 5;

    // return the render function called in an requestAnimationFrame loop
    return {
      render: function(frequencyData, timeDomainData) {

        step = 0;
        var data = isFreq ? frequencyData : timeDomainData;

        for (var i = 0; i < NUMBARS; ++i) {
          step += OFFSET;
          var magnitude = Math.floor(data[Math.floor(step)] * 100 / 255);
          var scale = Math.abs(magnitude/100);
          //console.log(Math.floor(step), scale);
          //console.log(scale);
          cube[i].scale.x = scale + 0.2;
          cube[i].rotation.x -= (magnitude / 10000) + 0.002;
          cube[i].rotation.y -= (magnitude / 10000) + 0.002;
          cube[i].rotation.z -= (magnitude / 10000) + 0.002;
        }

        renderer.render(scene, camera);
      }
    }
  }
});
