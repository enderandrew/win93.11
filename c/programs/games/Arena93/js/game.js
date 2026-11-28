if ( window.Detector && ! Detector.webgl ) Detector.addGetWebGLMessage();

var blockWidth = 100;
var playerWidth = 4;
var playerX = 400, playerZ = 700, playerY = 0, playerRotation = 270;
var playerYRun = 0, playerYRunSpeed = 0, playerYRunSpeedSens = 1;
var playerUp = 0, playerDown = 0, playerLeft = 0, playerRight = 0, ShiftDown = 0;
var playerShootKey = 0;

var container;
var camera, scene, renderer;
var sceneInterface, rendererInterface;
var gun;

var wallObjects = [];
var shootObjects = [];
var explosionObjects = [];
var badGuys = [];
var floatingTexts = [];

var arenaTransitionPending = false;
var currentArenaIndex = 0;

// MARK: Windows 93.11 achievements (42/api/os/achievements.js)
// Only when Arena93 runs inside Windows 93.11; the list is in achievements/catalog.js
var arenaStats = { shots: 0, kills: 0, hitsTaken: 0, start: 0 };
var sectorsThisSession = 0;
function achieve(method, id, key) {
	try {
		var a = (window.top.sys42 || window.parent.sys42 || {}).achievements;
		if (a && a[method]) a[method](id, key).catch(function () {});
	} catch (e) {}
}

// MARK: 3 Balanced Arena Layouts (Grid coordinates centered on multiples of 100)
var arenas = [
	{
		name: "SECTOR 1: VIRTUAL MEMORY",
		playerStart: { x: 400, z: 700, rot: 270 },
		map: [
			[1,1,1,1,1,1,1,1,1,1],
			[1,0,0,0,0,0,0,6,0,1],
			[1,0,1,1,6,1,1,1,0,1],
			[1,0,1,0,0,0,0,1,0,1],
			[1,0,0,0,0,1,0,1,0,1],
			[1,0,1,1,0,0,0,0,0,1],
			[1,0,0,1,0,1,1,1,0,1],
			[1,1,0,1,0,0,0,1,0,1],
			[1,6,0,1,0,1,0,0,6,1],
			[1,1,1,1,1,1,1,1,1,1]
		]
	},
	{
		name: "SECTOR 2: KERNEL RECYCLE BIN",
		playerStart: { x: 400, z: 400, rot: 0 },
		map: [
			[1,1,1,1,1,1,1,1,1,1],
			[1,6,0,0,0,0,0,0,6,1],
			[1,0,1,1,0,0,1,1,0,1],
			[1,0,1,1,0,0,1,1,0,1],
			[1,0,0,0,0,0,0,0,0,1],
			[1,0,0,0,0,0,0,0,0,1],
			[1,0,1,1,0,0,1,1,0,1],
			[1,0,1,1,0,0,1,1,0,1],
			[1,6,0,0,0,0,0,0,6,1],
			[1,1,1,1,1,1,1,1,1,1]
		]
	},
	{
		name: "SECTOR 3: SYSTEM32 MAIN VAULT",
		playerStart: { x: 400, z: 800, rot: 270 },
		map: [
			[1,1,1,1,1,1,1,1,1,1],
			[1,0,0,0,6,6,0,0,0,1],
			[1,0,1,0,0,0,0,1,0,1],
			[1,0,0,0,1,1,0,0,0,1],
			[1,6,0,1,0,0,1,0,6,1],
			[1,0,0,1,0,0,1,0,0,1],
			[1,0,0,0,1,1,0,0,0,1],
			[1,0,1,0,0,0,0,1,0,1],
			[1,0,0,0,0,0,0,0,0,1],
			[1,1,1,1,1,1,1,1,1,1]
		]
	}
];

// Windows 93.11 Parody Roasts
var ZAP_ROASTS = [
	"Enemy defragged!",
	"404: Enemy Not Found",
	"kill -9 PID",
	"Stack Overflowed",
	"Recycle Bin -> Emptied",
	"Memory leak patched",
	"BSOD Delivered",
	"General Protection Fault",
	"Unhandled Exception",
	"Dial-up Disconnected",
	"Cookie Deleted",
	"Format C: Complete",
	"End Task (Not Responding)",
	"DLL Hell Evaded",
	"Gibson Hacked",
	"Process Terminated",
	"Program Derezzed",
	"Segmentation Fault (Core Dumped)",
	"Corrupted Sector Quarantined",
	"Out of Virtual Memory",
	"NullPointerException Handled",
	"Acoustic Coupler Desynced",
	"Y2K Patch Incompatible",
	"Driver Signature Verification Failed",
	"IRQ Conflict Resolved (Forcefully)",
	"Paging File Cleaned Up",
	"Kernel Panic Averted"
];

