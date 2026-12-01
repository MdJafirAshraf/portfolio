/* ============================================================
   Mohamed Jafir Ashraf — hero 3D object
   Dependency-free WebGL wireframe: an icosahedron shell around
   an octahedron core. Follows the site theme, pauses off-screen
   and stays still for prefers-reduced-motion.
   ============================================================ */

(function () {
  "use strict";

  var canvas = document.getElementById("hero-canvas");
  if (!canvas || !canvas.parentElement) return;

  var host = canvas.parentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var hero = document.querySelector(".hero");

  var gl = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      depth: false,
      powerPreference: "low-power"
    }) || canvas.getContext("experimental-webgl");
  } catch (error) {
    gl = null;
  }

  function useFallback() {
    host.classList.add("is-fallback");
    canvas.style.display = "none";
  }

  if (!gl) {
    useFallback();
    return;
  }

  /* ---------- Math ---------- */

  var FOV = 34 * Math.PI / 180;
  var CAMERA_Z = 4.1;

  function normalize(v) {
    var len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function perspective(fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2);
    var nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }

  function lookAt(eye, center, up) {
    var z = normalize([eye[0] - center[0], eye[1] - center[1], eye[2] - center[2]]);
    var x = normalize(cross(up, z));
    var y = cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -dot(x, eye), -dot(y, eye), -dot(z, eye), 1
    ]);
  }

  function rotateX(angle) {
    var c = Math.cos(angle);
    var s = Math.sin(angle);
    return new Float32Array([
      1, 0, 0, 0,
      0, c, s, 0,
      0, -s, c, 0,
      0, 0, 0, 1
    ]);
  }

  function rotateY(angle) {
    var c = Math.cos(angle);
    var s = Math.sin(angle);
    return new Float32Array([
      c, 0, -s, 0,
      0, 1, 0, 0,
      s, 0, c, 0,
      0, 0, 0, 1
    ]);
  }

  function multiply(a, b) {
    var out = new Float32Array(16);
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function modelMatrix(yaw, pitch, scale) {
    var m = multiply(rotateY(yaw), rotateX(pitch));
    for (var c = 0; c < 3; c++) {
      m[c * 4] *= scale;
      m[c * 4 + 1] *= scale;
      m[c * 4 + 2] *= scale;
    }
    return m;
  }

  /* ---------- Geometry ---------- */

  function flatPoints(vertices) {
    var out = [];
    for (var i = 0; i < vertices.length; i++) {
      out.push(vertices[i][0], vertices[i][1], vertices[i][2]);
    }
    return new Float32Array(out);
  }

  function edgesOf(vertices) {
    var i, j, dx, dy, dz, d;
    var shortest = Infinity;

    for (i = 0; i < vertices.length; i++) {
      for (j = i + 1; j < vertices.length; j++) {
        dx = vertices[i][0] - vertices[j][0];
        dy = vertices[i][1] - vertices[j][1];
        dz = vertices[i][2] - vertices[j][2];
        d = dx * dx + dy * dy + dz * dz;
        if (d < shortest) shortest = d;
      }
    }

    var limit = shortest * 1.08;
    var out = [];

    for (i = 0; i < vertices.length; i++) {
      for (j = i + 1; j < vertices.length; j++) {
        dx = vertices[i][0] - vertices[j][0];
        dy = vertices[i][1] - vertices[j][1];
        dz = vertices[i][2] - vertices[j][2];
        d = dx * dx + dy * dy + dz * dz;
        if (d <= limit) {
          out.push(
            vertices[i][0], vertices[i][1], vertices[i][2],
            vertices[j][0], vertices[j][1], vertices[j][2]
          );
        }
      }
    }

    return new Float32Array(out);
  }

  function icosahedron() {
    var t = (1 + Math.sqrt(5)) / 2;
    return [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
    ].map(normalize);
  }

  function octahedron() {
    return [
      [1, 0, 0], [-1, 0, 0],
      [0, 1, 0], [0, -1, 0],
      [0, 0, 1], [0, 0, -1]
    ];
  }

  /* ---------- Shaders ---------- */

  var LINE_VERT = [
    "attribute vec3 aPos;",
    "uniform mat4 uProj;",
    "uniform mat4 uView;",
    "uniform mat4 uModel;",
    "varying float vFade;",
    "void main() {",
    "  vec4 mv = uView * uModel * vec4(aPos, 1.0);",
    "  gl_Position = uProj * mv;",
    "  float depth = max(0.001, -mv.z);",
    "  vFade = 1.0 - smoothstep(1.8, 4.6, depth);",
    "}"
  ].join("\n");

  var LINE_FRAG = [
    "precision mediump float;",
    "uniform vec3 uColor;",
    "uniform float uAlpha;",
    "varying float vFade;",
    "void main() {",
    "  gl_FragColor = vec4(uColor, uAlpha * mix(0.28, 1.0, vFade));",
    "}"
  ].join("\n");

  var POINT_VERT = [
    "attribute vec3 aPos;",
    "uniform mat4 uProj;",
    "uniform mat4 uView;",
    "uniform mat4 uModel;",
    "uniform float uPointScale;",
    "uniform float uPointSize;",
    "uniform float uMaxPoint;",
    "varying float vFade;",
    "void main() {",
    "  vec4 mv = uView * uModel * vec4(aPos, 1.0);",
    "  gl_Position = uProj * mv;",
    "  float depth = max(0.001, -mv.z);",
    "  gl_PointSize = clamp(uPointSize * uPointScale / depth, 1.0, uMaxPoint);",
    "  vFade = 1.0 - smoothstep(1.8, 4.6, depth);",
    "}"
  ].join("\n");

  var POINT_FRAG = [
    "precision mediump float;",
    "uniform vec3 uColor;",
    "uniform float uAlpha;",
    "varying float vFade;",
    "void main() {",
    "  float d = length(gl_PointCoord - vec2(0.5));",
    "  if (d > 0.5) discard;",
    "  float edge = smoothstep(0.5, 0.1, d);",
    "  gl_FragColor = vec4(uColor, uAlpha * edge * mix(0.3, 1.0, vFade));",
    "}"
  ].join("\n");

  function compile(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("hero-3d shader:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(vertexSource, fragmentSource) {
    var vs = compile(gl.VERTEX_SHADER, vertexSource);
    var fs = compile(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vs || !fs) return null;

    var program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, "aPos");
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("hero-3d link:", gl.getProgramInfoLog(program));
      return null;
    }
    return program;
  }

  var lineProgram = createProgram(LINE_VERT, LINE_FRAG);
  var pointProgram = createProgram(POINT_VERT, POINT_FRAG);

  if (!lineProgram || !pointProgram) {
    useFallback();
    return;
  }

  function uniforms(program, names) {
    var map = {};
    names.forEach(function (name) {
      map[name] = gl.getUniformLocation(program, name);
    });
    return map;
  }

  var lineU = uniforms(lineProgram, ["uProj", "uView", "uModel", "uColor", "uAlpha"]);
  var pointU = uniforms(pointProgram, [
    "uProj", "uView", "uModel", "uColor", "uAlpha",
    "uPointScale", "uPointSize", "uMaxPoint"
  ]);

  /* ---------- Buffers ---------- */

  function buffer(data) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }

  var shell = icosahedron();
  var core = octahedron();

  var meshes = [
    {
      lineBuffer: buffer(edgesOf(shell)),
      pointBuffer: buffer(flatPoints(shell)),
      lineCount: 30 * 2,
      pointCount: shell.length,
      scale: 1,
      yawSpeed: 0.16,
      pitchSpeed: 0.11,
      phase: 0,
      lineMul: 1,
      pointMul: 1
    },
    {
      lineBuffer: buffer(edgesOf(core)),
      pointBuffer: buffer(flatPoints(core)),
      lineCount: 12 * 2,
      pointCount: core.length,
      scale: 0.5,
      yawSpeed: -0.34,
      pitchSpeed: 0.24,
      phase: 0.7,
      lineMul: 0.62,
      pointMul: 0.72
    }
  ];

  /* ---------- Theme ---------- */

  var theme = { color: [0.843, 1, 0.373], line: 0.17, point: 0.95, additive: true };

  function parseHex(value) {
    var hex = (value || "").trim().replace(/^#/, "");
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
    return [
      parseInt(hex.slice(0, 2), 16) / 255,
      parseInt(hex.slice(2, 4), 16) / 255,
      parseInt(hex.slice(4, 6), 16) / 255
    ];
  }

  function applyBlend() {
    gl.enable(gl.BLEND);
    if (theme.additive) {
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
    } else {
      gl.blendFuncSeparate(
        gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA,
        gl.ONE, gl.ONE_MINUS_SRC_ALPHA
      );
    }
  }

  function readTheme() {
    var styles = getComputedStyle(document.documentElement);
    var accent = parseHex(styles.getPropertyValue("--accent"));
    var light = document.documentElement.dataset.theme === "light";

    if (accent) theme.color = accent;
    theme.additive = !light;
    theme.line = light ? 0.95 : 0.85;
    theme.point = light ? 0.85 : 1;
  }

  readTheme();

  /* ---------- Render ---------- */

  var view = lookAt([0, 0, CAMERA_Z], [0, 0, 0], [0, 1, 0]);
  var projection = null;
  var dpr = 1;
  var tiltX = 0;
  var tiltY = 0;
  var targetX = 0;
  var targetY = 0;
  var time = 0;
  var lastFrame = 0;
  var raf = null;
  var running = false;

  function resize() {
    var rect = canvas.getBoundingClientRect();
    var width = Math.round(rect.width);
    var height = Math.round(rect.height);

    if (width < 2 || height < 2) {
      projection = null;
      return;
    }

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    projection = perspective(FOV, canvas.width / canvas.height, 0.1, 50);

    if (!running) render(time);
  }

  function drawModel(mesh, model) {
    gl.uniformMatrix4fv(lineU.uModel, false, model);
    gl.uniform1f(lineU.uAlpha, theme.line * mesh.lineMul);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.lineBuffer);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.LINES, 0, mesh.lineCount);
  }

  function drawVertices(mesh, model) {
    gl.uniformMatrix4fv(pointU.uModel, false, model);
    gl.uniform1f(pointU.uAlpha, theme.point * mesh.pointMul);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pointBuffer);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, mesh.pointCount);
  }

  function render(now) {
    if (!projection) return;

    var t = now / 1000;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    applyBlend();

    var models = meshes.map(function (mesh) {
      var yaw = t * mesh.yawSpeed + mesh.phase + tiltX;
      var pitch = t * mesh.pitchSpeed + mesh.phase * 0.5 + tiltY +
        Math.sin(t * 0.4 + mesh.phase) * 0.1;
      return modelMatrix(yaw, pitch, mesh.scale);
    });

    gl.useProgram(lineProgram);
    gl.uniformMatrix4fv(lineU.uProj, false, projection);
    gl.uniformMatrix4fv(lineU.uView, false, view);
    gl.uniform3fv(lineU.uColor, theme.color);
    meshes.forEach(function (mesh, index) {
      drawModel(mesh, models[index]);
    });

    gl.useProgram(pointProgram);
    gl.uniformMatrix4fv(pointU.uProj, false, projection);
    gl.uniformMatrix4fv(pointU.uView, false, view);
    gl.uniform3fv(pointU.uColor, theme.color);
    gl.uniform1f(pointU.uPointScale, (canvas.height * 0.5) / Math.tan(FOV / 2));
    gl.uniform1f(pointU.uPointSize, 0.06);
    gl.uniform1f(pointU.uMaxPoint, 8 * dpr);
    meshes.forEach(function (mesh, index) {
      drawVertices(mesh, models[index]);
    });
  }

  function tick(now) {
    raf = null;
    if (!lastFrame) lastFrame = now;

    var delta = Math.min(64, now - lastFrame);
    lastFrame = now;
    time += delta;

    tiltX += (targetX - tiltX) * 0.06;
    tiltY += (targetY - tiltY) * 0.06;

    render(time);

    if (running) raf = requestAnimationFrame(tick);
  }

  function start() {
    if (raf !== null || reduceMotion.matches) return;
    lastFrame = 0;
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null;
  }

  /* ---------- Pointer parallax ---------- */

  if (hero && !reduceMotion.matches && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", function (event) {
      var rect = hero.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.42;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.26;
    });

    hero.addEventListener("pointerleave", function () {
      targetX = 0;
      targetY = 0;
    });
  }

  /* ---------- Lifecycle ---------- */

  gl.enableVertexAttribArray(0);

  if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(host);
  } else {
    window.addEventListener("resize", resize);
  }
  resize();

  function setRunning(next) {
    running = next;
    if (running) start();
    else stop();
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      setRunning(entries[0].isIntersecting && !document.hidden);
    }, { threshold: 0 }).observe(canvas);
  } else {
    setRunning(!document.hidden);
  }

  document.addEventListener("visibilitychange", function () {
    var visible = !document.hidden;

    if (!visible) {
      setRunning(false);
    } else if ("IntersectionObserver" in window) {
      var rect = canvas.getBoundingClientRect();
      setRunning(rect.bottom > 0 && rect.top < window.innerHeight);
    } else {
      setRunning(true);
    }
  });

  if ("MutationObserver" in window) {
    new MutationObserver(function () {
      readTheme();
      if (!running) render(time);
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });
  }

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", function () {
      if (reduceMotion.matches) {
        setRunning(false);
        render(1400);
      } else {
        running = true;
        start();
      }
    });
  }
})();
