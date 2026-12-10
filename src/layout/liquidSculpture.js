// A closed tube around a trefoil curve, lit by three virtual studio softboxes.
const vertexSource = `
  attribute vec3 position;
  attribute vec3 normal;
  uniform vec2 rotation;
  uniform float phase;
  uniform float pulse;
  uniform float aspect;
  varying vec3 surface;
  varying vec3 direction;
  mat3 turnX(float a) {
    return mat3(1.,0.,0., 0.,cos(a),sin(a), 0.,-sin(a),cos(a));
  }
  mat3 turnY(float a) {
    return mat3(cos(a),0.,-sin(a), 0.,1.,0., sin(a),0.,cos(a));
  }
  void main() {
    mat3 model = turnX(rotation.y) * turnY(rotation.x);
    float wave = sin(phase + position.x * 2.5 + position.z);
    surface = model * (position + normal * (.026 + pulse * .07) * wave);
    direction = model * normal;
    float depth = 3.8 - surface.z;
    gl_Position = vec4(surface.x * 2.95 / aspect, surface.y * 2.95, -surface.z, depth);
  }`;

const fragmentSource = `
  precision mediump float;
  varying vec3 surface;
  varying vec3 direction;
  void main() {
    vec3 n = normalize(direction);
    vec3 eye = normalize(vec3(0., 0., 3.8) - surface);
    vec3 r = reflect(-eye, n);
    float strip = smoothstep(.12, .56, r.y) * (1. - smoothstep(.65, .84, r.y));
    float ceiling = smoothstep(.76, .98, r.y);
    float side = smoothstep(.72, .94, dot(r, normalize(vec3(-.85, -.32, .42))));
    float rim = pow(1. - max(dot(n, eye), 0.), 3.);
    float silver = .10 + .19 * (r.y * .5 + .5) + .62 * strip + .67 * ceiling + .72 * side + .37 * rim;
    gl_FragColor = vec4(vec3(silver * .99, silver * .99, silver + .009), 1.);
  }`;

function center(t) {
  const radius = .67 + .28 * Math.cos(3 * t);
  return [radius * Math.cos(2 * t), radius * Math.sin(2 * t), .41 * Math.sin(3 * t)];
}

function cross([a,b,c], [x,y,z]) {
  return [b*z-c*y, c*x-a*z, a*y-b*x];
}

function unit(v) {
  const length = Math.hypot(...v);
  return v.map(x => x / length);
}

function makeMesh() {
  const rings = 192, sides = 32;
  const vertices = [], indices = [];
  for (let i = 0; i < rings; i++) {
    const t = i * 2 * Math.PI / rings;
    const origin = center(t), ahead = center(t + .001), behind = center(t - .001);
    const tangent = unit(ahead.map((x, j) => x - behind[j]));
    const axis = unit(cross(tangent, [0,0,1]));
    const other = cross(tangent, axis);
    for (let j = 0; j < sides; j++) {
      const angle = j * 2 * Math.PI / sides;
      const n = axis.map((x,k) => x * Math.cos(angle) + other[k] * Math.sin(angle));
      vertices.push(...origin.map((x,k) => x + .20 * n[k]), ...n);
      const a = i*sides+j, b = ((i+1)%rings)*sides+j;
      const c = i*sides+(j+1)%sides, d = ((i+1)%rings)*sides+(j+1)%sides;
      indices.push(a,b,c,c,b,d);
    }
  }
  return {vertices: new Float32Array(vertices), indices: new Uint16Array(indices)};
}

export function createSculpture(canvas) {
  const gl = canvas.getContext("webgl", {alpha:true, antialias:true, powerPreference:"low-power"});
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const mesh = makeMesh();
  const vertices = gl.createBuffer(), indices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  for (const [name, offset] of [["position",0],["normal",12]]) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, offset);
  }
  const uniform = Object.fromEntries(["rotation","phase","pulse","aspect"].map(name => [name,gl.getUniformLocation(program,name)]));
  gl.enable(gl.DEPTH_TEST);
  return {
    draw(yaw, pitch, phase, pulse) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(uniform.aspect, canvas.width / canvas.height);
      gl.uniform2f(uniform.rotation, yaw, pitch);
      gl.uniform1f(uniform.phase, phase);
      gl.uniform1f(uniform.pulse, pulse);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteBuffer(vertices);
      gl.deleteBuffer(indices);
      gl.deleteProgram(program);
    }
  };
}