init();
animate();

function init() {
	container = document.createElement( 'div' );
	document.body.appendChild( container );

	camera = new THREE.PerspectiveCamera( 50, window.innerWidth / window.innerHeight, 1, 2000 );

	scene = new THREE.Scene();
	sceneInterface = new THREE.Scene();

	// Lighting
	scene.add( new THREE.AmbientLight( 0x888888 ) );
	sceneInterface.add( new THREE.AmbientLight( 0x888888 ) );

	var light1 = new THREE.DirectionalLight( 0xffffff, 1.5 );
	light1.position.set( 0, 200, 0 );
	scene.add( light1 );

	var light2 = new THREE.DirectionalLight( 0xffffff, 1.5 );
	light2.position.set( 0, 200, 0 );
	sceneInterface.add( light2 );

	// Floor
	var floorMaterial = new THREE.MeshLambertMaterial( { color: 0x181818, side: THREE.DoubleSide } );
	var floorObject = new THREE.Mesh( new THREE.BoxGeometry( 10 * blockWidth, 10, 10 * blockWidth ), floorMaterial );
	floorObject.position.set( (10 * blockWidth) / 2 , -40, (10 * blockWidth) / 2 );
	scene.add( floorObject );

	gunObjectInit();

	renderer = new THREE.WebGLRenderer( { antialias: false, alpha: false } );
	renderer.setSize( window.innerWidth, window.innerHeight );
	renderer.autoClear = false;
	container.appendChild( renderer.domElement );
	rendererInterface = renderer;

	window.addEventListener( 'resize', onWindowResize, false );
	document.addEventListener( 'keydown', onKeyDown, false );
	document.addEventListener( 'keyup', onKeyUp, false );

	// Load initial arena directly (No ghost walls created in init)
	loadArena(0);
}

// MARK: Arena Loading & Cycling
function loadArena(index) {
	currentArenaIndex = index % arenas.length;
	var arenaData = arenas[currentArenaIndex];
	var currentMap = arenaData.map;

	// 1. Remove and dispose previous wall meshes
	for (var i = 0; i < wallObjects.length; i++) {
		scene.remove(wallObjects[i]);
		if (wallObjects[i].geometry) wallObjects[i].geometry.dispose();
	}
	wallObjects = [];

	// 2. Remove previous bad guys
	for (var i = 0; i < badGuys.length; i++) {
		scene.remove(badGuys[i].badGuy);
	}
	badGuys = [];

	// 3. Clear projectiles & explosions
	for (var i = 0; i < shootObjects.length; i++) {
		scene.remove(shootObjects[i].myBox);
	}
	shootObjects = [];

	for (var i = 0; i < explosionObjects.length; i++) {
		for (var j = 0; j < explosionObjects[i].myBox.length; j++) {
			scene.remove(explosionObjects[i].myBox[j]);
		}
	}
	explosionObjects = [];

	// 4. Build new walls & spawn bad guys
	var wallMaterial = new THREE.MeshNormalMaterial( { flatShading: false } );

	for (var y = currentMap.length - 1; y >= 0; y--) {
		for (var x = currentMap[y].length - 1; x >= 0; x--) {
			if (currentMap[y][x] === 1) {
				var monY = (y * blockWidth);
				var monX = (x * blockWidth);

				var wallObject = new THREE.Mesh( new THREE.BoxGeometry( blockWidth, 70, blockWidth ), wallMaterial );
				wallObject.position.set( monX, 0, monY );
				scene.add( wallObject );
				wallObjects.push( wallObject );
			} else if (currentMap[y][x] === 6) {
				var tempBadGuyObject = new badGuy(x * blockWidth, y * blockWidth, 0, 90);
				badGuys.push(tempBadGuyObject);
			}
		}
	}

	// 5. Teleport player to valid tile center
	playerX = arenaData.playerStart.x;
	playerZ = arenaData.playerStart.z;
	playerRotation = arenaData.playerStart.rot;
	camera.position.set(playerX, playerY, playerZ);

	arenaTransitionPending = false;
	arenaStats = { shots: 0, kills: 0, hitsTaken: 0, start: performance.now() };

	// Welcome banner
	spawnFloatingText(arenaData.name, playerX, playerY + 30, playerZ, {
		color: "#00ff66",
		bgColor: "rgba(0, 30, 10, 0.85)",
		scale: 1.2,
		duration: 100
	});
}

