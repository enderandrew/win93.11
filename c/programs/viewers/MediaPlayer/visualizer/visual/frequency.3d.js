/*///////////////////////////////////////////////////////////////////////////

@title   : FreqBar3D
@author  : Zombectro
@website : www.zombect.ro
@comment : based on https://github.com/Wayou/3D_Audio_Spectrum_VIsualizer

///////////////////////////////////////////////////////////////////////////*/

define({
  options: {
    fileType: '*',
    canvas: false,
    assets: [
      'visual/libs/3d/three.min.js',
      'visual/libs/3d/OrbitControls.js'
    ]
  },
  init: function(div, canvas, ctx) {

    this.div.setAttribute('style','cursor: move;');

    var
      WIDTH = this.width, // div.clientWidth, //window.innerWidth,
      HEIGHT = this.height, // div.clientHeight, //window.innerHeight,
      GAP = 0.3, //distance between 2 meters
      MWIDTH = 0.6, //width of the meter
      NUMBARS = Math.round(100 / (MWIDTH + GAP)), //how many meter will be in the spectrum visualizer
      MTHICKNESS = 14, //the thickness of the meter
      //stats = this.stats, //display fps info for webgl render
      axes = new THREE.AxisHelper(20), //the axes for debug using
      scene = new THREE.Scene(),
      render = new THREE.WebGLRenderer({
        antialias: true
      }),
      camera = new THREE.PerspectiveCamera(65, WIDTH / HEIGHT, 0.1, 1000),
      plane,
      planeGeometry,
      planeMaterial,
      spotLight = new THREE.SpotLight(0x7affc1, 1),
      ambientLight = new THREE.AmbientLight(0x003d1f),
      //make the camera movable
      orbitControls = new THREE.OrbitControls(camera, div)
    ;
    orbitControls.minDistance = 20;
    orbitControls.maxDistance = 100;
    orbitControls.maxPolarAngle = 1.9;
    //orbitControls.autoRotate = true;
    orbitControls.rotateSpeed = 0.5;

    clock = new THREE.Clock();
    //add the axes for debug
    //scene.add(axes);

    //the render
    render.setClearColor(0x000000);
    render.setSize(WIDTH, HEIGHT);
    render.shadowMapEnabled = true;

    //the plane
    planeGeometry = new THREE.PlaneBufferGeometry(1500, 1500);
    planeMaterial = new THREE.MeshPhongMaterial({
      color: 0x000000,
      ambient: 0x000000,
      specular: 0x003d1f,
      shininess: 10,
      reflectivity: 1,
      opacity: 0.96,
      transparent: true
    });
    planeMaterial.side = THREE.DoubleSide;
    plane = new THREE.Mesh(planeGeometry, planeMaterial);
    plane.rotation.x = -0.5 * Math.PI;
    plane.position.x = 15;
    plane.position.y = 0;
    plane.position.z = 0;
    plane.receiveShadow = true;
    scene.add(plane);

    //the cube
    var cubeGeometry = new THREE.BoxGeometry(MWIDTH, 1.6, MTHICKNESS);
    var cubeMaterial = new THREE.MeshPhongMaterial({
      //wireframe: true,
      color: 0x00ff88,
      ambient: 0x003d1f,
      specular: 0x7affc1,
      shininess: 10,
      reflectivity: 5.5
    });

    for (var i = NUMBARS - 1; i >= 0; i--) {
      var cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
      cube.position.x = -45 + (MWIDTH + GAP) * i;
      cube.position.y = -0.1;
      cube.position.z = 0.5;
      cube.castShadow = true;
      cube.name = 'cube' + i;
      scene.add(cube);
    };

    //the camera
    camera.position.x = -18;
    camera.position.y = 18;
    camera.position.z = 20;
    orbitControls.dollyOut(1.9);
    orbitControls.panUp(20);
    orbitControls.panLeft(22);
    camera.lookAt(scene.position);

    //add an ambient light for a better look
    scene.add(ambientLight);
    //the spot light
    //spotLight.position.set(-50, 160, -100);
    spotLight.position.set(-30, 60, 40);
    //spotLight.castShadow = true;
    scene.add(spotLight);
    var directionalLight = new THREE.DirectionalLight(0x7affc1, 0.9);
    directionalLight.castShadow = true;
    directionalLight.position.set(30, 30, 30);
    scene.add(directionalLight);
    //output the scene to the page
    div.appendChild(render.domElement);
    render.render(scene, camera);
    /////////////////////////////////////////////////////////////////////////////
    var OFFSET = Math.round(this.frequencyBinCount / NUMBARS); //sample limited data from the total array
    var i, delta, value, meter;

    // return the render function called in an requestAnimationFrame loop
    return {
      render: function(frequencyData, timeDomainData) {
        delta = clock.getDelta();
        orbitControls.update(delta);
        for (i = 0; i < NUMBARS; i++) {
          value = frequencyData[i * OFFSET] / 4;
          value = value < 1 ? 1 : value; //NOTE: if the scale value is less than 1 there will be warnings in the console! so lets make sure its above 1
          meter = scene.getObjectByName('cube' + i, true);
          meter.scale.z = value / 50;
          meter.scale.y = value;
        }
        //render all stuff out
        render.render(scene, camera);
      }
    }
  }
});
