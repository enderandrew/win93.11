self.onmessage = async ({ data }) => {
  const { canvas, variant, image } = data
  self.onmessage = ({ data }) => {
    canvas.width = data.width
    canvas.height = data.height
  }
  const compose = variant.startsWith("compose")
  const small = variant.endsWith(".16")
  const continuous = variant === "voxel"
  const zoom = {
    "compose": 200,
    "compose.16": 100,
    "voxel": 300,
    "voxel.16": 75,
    "voxel.48": 350,
  }[variant]
  const gl = canvas.getContext("webgl", { alpha: false, antialias: true })
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)
  gl.clearColor(0, 0, 0, 1)
  const vs = compose
    ? `
    attribute vec3 aPosition;
    attribute vec3 aColor;
    attribute vec3 aNormal;
    attribute vec3 aRandom;

    uniform mat4 uProjection;
    uniform mat4 uView;
    uniform mat4 uModel;
    uniform float uTime;
    uniform float uTilt;

    varying vec3 vColor;
    varying vec3 vNormal;

    void main(){
        float gatherDuration = 1.2; // 1.2 seconds for fast gather
        float t = clamp(uTime / gatherDuration, 0.0, 1.0);

        // Fast snap ease-out exponential
        float ease = t == 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * t);

        vec3 currentPos = mix(aRandom, aPosition, ease);
        vec3 currentNormal = aNormal;

        // Wave phase right to left once composed
        if (uTime > gatherDuration) {
            float waveTime = uTime - gatherDuration;
            // X * 0.15 makes the wavelength span nicely across the logo
            // waveTime * 6.0 controls the speed
            float wavePhase = (currentPos.x * 0.15) + (waveTime * 6.0);
            float wave = sin(wavePhase);

            // Push voxels towards the camera (positive Z) periodically
            float displacement = pow((wave + 1.0) * 0.5, 3.0) * 8.0;
            currentPos.z += displacement;

            // Shader trick: Tweak normals to catch light variations beautifully on the wave
            float tiltX = cos(wavePhase) * pow((wave + 1.0) * 0.5, 2.0) * 0.6;
            currentNormal = normalize(currentNormal + vec3(-tiltX * uTilt, 0.0, 0.0));
        }

        gl_Position = uProjection * uView * uModel * vec4(currentPos, 1.0);
        vNormal = mat3(uModel) * currentNormal;
        vColor = aColor;
    }
    `
    : `
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec3 aNormal;

uniform mat4 uProjection;
uniform mat4 uView;
uniform mat4 uModel;

varying vec3 vColor;
varying vec3 vNormal;

void main(){
  // appliquer modèle, vue et projection
  gl_Position = uProjection * uView * uModel * vec4(aPosition,1.0);
  // normales transformées uniquement par modèle
  vNormal = mat3(uModel) * aNormal;
  vColor = aColor;
}
`
  const fs = compose
    ? `
    precision mediump float;

    varying vec3 vColor;
    varying vec3 vNormal;

    void main(){
        // Directional light
        vec3 lightDir = normalize(vec3(0.5, 0.8, 1.5));
        float diff = max(dot(normalize(vNormal), lightDir), 0.0);
        float ambient = 0.3;

        // Specular highlight specifically for the wave effect
        vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));
        vec3 halfDir = normalize(lightDir + viewDir);
        float spec = pow(max(dot(normalize(vNormal), halfDir), 0.0), 16.0) * 0.15;

        vec3 color = vColor * (ambient + diff) + vec3(spec);
        gl_FragColor = vec4(color, 1.0);
    }
    `
    : `
precision mediump float;

varying vec3 vColor;
varying vec3 vNormal;

void main(){
  // lumière fixe dans le monde
  vec3 lightDir = normalize(vec3(0.6,1.0,2));
  float diff = max(dot(normalize(vNormal), lightDir), 0.0);
  float ambient = 0.25;
  vec3 color = vColor * (ambient + diff);
  gl_FragColor = vec4(color,1.0);
}
`
  function compile(type, source) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader))
    }
    return shader
  }
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vs))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fs))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program))
  }
  gl.useProgram(program)
  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2)
    return new Float32Array([
      f / aspect,
      0,
      0,
      0,
      0,
      f,
      0,
      0,
      0,
      0,
      (far + near) / (near - far),
      -1,
      0,
      0,
      (2 * far * near) / (near - far),
      0,
    ])
  }

  function identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
  }

  const img = await createImageBitmap(await (await fetch(image)).blob())
  const { width, height } = img
  const bitmap = new OffscreenCanvas(width, height)
  const ctx = bitmap.getContext("2d", { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  img.close()
  const pixels = ctx.getImageData(0, 0, width, height).data
  const occupied = (x, y) =>
    x >= 0 &&
    x < width &&
    y >= 0 &&
    y < height &&
    pixels[(y * width + x) * 4 + 3] > 0
  const s = 0.5
  const depth = small && !compose ? 0.5 : 1.5
  // prettier-ignore
  const faces = [
      { n: [0, 0, 1], v: [[-s, -s, depth], [s, -s, depth], [s, s, depth], [-s, s, depth]] },
      { n: [1, 0, 0], v: [[s, -s, depth], [s, -s, -depth], [s, s, -depth], [s, s, depth]] },
      { n: [0, 0, -1], v: [[s, -s, -depth], [-s, -s, -depth], [-s, s, -depth], [s, s, -depth]] },
      { n: [-1, 0, 0], v: [[-s, -s, -depth], [-s, -s, depth], [-s, s, depth], [-s, s, -depth]] },
      { n: [0, 1, 0], v: [[-s, s, depth], [s, s, depth], [s, s, -depth], [-s, s, -depth]] },
      { n: [0, -1, 0], v: [[-s, -s, -depth], [s, -s, -depth], [s, -s, depth], [-s, -s, depth]] }
    ];

  const vertices = []
  const indices = []
  const internalIndices = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!occupied(x, y)) continue
      const p = (y * width + x) * 4
      const rx = (Math.random() - 0.5) * 1000
      const ry = (Math.random() - 0.5) * 1000
      const rz = Math.random() * 800 - 200
      for (const { n, v } of faces) {
        // Rotating logos are a solid mesh: never draw shared internal walls.
        // Composition needs every wall while its voxels are scattered.
        const internal = (n[0] || n[1]) && occupied(x + n[0], y - n[1])
        if (!compose && internal) continue
        const offset = vertices.length / 12
        for (const point of v) {
          vertices.push(
            point[0] + x - width / 2,
            point[1] + height / 2 - y,
            point[2],
            pixels[p] / 255,
            pixels[p + 1] / 255,
            pixels[p + 2] / 255,
            ...n,
            rx + point[0],
            ry + point[1],
            rz + point[2],
          )
        }
        const target = internal ? internalIndices : indices
        target.push(
          offset,
          offset + 1,
          offset + 2,
          offset,
          offset + 2,
          offset + 3,
        )
      }
    }
  }
  const surfaceCount = indices.length
  indices.push(...internalIndices)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(indices),
    gl.STATIC_DRAW,
  )
  for (const [i, name] of [
    "aPosition",
    "aColor",
    "aNormal",
    "aRandom",
  ].entries()) {
    const location = gl.getAttribLocation(program, name)
    if (location < 0) continue
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 48, i * 12)
  }
  const uniforms = Object.fromEntries(
    ["uProjection", "uView", "uModel", "uTime"].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  )
  const view = identity()
  view[14] = -zoom
  gl.uniformMatrix4fv(uniforms.uView, false, view)
  function resize(width, height) {
    canvas.width = width
    canvas.height = height
    gl.viewport(0, 0, width, height)
    gl.uniformMatrix4fv(
      uniforms.uProjection,
      false,
      perspective(Math.PI / 4, width / height, 1, 2000),
    )
  }
  resize(canvas.width, canvas.height)
  self.onmessage = ({ data }) => resize(data.width, data.height)
  if (compose) {
    gl.uniform1f(gl.getUniformLocation(program, "uTilt"), small ? 0 : 1)
  }
  const model = identity()
  if (continuous) {
    // Complete first-use GPU setup before starting the visible rotation.
    gl.uniformMatrix4fv(uniforms.uModel, false, model)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.drawElements(gl.TRIANGLES, surfaceCount, gl.UNSIGNED_SHORT, 0)
    gl.finish()
  }
  let start
  function render(now) {
    start ??= now
    const elapsed = now - start
    let angle = 0
    if (!compose) {
      if (continuous) angle = (elapsed * Math.PI) / 1000
      else if (elapsed > 2000) {
        const phase = Math.min(1, ((elapsed - 2000) % 2000) / 1000)
        // Ease into and out of each turn without an abrupt velocity change.
        angle = phase * phase * (3 - 2 * phase) * Math.PI * 2
      }
    }
    model[0] = Math.cos(angle)
    model[2] = Math.sin(angle)
    model[8] = -Math.sin(angle)
    model[10] = Math.cos(angle)
    gl.uniformMatrix4fv(uniforms.uModel, false, model)
    if (compose) gl.uniform1f(uniforms.uTime, elapsed / 1000)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.drawElements(
      gl.TRIANGLES,
      compose && elapsed < 2400 ? indices.length : surfaceCount,
      gl.UNSIGNED_SHORT,
      0,
    )
    requestAnimationFrame(render)
  }
  requestAnimationFrame(render)
}