function nextArena() {
	loadArena(currentArenaIndex + 1);
}

// 3D Floating Text Billboard Engine
function spawnFloatingText(text, x, y, z, options) {
	options = options || {};
	var color = options.color || "#00ffcc";
	var bgColor = options.bgColor || "rgba(0, 0, 40, 0.85)";
	var scale = options.scale || 1.0;
	var duration = options.duration || 70;

	// 768x128 provides wide aspect ratio preventing horizontal text clipping
	var canvas = document.createElement('canvas');
	canvas.width = 768;
	canvas.height = 128;
	var ctx = canvas.getContext('2d');

	// Windows 93.11 beveled outline plate
	ctx.fillStyle = bgColor;
	ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);
	ctx.lineWidth = 6;
	ctx.strokeStyle = color;
	ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

	// High-contrast retro terminal typography
	ctx.font = "bold 32px 'Courier New', monospace";
	ctx.fillStyle = color;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.shadowColor = "#000000";
	ctx.shadowBlur = 10;
	ctx.fillText(text, canvas.width / 2, canvas.height / 2);

	var texture = new THREE.CanvasTexture(canvas);
	var spriteMaterial = new THREE.SpriteMaterial({
		map: texture,
		transparent: true,
		depthTest: false
	});
	var sprite = new THREE.Sprite(spriteMaterial);
	sprite.position.set(x, y, z);
	
	// Aspect ratio 768:128 is 6:1 -> 90x15 scale
	sprite.scale.set(90 * scale, 15 * scale, 1);
	scene.add(sprite);

	floatingTexts.push({
		sprite: sprite,
		texture: texture,
		material: spriteMaterial,
		age: 0,
		duration: duration,
		vy: options.vy || 0.45
	});
}

function floatingTextsUpdate() {
	for (var i = floatingTexts.length - 1; i >= 0; i--) {
		var ft = floatingTexts[i];
		ft.age++;
		ft.sprite.position.y += ft.vy;

		var progress = ft.age / ft.duration;
		if (progress > 0.6) {
			ft.material.opacity = 1 - ((progress - 0.6) / 0.4);
		}

		if (ft.age >= ft.duration) {
			scene.remove(ft.sprite);
			ft.texture.dispose();
			ft.material.dispose();
			floatingTexts.splice(i, 1);
		}
	}
}

// MARK: Controls
function onKeyDown ( event ) {
	switch ( event.keyCode ) {
		case 16: ShiftDown = 1; break;
		case 32:
			if (playerShootKey === 0) {
				playerShootKey = 1;
				var tempShootObject = new shootObject( playerX, playerZ, playerY, playerRotation, camera.rotation.y, 0 );
				shootObjects.push(tempShootObject);
				arenaStats.shots++;
			}
			break;
		case 38: playerUp = 1; break;
		case 37: playerLeft = 1; break;
		case 40: playerDown = 1; break;
		case 39: playerRight = 1; break;
	}
}

function onKeyUp ( event ) {
	switch( event.keyCode ) {
		case 16: ShiftDown = 0; break;
		case 32: playerShootKey = 0; break;
		case 38: playerUp = 0; break;
		case 37: playerLeft = 0; break;
		case 40: playerDown = 0; break;
		case 39: playerRight = 0; break;
	}
}

function onWindowResize() {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize( window.innerWidth, window.innerHeight );
}

function animate() {
	requestAnimationFrame( animate );
	render();
}

