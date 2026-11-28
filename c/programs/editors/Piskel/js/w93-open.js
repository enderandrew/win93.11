// Windows 93.11: open the file(s) Piskel was launched with (double-click, Open With…, drag onto the window).
//
// Windows 93.11 gives a page app its files as paths, in window.APP_INIT.options._ (added to the page once it's
// loaded, so it may turn up after Piskel starts) and on the launched app in the desktop. This waits for Piskel to be
// ready, reads the file from the Windows 93.11 file system, and imports it the same way Piskel's own drag and drop does.
;(function () {
  "use strict"

  // Images bigger than this are photos, not pixel art: ask before making a sprite of every pixel.
  var LARGE = 512

  function launchPaths() {
    var init = window.APP_INIT
    if (init && init.options && init.options._ && init.options._.length) return init.options._

    // Or ask the desktop: find the launched app whose window holds this page.
    try {
      var launched = window.parent.sys42.apps.launched
      var frame = window.frameElement
      var found
      launched.forEach(function (app) {
        if (!found && app.iframeEl === frame && app.config && app.config._ && app.config._.length) {
          found = app.config._
        }
      })
      if (found) return found
    } catch (e) {}
    return null
  }

  function basename(path) {
    return String(path).split("/").pop()
  }

  function readFile(path) {
    return import("/42/api/fs.js").then(function (mod) {
      var fs = mod.fs
      return fs.open(path).then(function (data) {
        if (data instanceof Blob) return data
        if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) return new Blob([data])
        return fs.getURL(path).then(function (url) {
          return fetch(url).then(function (res) {
            return res.blob()
          })
        })
      })
    })
  }

  function mimeFor(name) {
    var ext = (name.match(/\.([^.]+)$/) || [])[1]
    ext = ext ? ext.toLowerCase() : ""
    return (
      {
        png: "image/png",
        gif: "image/gif",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        jfif: "image/jpeg",
        bmp: "image/bmp",
        webp: "image/webp",
      }[ext] || ""
    )
  }

  function complain(message) {
    try {
      window.parent.sys42.toast(message, { label: "Piskel", picto: "error" })
    } catch (e) {
      window.alert(message)
    }
  }

  function openImage(blob, name) {
    var url = URL.createObjectURL(blob)
    var image = new Image()
    image.onload = function () {
      var w = image.naturalWidth
      var h = image.naturalHeight
      if (
        (w > LARGE || h > LARGE) &&
        !window.confirm(
          name + " is " + w + "×" + h + " pixels.\n\nPiskel is made for pixel art, and a picture this big will be slow " +
            "to edit. Open it anyway?\n\n(Image Viewer or JS Paint suit photos better.)",
        )
      ) {
        URL.revokeObjectURL(url)
        return
      }
      pskl.app.importService.newPiskelFromImage(
        image,
        {
          importType: "single",
          name: name.replace(/\.[^.]+$/, ""),
          smoothing: false,
          frameSizeX: w,
          frameSizeY: h,
          frameOffsetX: 0,
          frameOffsetY: 0,
        },
        function (piskel) {
          URL.revokeObjectURL(url)
          pskl.app.piskelController.setPiskel(piskel)
          setTitle(name)
        },
      )
    }
    image.onerror = function () {
      URL.revokeObjectURL(url)
      complain("Piskel can't read " + name + " as an image.")
    }
    image.src = url
  }

  function openPiskel(blob, name) {
    var file = new File([blob], name, { type: "application/json" })
    pskl.utils.PiskelFileUtils.loadFromFile(
      file,
      function (piskel) {
        pskl.app.piskelController.setPiskel(piskel)
        setTitle(name)
      },
      function (reason) {
        complain("Couldn't open " + name + ": " + reason)
      },
    )
  }

  function setTitle(name) {
    try {
      var frame = window.frameElement
      window.parent.sys42.apps.launched.forEach(function (app) {
        if (app.iframeEl === frame && app.setTitle) app.setTitle(name)
      })
    } catch (e) {}
  }

  function open(path) {
    var name = basename(path)
    return readFile(path)
      .then(function (blob) {
        if (/\.piskel$/i.test(name)) return openPiskel(blob, name)
        if (!blob.type) blob = new Blob([blob], { type: mimeFor(name) })
        return openImage(blob, name)
      })
      .catch(function (error) {
        complain("Couldn't open " + name + ": " + (error && error.message ? error.message : error))
      })
  }

  function start() {
    // The paths may arrive a moment after Piskel is ready: look for a few seconds.
    var tries = 0
    ;(function look() {
      var paths = launchPaths()
      if (paths) {
        // One file is opened; Piskel edits one sprite at a time.
        open(paths[0])
        return
      }
      if (++tries < 20) setTimeout(look, 250)
    })()
  }

  window.piskelReadyCallbacks = window.piskelReadyCallbacks || []
  window.piskelReadyCallbacks.push(start)
})()
