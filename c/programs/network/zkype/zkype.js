/*
  Zkype for Windows 93.11 v3.
  Face substitution with clmtrackr: pick a contact and become them.

  Ported from v2: no longer needs v2's sys42.js ($io, $el, $ajax, $alert).
*/
;(function () {
  "use strict"

  var vid = document.getElementById("videoel")
  var overlay = document.getElementById("overlay")
  var ctx = overlay.getContext("2d")
  var contactsDiv = document.getElementById("contacts")
  var message = document.getElementById("message")
  var W = vid.width
  var H = vid.height

  // Windows 93.11 achievements ("zkype.<name>", listed in
  // 42/api/os/achievements/catalog.js)
  function achieve(method, id, arg) {
    try {
      var w = window
      while (w) {
        if (w.sys42 && w.sys42.achievements) return w.sys42.achievements[method]("zkype." + id, arg)
        if (w === w.parent) break
        w = w.parent
      }
    } catch (e) {}
  }
  var callStarted = 0
  var callTimer = null

  function say(html) {
    message.innerHTML = html || ""
  }

  /*********** Contacts *********/

  var masks = {} // contact file name → face points in that photo
  var imageCanvases = {} // contact file name → canvas with the photo
  var currentMask = null
  var videoReady = false
  var imagesReady = false

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)]
  }

  function loadImage(key) {
    if (imageCanvases[key]) return Promise.resolve(imageCanvases[key])
    return new Promise(function (resolve, reject) {
      var img = new Image()
      img.onload = function () {
        var canvas = document.createElement("canvas")
        canvas.width = img.width
        canvas.height = img.height
        canvas.getContext("2d").drawImage(img, 0, 0)
        imageCanvases[key] = canvas
        resolve(canvas)
      }
      img.onerror = function () {
        reject(new Error("Could not load contacts/internet/" + key))
      }
      img.src = "./contacts/internet/" + key
    })
  }

  function displayContacts(obj) {
    masks = obj
    Object.keys(obj).forEach(function (key) {
      var div = document.createElement("div")
      div.className = "select_user"
      div.textContent = key.split(".")[0]
      div.title = key.split(".")[0]
      div.onclick = function () {
        contactsDiv.querySelectorAll(".select_user.active").forEach(function (el) {
          el.classList.remove("active")
        })
        div.classList.add("active")
        div.classList.add("loading")
        loadImage(key).then(
          function () {
            div.classList.remove("loading")
            if (!started) startVideo()
            currentMask = key
            updateMask()
          },
          function (err) {
            div.classList.remove("loading")
            say(err.message)
          },
        )
      }
      contactsDiv.appendChild(div)
    })
    imagesReady = true
    enableStart()
  }

  // once the webcam and the contact list are both ready, call someone at random
  function enableStart() {
    if (videoReady && imagesReady && !started) {
      var users = contactsDiv.querySelectorAll(".select_user")
      if (users.length) pickRandom(users).click()
    }
  }

  fetch("./contacts.json")
    .then(function (res) {
      if (!res.ok) throw new Error(res.status + " " + res.statusText)
      return res.json()
    })
    .then(function (contacts) {
      displayContacts(contacts.internet)
    })
    .catch(function (err) {
      say("Could not load the contact list: " + err.message)
    })

  /*********** WebGL check *********/

  var webGLContext = null
  if (window.WebGLRenderingContext) {
    var test = document.createElement("canvas")
    webGLContext = test.getContext("webgl") || test.getContext("experimental-webgl")
    if (webGLContext && !webGLContext.getExtension("OES_texture_float")) webGLContext = null
  }
  if (!webGLContext) {
    say("Your browser does not seem to support WebGL. Zkype needs it to swap faces. :(")
    return
  }

  /*********** Webcam *********/

  var zkypeStream = null
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    say('Your browser can\'t reach the webcam from here. Webcams need HTTPS (or localhost).')
  } else {
    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 480 }, audio: false })
      .then(function (stream) {
        zkypeStream = stream
        vid.srcObject = stream
        return vid.play()
      })
      .then(function () {
        say("")
      })
      .catch(function (error) {
        console.log(error)
        var why =
          error && error.name === "NotAllowedError"
            ? "Zkype wasn't allowed to use your webcam. Check the camera permission for this site."
            : error && error.name === "NotFoundError"
              ? "No webcam found. Zkype needs a face. Yours, ideally."
              : "There was a problem getting video from your webcam."
        achieve("unlock", "camerashy")
        say(why + (location.protocol === "https:" ? "" : "<br>Webcams only work over HTTPS (or localhost)."))
      })
  }

  // Konami code: a face roulette, ten random contacts in a row
  var KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
  var konamiAt = 0
  window.addEventListener("keydown", function (e) {
    var k = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key
    konamiAt = k === KONAMI[konamiAt] ? konamiAt + 1 : k === KONAMI[0] ? 1 : 0
    if (konamiAt < KONAMI.length) return
    konamiAt = 0
    if (!document.getElementById("app_zkype")) return
    achieve("unlock", "konami")
    try { new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg").play().catch(function () {}) } catch (err) {}
    var users = contactsDiv.querySelectorAll(".select_user")
    if (!users.length) return
    var n = 0
    var spin = setInterval(function () {
      pickRandom(users).click()
      if (++n >= 10) clearInterval(spin)
    }, 1500)
  })

  vid.addEventListener("canplay", function () {
    videoReady = true
    enableStart()
  })

  // let go of the webcam when the window closes
  window.addEventListener("pagehide", function () {
    if (zkypeStream) zkypeStream.getTracks().forEach(function (t) { t.stop() })
  })

  /*********** Face substitution *********/

  var ctrack = new clm.tracker()
  ctrack.init(pModel)

  var animGrid = null
  var animationRequest = null
  var positions

  window.zkype = {
    vid: vid,
    getAnimation: function () { return animationRequest },
    getAnimationGrid: function () { return animGrid },
    getStream: function () { return zkypeStream },
    getCtrack: function () { return ctrack },
  }

  var started = false
  function startVideo() {
    started = true
    vid.play()
    ctrack.start(vid)
    drawGridLoop()
  }

  function updateMask() {
    var pos = ctrack.getCurrentPosition()
    if (pos && ctrack.getConvergence() < 0.4) return switchMasks(pos)
    // the face isn't locked on yet: go back to tracking, which switches as soon as it is
    cancelAnimationFrame(animationRequest)
    drawGridLoop()
  }

  var webgl = document.getElementById("webgl")
  var webgl2 = document.getElementById("webgl2")
  var fd = new faceDeformer()
  fd.init(webgl)
  var wc1 = webgl.getContext("webgl") || webgl.getContext("experimental-webgl")
  if (wc1) wc1.clearColor(0, 0, 0, 0)

  var fd2 = new faceDeformer()
  fd2.init(webgl2)
  var wc2 = webgl2.getContext("webgl") || webgl2.getContext("experimental-webgl")
  if (wc2) wc2.clearColor(0, 0, 0, 0)

  function makeCanvas() {
    var c = document.createElement("canvas")
    c.width = W
    c.height = H
    c.getContext("2d", { willReadFrequently: true }) // the blending reads these back every switch
    return c
  }
  var newcanvas = makeCanvas() // the warped face
  var videocanvas = makeCanvas() // the current video frame
  var maskcanvas = makeCanvas() // where to blend

  var extended_vertices = [
    [0, 71, 72, 0], [0, 72, 1, 0], [1, 72, 73, 1], [1, 73, 2, 1], [2, 73, 74, 2], [2, 74, 3, 2], [3, 74, 75, 3],
    [3, 75, 4, 3], [4, 75, 76, 4], [4, 76, 5, 4], [5, 76, 77, 5], [5, 77, 6, 5], [6, 77, 78, 6], [6, 78, 7, 6],
    [7, 78, 79, 7], [7, 79, 8, 7], [8, 79, 80, 8], [8, 80, 9, 8], [9, 80, 81, 9], [9, 81, 10, 9], [10, 81, 82, 10],
    [10, 82, 11, 10], [11, 82, 83, 11], [11, 83, 12, 11], [12, 83, 84, 12], [12, 84, 13, 12], [13, 84, 85, 13],
    [13, 85, 14, 13], [14, 85, 86, 14], [14, 86, 15, 14], [15, 86, 87, 15], [15, 87, 16, 15], [16, 87, 88, 16],
    [16, 88, 17, 16], [17, 88, 89, 17], [17, 89, 18, 17], [18, 89, 90, 18], [18, 90, 22, 18], [22, 90, 21, 22],
    [21, 90, 91, 21], [21, 20, 91, 21], [20, 91, 92, 20], [20, 92, 19, 20], [19, 92, 93, 19], [19, 93, 71, 19],
    [19, 0, 71, 19], [44, 61, 56, 44], [60, 61, 56, 60], [60, 56, 57, 60], [60, 59, 57, 60], [58, 59, 57, 58],
    [58, 59, 50, 58],
  ]

  // track the face, drawing the green grid, until the tracker has locked on
  function drawGridLoop() {
    cancelAnimationFrame(animGrid)
    positions = ctrack.getCurrentPosition()
    ctx.clearRect(0, 0, W, H)
    if (positions) ctrack.draw(overlay)
    if (positions && currentMask && imageCanvases[currentMask] && ctrack.getConvergence() < 0.4) {
      ctx.clearRect(0, 0, W, H)
      switchMasks(positions)
    } else {
      animGrid = requestAnimationFrame(drawGridLoop)
    }
  }

  function switchMasks(pos) {
    if (!pos || !currentMask || !imageCanvases[currentMask] || !masks[currentMask]) return
    cancelAnimationFrame(animGrid)
    videocanvas.getContext("2d").drawImage(vid, 0, 0, videocanvas.width, videocanvas.height)

    // extend the positions with estimated points just outside the face,
    // so the blend can use the pixels around it
    var newMaskPos = masks[currentMask].slice(0)
    var newFacePos = pos.slice(0)
    var extInd = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 22, 21, 20, 19]
    for (var i = 0; i < 23; i++) {
      newMaskPos.push([newMaskPos[extInd[i]][0] * 1.3 - newMaskPos[62][0] * 0.3, newMaskPos[extInd[i]][1] * 1.3 - newMaskPos[62][1] * 0.3])
      newFacePos.push([newFacePos[extInd[i]][0] * 1.3 - newFacePos[62][0] * 0.3, newFacePos[extInd[i]][1] * 1.3 - newFacePos[62][1] * 0.3])
    }
    var newVertices = pModel.path.vertices.concat(extended_vertices)

    // warp the contact's face into the shape of yours
    fd2.load(imageCanvases[currentMask], newMaskPos, pModel, newVertices)
    fd2.draw(newFacePos)
    if (!webgl2.width || !webgl2.height) {
      webgl2.width = W
      webgl2.height = H
    }
    var nc = newcanvas.getContext("2d")
    nc.clearRect(0, 0, W, H)
    nc.drawImage(webgl2, 0, 0)

    // where to blend: the outline of your face
    var outline = pos.slice(0, 18)
    outline.push(pos[21], pos[20], pos[19])
    createMasking(maskcanvas, outline)

    // Poisson blending so the skin tones match
    Poisson.load(newcanvas, videocanvas, maskcanvas, function () {
      var result = Poisson.blend(100, 0, 0)
      newcanvas.getContext("2d").putImageData(result, 0, 0)
      fd.load(newcanvas, pos, pModel)
      achieve("unlock", "first")
      achieve("collect", "faces", currentMask)
      if (!callStarted) {
        callStarted = Date.now()
        callTimer = setInterval(function () {
          var minutes = Math.floor((Date.now() - callStarted) / 60000)
          if (minutes >= 5) achieve("unlock", "longcall")
          if (minutes >= 5) clearInterval(callTimer)
        }, 30000)
      }
      cancelAnimationFrame(animationRequest)
      animationRequest = requestAnimationFrame(drawMaskLoop)
    })
  }

  function drawMaskLoop() {
    positions = ctrack.getCurrentPosition()
    ctx.clearRect(0, 0, W, H)
    if (positions) fd.draw(positions)
    animationRequest = requestAnimationFrame(drawMaskLoop)
  }

  function createMasking(canvas, points) {
    var cc = canvas.getContext("2d")
    cc.fillStyle = "#000000"
    cc.fillRect(0, 0, canvas.width, canvas.height)
    cc.beginPath()
    cc.moveTo(points[0][0], points[0][1])
    for (var i = 1; i < points.length; i++) cc.lineTo(points[i][0], points[i][1])
    cc.closePath()
    cc.fillStyle = "#ffffff"
    cc.fill()
  }
})()