function render() {
	if (playerUp === 1) {
		var temp = pointFromPointAngleRadius([playerX, playerZ], playerRotation, playerWidth);
		if (testBlockIntersection(temp[0], temp[1], playerWidth) === 0) {
			playerX = temp[0];
			playerZ = temp[1];
		} else {
			if (testBlockIntersection(playerX, temp[1], playerWidth) === 0) playerZ = temp[1];
			if (testBlockIntersection(temp[0], playerZ, playerWidth) === 0) playerX = temp[0];
		}
	}

	if (playerDown === 1) {
		var temp = pointFromPointAngleRadius([playerX, playerZ], playerRotation - 180, playerWidth);
		if (testBlockIntersection(temp[0], temp[1], playerWidth) === 0) {
			playerX = temp[0];
			playerZ = temp[1];
		} else {
			if (testBlockIntersection(playerX, temp[1], playerWidth) === 0) playerZ = temp[1];
			if (testBlockIntersection(temp[0], playerZ, playerWidth) === 0) playerX = temp[0];
		}
	}

	if (playerLeft === 1 && ShiftDown === 1) {
		var temp = pointFromPointAngleRadius([playerX, playerZ], playerRotation - 90, playerWidth);
		if (testBlockIntersection(temp[0], temp[1], playerWidth) === 0) {
			playerX = temp[0];
			playerZ = temp[1];
		} else {
			if (testBlockIntersection(playerX, temp[1], playerWidth) === 0) playerZ = temp[1];
			if (testBlockIntersection(temp[0], playerZ, playerWidth) === 0) playerX = temp[0];
		}
	}

	if (playerRight === 1 && ShiftDown === 1) {
		var temp = pointFromPointAngleRadius([playerX, playerZ], playerRotation + 90, playerWidth);
		if (testBlockIntersection(temp[0], temp[1], playerWidth) === 0) {
			playerX = temp[0];
			playerZ = temp[1];
		} else {
			if (testBlockIntersection(playerX, temp[1], playerWidth) === 0) playerZ = temp[1];
			if (testBlockIntersection(temp[0], playerZ, playerWidth) === 0) playerX = temp[0];
		}
	}

	playerYRunSpeed = 0.5;
	if (playerUp === 1 || playerDown === 1 || (playerLeft === 1 && ShiftDown === 1) || (playerRight === 1 && ShiftDown === 1)) {
		playerYRun += playerYRunSpeed * playerYRunSpeedSens;
		if (playerYRun > 10) playerYRunSpeedSens = -1;
		if (playerYRun < 0) playerYRunSpeedSens = 1;
	} else {
		if (playerYRun > 0) {
			playerYRunSpeedSens = 1;
			playerYRun = Math.round(playerYRun) - 1;
		}
	}

	if (playerLeft === 1 && ShiftDown === 0) playerRotation -= (playerWidth / 2);
	if (playerRight === 1 && ShiftDown === 0) playerRotation += (playerWidth / 2);

	if (camera.position.x !== playerX) camera.position.x = playerX;
	if (camera.position.z !== playerZ) camera.position.z = playerZ;
	camera.position.y = playerY + playerYRun;

	var rotY = (((360 - playerRotation) - 90) / 360) * (Math.PI * 2);
	camera.rotation.y = rotY;

	badGuyUpdate();
	shootObjectUpdate();
	explosionObjectUpdate();
	gunObjectUpdate();
	floatingTextsUpdate();

	renderer.clear();
	renderer.render( scene, camera );
	renderer.clearDepth();
	renderer.render( sceneInterface, camera );
}

function testBlockIntersection(PosX, PosZ, width){
	var playerRect = {
		left: PosX - width,
		top: PosZ - width,
		right: PosX + width,
		bottom: PosZ + width
	};

	for ( var i = wallObjects.length - 1; i >= 0; i-- ) {
		var object = wallObjects[i];
		var temp = blockWidth / 2;
		var blockRect = {
			left: object.position.x - temp,
			top: object.position.z - temp,
			right: object.position.x + temp,
			bottom: object.position.z + temp
		};

		if (intersectRect(playerRect, blockRect)) {
			return 1;
		}
	}
	return 0;
}

function shootObject( posX, posZ, posY, angle, rotation, id ) {
	var bulletColor = (id === 100) ? 0xc3ff00 : 0x00ffff;
	var material = new THREE.MeshLambertMaterial( { color: bulletColor, side: THREE.DoubleSide } );

	this.myBox = new THREE.Mesh( new THREE.BoxGeometry( 5, 5, 5 ), material );
	this.myBox.position.set( posX, posY - 4, posZ );
	scene.add( this.myBox );

	this.playerShootRadius = 30;
	this.myBox.rotation.y = rotation;
	this.tirAngle = angle % 360;
	this.tirPos = [posX, posZ];
	this.tirPosInit = [posX, posZ];
	this.myBox.position.y = posY - 4;
	this.working = 1;
	this.id = id;
}

