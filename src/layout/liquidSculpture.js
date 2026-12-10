// A closed tube around a trefoil curve, lit by three virtual studio softboxes.
const vertexSource = `
  attribute vec2 angles;
  uniform vec2 rotation;
  uniform mediump float phase;
  uniform float twist;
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
    // Let lobes travel around the closed curve while the tube gently expands.
    float t = angles.x;
    float breath = sin(phase * .58);
    float lobe = 3. * t - phase * .27;
    float amplitude = .26 + .045 * breath;
    float radius = .66 + amplitude * cos(lobe);
    vec3 radial = vec3(cos(2. * t), sin(2. * t), 0.);
    vec3 around = vec3(-radial.y, radial.x, 0.);
    vec3 up = vec3(0., 0., 1.);
    vec3 center = radius * radial + .41 * sin(lobe) * up;
    vec3 tangent = normalize(-3. * amplitude * sin(lobe) * radial
                           + 2. * radius * around + 1.23 * cos(lobe) * up);
    vec3 sideways = normalize(cross(tangent, up));
    vec3 normal = sideways * cos(angles.y) + cross(tangent, sideways) * sin(angles.y);
    float thickness = .21 + .02 * breath + (.037 + pulse * .045) * sin(2. * t - phase * .75);
    vec3 position = center + normal * thickness;
    float torsion = twist + .38 * sin(phase * .23);
    mat3 roll = turnY(torsion * position.y);
    mat3 model = turnX(rotation.y) * turnY(rotation.x);
    surface = model * roll * position;
    normal.y -= torsion * (position.z * normal.x - position.x * normal.z);
    direction = model * roll * normal;
    float depth = 3.8 - surface.z;
    gl_Position = vec4(surface.x * 2.95 / aspect, surface.y * 2.95, -surface.z, depth);
  }`;

const fragmentSource = `
  precision mediump float;
  uniform mediump float phase;
  varying vec3 surface;
  varying vec3 direction;
  void main() {
    vec3 n = normalize(direction);
    vec3 eye = normalize(vec3(0., 0., 3.8) - surface);
    vec3 r = reflect(-eye, n);
    float sweep = r.y + .15 * sin(2.3 * r.x + .34 * phase);
    float strip = smoothstep(.05, .52, sweep) * (1. - smoothstep(.59, .89, sweep));
    float ceiling = smoothstep(.76, .98, r.y);
    float side = smoothstep(.72, .94, dot(r, normalize(vec3(-.85, -.32, .42))));
    float rim = pow(1. - max(dot(n, eye), 0.), 3.);
    float silver = .13 + .17 * (r.y * .5 + .5) + .62 * strip + .67 * ceiling + .62 * side + .34 * rim;
    gl_FragColor = vec4(vec3(silver * .99, silver * .99, silver + .009), 1.);
  }`;

function makeMesh() {
  const rings = 192, sides = 32;
  const vertices = [], indices = [];
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      vertices.push(i * 2 * Math.PI / rings, j * 2 * Math.PI / sides);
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
  const angles = gl.getAttribLocation(program, "angles");
  gl.enableVertexAttribArray(angles);
  gl.vertexAttribPointer(angles, 2, gl.FLOAT, false, 0, 0);
  const uniform = Object.fromEntries(["rotation","phase","pulse","aspect","twist"].map(name => [name,gl.getUniformLocation(program,name)]));
  gl.enable(gl.DEPTH_TEST);
  return {
    draw(yaw, pitch, phase, pulse, twist) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(uniform.aspect, canvas.width / canvas.height);
      gl.uniform2f(uniform.rotation, yaw, pitch);
      gl.uniform1f(uniform.phase, phase);
      gl.uniform1f(uniform.twist, twist);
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