function shootObjectUpdate() {
	var tirSpeed = 8;
	var tirWidth = 5;
	for (var i = 0; i <= shootObjects.length - 1; i++) {
		shootObjects[i].tirPos = pointFromPointAngleRadius(shootObjects[i].tirPosInit, shootObjects[i].tirAngle, shootObjects[i].playerShootRadius);

		if (shootObjects[i].playerShootRadius < 50 || testBlockIntersection(shootObjects[i].tirPos[0], shootObjects[i].tirPos[1], tirSpeed / 2) === 0) {
			shootObjects[i].playerShootRadius += tirSpeed;
		} else {
			if (shootObjects[i].working === 1) {
				scene.remove( shootObjects[i].myBox );
				var tempExplode = new explosionObject( shootObjects[i].myBox.position.x, shootObjects[i].myBox.position.z, shootObjects[i].myBox.position.y, shootObjects[i].myBox.rotation.y, shootObjects[i].id );
				explosionObjects.push(tempExplode);
				shootObjects[i].working = 0;
			}
		}

		// Test badGuys
		if (shootObjects[i].id < 100) {
			var thisGuy = testBadGuyIntersection(shootObjects[i].tirPos[0], shootObjects[i].tirPos[1], tirWidth, 8);
			if (thisGuy >= 0 && shootObjects[i].working === 1) {
				scene.remove( shootObjects[i].myBox );
				var tempExplode = new explosionObject( shootObjects[i].myBox.position.x, shootObjects[i].myBox.position.z, shootObjects[i].myBox.position.y, shootObjects[i].myBox.rotation.y, shootObjects[i].id );
				explosionObjects.push(tempExplode);
				shootObjects[i].working = 0;

				var targetEnemy = badGuys[thisGuy];
				if (targetEnemy && targetEnemy.working === 1) {
					// Trigger De-Rez animation state
					targetEnemy.working = 2;
					arenaStats.kills++;
					achieve("unlock", "arena93.first");
					achieve("increment", "arena93.kills");
					if (distanceBetweenPointAandB([targetEnemy.badGuy.position.x, targetEnemy.badGuy.position.z], [playerX, playerZ]) < 60) achieve("unlock", "arena93.pointblank");

					// Convert enemy meshes to glitch wireframes
					var glitchMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc, wireframe: true });
					targetEnemy.badGuy.traverse(function(child) {
						if (child.isMesh) child.material = glitchMat;
					});

					// Spawn expanded billboard roast
					var roast = ZAP_ROASTS[Math.floor(Math.random() * ZAP_ROASTS.length)];
					var bgPos = targetEnemy.badGuy.position;
					spawnFloatingText(roast, bgPos.x, bgPos.y + 25, bgPos.z, {
						color: "#ff00ff",
						scale: 1.0
					});
				}
			}
		}

		// Test player
		if (shootObjects[i].id !== 0) {
			if (testPlayerIntersection(shootObjects[i].tirPos[0], shootObjects[i].tirPos[1], tirWidth, 200) === 1) {
				if (shootObjects[i].working === 1) {
					arenaStats.hitsTaken++;
					scene.remove( shootObjects[i].myBox );
					var tempExplode = new explosionObject( shootObjects[i].myBox.position.x, shootObjects[i].myBox.position.z, shootObjects[i].myBox.position.y, shootObjects[i].myBox.rotation.y, shootObjects[i].id );
					explosionObjects.push(tempExplode);
					shootObjects[i].working = 0;
				}
			}
		}

		shootObjects[i].myBox.position.x = shootObjects[i].tirPos[0];
		shootObjects[i].myBox.position.z = shootObjects[i].tirPos[1];
	}

	var purge = 0;
	for (var j = 0; j <= shootObjects.length - 1; j++) {
		if (shootObjects[j].working === 1) purge++;
	}
	if (purge === 0) shootObjects = [];
}

function explosionObject( posX, posZ, posY, rotation, id ) {
	var explodeColor = (id === 100) ? 0xc3ff00 : 0x00ffff;
	var material = new THREE.MeshLambertMaterial( { color: explodeColor, side: THREE.DoubleSide } );

	this.rotation = Math.round(rotation * 60);
	this.myRadius = 0;
	this.myBox = [];
	this.posX = posX;
	this.posY = posY;
	this.posZ = posZ;
	var particuleCount = 8;
	for (var i = particuleCount - 1; i >= 0; i--) {
		var mySize = (Math.random() * 5) + 1;
		this.myBox[i] = new THREE.Mesh( new THREE.BoxGeometry( mySize, mySize, mySize ), material );
		this.myBox[i].position.set( posX, posY, posZ );
		this.myBox[i].rotation.y = rotation;
		scene.add( this.myBox[i] );
	}
	this.working = 1;
	this.mySpeed = 4;
}

function explosionObjectUpdate(){
	for (var i = 0; i <= explosionObjects.length - 1; i++) {
		var myPoint = [explosionObjects[i].posX, explosionObjects[i].posZ];

		explosionObjects[i].myBox[0].position.y += explosionObjects[i].mySpeed / 2;
		explosionObjects[i].myBox[1].position.y -= explosionObjects[i].mySpeed;

		var tempPoint2 = pointFromPointAngleRadius(myPoint, explosionObjects[i].rotation, explosionObjects[i].myBox[1].position.y);
		explosionObjects[i].myBox[2].position.x = tempPoint2[0];
		explosionObjects[i].myBox[2].position.z = tempPoint2[1];
		explosionObjects[i].myBox[2].position.y -= 0.5;

		var tempPoint3 = pointFromPointAngleRadius(myPoint, explosionObjects[i].rotation - 180, explosionObjects[i].myBox[1].position.y);
		explosionObjects[i].myBox[3].position.x = tempPoint3[0];
		explosionObjects[i].myBox[3].position.z = tempPoint3[1];
		explosionObjects[i].myBox[3].position.y -= 0.5;

		var tempPoint4 = pointFromPointAngleRadius(myPoint, explosionObjects[i].rotation + 90, explosionObjects[i].myBox[1].position.y);
		explosionObjects[i].myBox[4].position.x = tempPoint4[0];
		explosionObjects[i].myBox[4].position.z = tempPoint4[1];
		explosionObjects[i].myBox[4].position.y -= 0.5;

		var tempPoint5 = pointFromPointAngleRadius(myPoint, explosionObjects[i].rotation - 90, explosionObjects[i].myBox[1].position.y);
		explosionObjects[i].myBox[5].position.x = tempPoint5[0];
		explosionObjects[i].myBox[5].position.z = tempPoint5[1];
		explosionObjects[i].myBox[5].position.y -= 0.5;

		var tempPoint6 = pointFromPointAngleRadius(myPoint, explosionObjects[i].rotation + 45, explosionObjects[i].myBox[1].position.y);
		explosionObjects[i].myBox[6].position.y += explosionObjects[i].mySpeed / 3 - 0.5;
		explosionObjects[i].myBox[6].position.x = tempPoint6[0];
		explosionObjects[i].myBox[6].position.z = tempPoint6[1];

		var tempPoint7 = pointFromPointAngleRadius(myPoint, 90 + explosionObjects[i].rotation + 45, explosionObjects[i].myBox[1].position.y);
		explosionObjects[i].myBox[7].position.y += explosionObjects[i].mySpeed / 3 - 0.5;
		explosionObjects[i].myBox[7].position.x = tempPoint7[0];
		explosionObjects[i].myBox[7].position.z = tempPoint7[1];

		if (explosionObjects[i].myBox[1].position.y < -50) {
			for (var j = explosionObjects[i].myBox.length - 1; j >= 0; j--) {
				scene.remove( explosionObjects[i].myBox[j] );
			}
			explosionObjects[i].working = 0;
		}
	}

	var purge = 0;
	for (var k = 0; k <= explosionObjects.length - 1; k++) {
		if (explosionObjects[k].working === 1) purge++;
	}
	if (purge === 0) explosionObjects = [];
}

function gunObjectInit(){
	gun = new THREE.Object3D();
	var material = new THREE.MeshLambertMaterial( { color: 0x555555, side: THREE.DoubleSide } );
	var box = new THREE.Mesh( new THREE.BoxGeometry( 10, 10, 20 ), material );
	box.position.set( 0, 0, 0 );
	gun.add( box );
	sceneInterface.add( gun );
}

function gunObjectUpdate(){
	var newPoint = pointFromPointAngleRadius([playerX, playerZ], playerRotation, 50);
	gun.rotation.y = camera.rotation.y;
	gun.position.set( newPoint[0], playerY - 15, newPoint[1] );
}

function badGuy(posX, posZ, posY, rotation){
	this.badGuy = new THREE.Object3D();
	var material = new THREE.MeshLambertMaterial( { color: 0xFF00FF, side: THREE.DoubleSide } );

	var head = new THREE.Mesh( new THREE.BoxGeometry( 8, 10, 8 ), material );
	head.position.set( 0, 8, 0 );
	this.badGuy.add( head );

	var body = new THREE.Mesh( new THREE.BoxGeometry( 12, 18, 12 ), material );
	body.position.set( 0, -6, 0 );
	this.badGuy.add( body );

	var legLeft = new THREE.Mesh( new THREE.BoxGeometry( 5, 20, 5 ), material );
	legLeft.position.set( 0, -25, -3.8 );
	this.badGuy.add( legLeft );

	var legRight = new THREE.Mesh( new THREE.BoxGeometry( 5, 20, 5 ), material );
	legRight.position.set( 0, -25, 3.8 );
	this.badGuy.add( legRight );

	// Spawn FX: Teleportation cylinder beam
	var beamGeo = new THREE.CylinderGeometry( 16, 16, 80, 8, 1, true );
	var beamMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc, wireframe: true, transparent: true, opacity: 0.7 });
	this.teleportBeam = new THREE.Mesh( beamGeo, beamMat );
	this.teleportBeam.position.set( 0, 10, 0 );
	this.badGuy.add( this.teleportBeam );

	this.badGuy.position.set( posX, -100, posZ );
	this.badGuy.rotation.y = rotation / 360 * (Math.PI * 2);

	scene.add( this.badGuy );

	this.working = 1;         // 1 = alive, 2 = derezzing/dying, 0 = ready to remove
	this.derezProgress = 0;   // Death animation frame tracker
	this.Ready2Shoot = 0;
	this.Ready2ShootMax = 20;
	this.move = 0;
	this.wakeup = 0;
	this.wakeupDistance = 500;
}

function badGuyUpdate(){
	for (var i = badGuys.length - 1; i >= 0; i--) {
		var bg = badGuys[i];

		// Handle De-Rez Death FX
		if (bg.working === 2) {
			bg.derezProgress += 0.06;
			bg.badGuy.scale.y = Math.max(0.01, 1 - bg.derezProgress);
			bg.badGuy.scale.x = 1 + bg.derezProgress * 0.8;
			bg.badGuy.scale.z = 1 + bg.derezProgress * 0.8;
			bg.badGuy.rotation.y += 0.2;

			if (bg.derezProgress >= 1.0) {
				bg.working = 0; // Marks for final removal from scene
			}
			continue; // Do not process movement/shooting while dying
		}

		if (bg.wakeup === 0) {
			var maDistance = distanceBetweenPointAandB([bg.badGuy.position.x, bg.badGuy.position.z], [camera.position.x, camera.position.z]);
			if (maDistance <= bg.wakeupDistance) {
				bg.wakeup = 0.5;
			}
		}

		if (bg.wakeup === 0.5) {
			// Rise out of the floor and rotate spawn beam
			if (bg.badGuy.position.y < 0) {
				bg.badGuy.position.y += 2.5;
				if (bg.teleportBeam) bg.teleportBeam.rotation.y += 0.15;
			}
			if (bg.badGuy.position.y >= 0) {
				bg.badGuy.position.y = 0;
				bg.wakeup = 1;
				// Remove spawn cylinder once emerged
				if (bg.teleportBeam) {
					bg.badGuy.remove(bg.teleportBeam);
					bg.teleportBeam.geometry.dispose();
					bg.teleportBeam.material.dispose();
					bg.teleportBeam = null;
				}
			}
		}

		if (bg.wakeup === 1) {
			var rotation = 360 - angleFromPointAandB([bg.badGuy.position.x, bg.badGuy.position.z], [camera.position.x, camera.position.z]);
			bg.badGuy.rotation.y = rotation / 360 * (Math.PI * 2);

			bg.Ready2Shoot++;
			if (bg.Ready2Shoot > bg.Ready2ShootMax) {
				var anyWall = 0;
				var distToPlayer = distanceBetweenPointAandB([bg.badGuy.position.x, bg.badGuy.position.z], [camera.position.x, camera.position.z]);
				for (var myI = 0; myI <= distToPlayer; myI += 100) {
					var checkPt = pointFromPointAngleRadius([bg.badGuy.position.x, bg.badGuy.position.z], 180 - rotation, myI);
					if (testBlockIntersection(checkPt[0], checkPt[1], 8) === 1) {
						anyWall++;
					}
				}
				if (anyWall === 0) {
					var tempShoot = new shootObject( bg.badGuy.position.x, bg.badGuy.position.z, 0, 180 - rotation, bg.badGuy.rotation.y, 100 );
					shootObjects.push(tempShoot);
				}

				bg.Ready2Shoot = 0;
				bg.Ready2ShootMax = (Math.random() * 50) + 30;
				bg.move = Math.round(Math.random() * 5);
			}

			if (distanceBetweenPointAandB([bg.badGuy.position.x, bg.badGuy.position.z], [camera.position.x, camera.position.z]) < 40) {
				if (bg.move === 1) bg.move = 0;
			}

			var myMove = 3;
			if (bg.move === 1 || bg.move === 2) {
				var step = (bg.move === 2) ? -myMove : myMove;
				var nextPt = pointFromPointAngleRadius([bg.badGuy.position.x, bg.badGuy.position.z], 180 - rotation, step);
				if (testBlockIntersection(nextPt[0], nextPt[1], myMove * 4) === 0) {
					bg.badGuy.position.x = nextPt[0];
					bg.badGuy.position.z = nextPt[1];
				} else {
					if (testBlockIntersection(bg.badGuy.position.x, nextPt[1], myMove * 4) === 0) bg.badGuy.position.z = nextPt[1];
					if (testBlockIntersection(nextPt[0], bg.badGuy.position.z, myMove * 4) === 0) bg.badGuy.position.x = nextPt[0];
				}
			}

			if (bg.move === 3 || bg.move === 4) {
				var sideRot = (bg.move === 4) ? (90 - rotation) : (90 + rotation);
				var nextSidePt = pointFromPointAngleRadius([bg.badGuy.position.x, bg.badGuy.position.z], sideRot, myMove);
				if (testBlockIntersection(nextSidePt[0], nextSidePt[1], myMove * 4) === 0) {
					bg.badGuy.position.x = nextSidePt[0];
					bg.badGuy.position.z = nextSidePt[1];
				} else {
					if (testBlockIntersection(bg.badGuy.position.x, nextSidePt[1], myMove * 4) === 0) bg.badGuy.position.z = nextSidePt[1];
					if (testBlockIntersection(nextSidePt[0], bg.badGuy.position.z, myMove * 4) === 0) bg.badGuy.position.x = nextSidePt[0];
				}
			}
		}
	}

	// Purge fully de-rezzed bad guys
	var cleaner = 0;
	var count = badGuys.length;
	for (var idx = 0; idx < count; idx++) {
		if (badGuys[idx - cleaner].working === 0) {
			scene.remove( badGuys[idx - cleaner].badGuy );
			badGuys.splice( idx - cleaner, 1 );
			cleaner++;
		}
	}

	// Check if all enemies are dead or derezzing
	var allDown = badGuys.every(function(b) { return b.working === 2 || b.working === 0; });
	if (badGuys.length > 0 && allDown && !arenaTransitionPending) {
		arenaTransitionPending = true;

		// sector cleared: how did it go?
		sectorsThisSession++;
		achieve("unlock", "arena93.sector" + (currentArenaIndex + 1));
		achieve("collect", "arena93.sectors", String(currentArenaIndex));
		achieve("progress", "arena93.marathon", sectorsThisSession);
		if (arenaStats.hitsTaken === 0) achieve("unlock", "arena93.untouchable");
		if (arenaStats.shots > 0 && arenaStats.shots === arenaStats.kills) achieve("unlock", "arena93.sharpshooter");
		if (performance.now() - arenaStats.start < 45000) achieve("unlock", "arena93.speedrun");

		spawnFloatingText("ARENA DEFRAGGED!", playerX, playerY + 30, playerZ, {
			color: "#00ffcc",
			bgColor: "rgba(0, 0, 80, 0.85)",
			scale: 1.4,
			duration: 85
		});
		spawnFloatingText("TELEPORTING TO NEXT SECTOR...", playerX, playerY + 10, playerZ, {
			color: "#ffff00",
			bgColor: "rgba(40, 40, 0, 0.85)",
			scale: 1.1,
			duration: 85
		});

		setTimeout(function() {
			nextArena();
		}, 1800);
	}
}

function testBadGuyIntersection(PosX, PosZ, widthFrom, widthTo){
	var RectA = {
		left: PosX - widthFrom,
		top: PosZ - widthFrom,
		right: PosX + widthFrom,
		bottom: PosZ + widthFrom
	};

	for ( var i = badGuys.length - 1; i >= 0; i-- ) {
		var object = badGuys[i].badGuy;
		var temp = widthTo / 2;
		var blockRect = {
			left: object.position.x - temp,
			top: object.position.z - temp,
			right: object.position.x + temp,
			bottom: object.position.z + temp
		};

		if (intersectRect(RectA, blockRect)) {
			return i;
		}
	}
	return -1;
}

function testPlayerIntersection(PosX, PosZ, widthFrom, widthTo){
	var RectA = {
		left: PosX - widthFrom,
		top: PosZ - widthFrom,
		right: PosX + widthFrom,
		bottom: PosZ + widthFrom
	};
	var RectB = {
		left: camera.position.x - widthFrom,
		top: camera.position.z - widthFrom,
		right: camera.position.x + widthFrom,
		bottom: camera.position.z + widthFrom
	};

	return intersectRect(RectA, RectB) ? 1 : 0;
}