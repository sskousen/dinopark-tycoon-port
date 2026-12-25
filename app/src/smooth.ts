/**
 * Optional smoothing: draws the finished 320x200 frame at four times the size and replaces the
 * stair-steps of diagonal edges with straight lines. The edge rules follow the well-known xBR
 * method (Hyllian): each corner of a pixel is compared along both diagonals, and is cut off
 * with the neighbour's colour at 45, 30 or 60 degrees. Runs in a WebGL2 fragment shader.
 * Speckled ground would turn into squiggles, so the alpha channel carries how busy the picture is
 * around each pixel: the share of neighbouring pairs with different colours in a 7x7 square.
 */
const SCALE = 4, W = 320, H = 200;
const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID & 1) * 4 - 1, (gl_VertexID >> 1) * 4 - 1), 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp int;
uniform highp sampler2D img; out vec4 result;
ivec2 cell; ivec2 rx; ivec2 ry;
vec3 at(int x, int y) { return texelFetch(img, clamp(cell + rx * x + ry * y, ivec2(0), ivec2(${W - 1}, ${H - 1})), 0).rgb; }
float d(vec3 a, vec3 b) { vec3 c = a - b; float y = dot(c, vec3(.299, .587, .114)); return 48. * abs(y) + 7. * abs(c.b - y) * .565 + 6. * abs(c.r - y) * .713; }
bool same(vec3 a, vec3 b) { return d(a, b) < 6.; }
float cover(float v) { return smoothstep(-.18, .18, v); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, ${H * SCALE}. - gl_FragCoord.y) / ${SCALE}.; cell = ivec2(p); vec2 f = fract(p) - .5;
  rx = ivec2(1, 0); ry = ivec2(0, 1); vec3 E = at(0, 0), col = E;
  float calm = 1. - smoothstep(.42, .58, texelFetch(img, cell, 0).a); // faint edges in speckled areas stay as they are
  for (int k = 0; k < 4; k++) {
    // look at the corner toward (+x, +y) of the turned pixel
    vec2 q = vec2(dot(f, vec2(rx)), dot(f, vec2(ry))) + .5;
    if (q.x + q.y > .8) {
      vec3 F = at(1, 0), H_ = at(0, 1);
      if (E != F && E != H_) {
        vec3 B = at(0, -1), C = at(1, -1), D = at(-1, 0), G = at(-1, 1), I = at(1, 1), F4 = at(2, 0), I4 = at(2, 1), H5 = at(0, 2), I5 = at(1, 2);
        float across = d(E, C) + d(E, G) + d(I, H5) + d(I, F4) + 4. * d(H_, F), along = d(H_, D) + d(H_, I5) + d(F, I4) + d(F, B) + 4. * d(E, I);
        bool shape = !same(F, B) && !same(F, C) || !same(H_, D) && !same(H_, G) || same(E, I) && (!same(F, F4) && !same(F, I4) || !same(H_, H5) && !same(H_, I5)) || same(E, G) || same(E, C);
        if (across < along && shape) {
          float fg = d(F, G), hc = d(H_, C), c = cover(q.x + q.y - 1.5);
          if (2. * fg <= hc && E != G && D != G) c = max(c, cover(q.y + .5 * q.x - 1.));
          if (2. * hc <= fg && E != C && B != C) c = max(c, cover(q.x + .5 * q.y - 1.));
          vec3 n = d(E, F) <= d(E, H_) ? F : H_; col = mix(col, n, c * max(calm, smoothstep(9., 15., d(E, n))));
        }
      }
    }
    ivec2 t = rx; rx = ry; ry = -t;
  }
  result = vec4(col, 1.);
}`;
const R = 3, sums = new Uint16Array((W + 1) * (H + 1)), tagged = new Uint32Array(W * H), bytes = new Uint8Array(tagged.buffer);
export function tagBusy(rgba: Uint8ClampedArray): Uint8Array {
  const px = new Uint32Array(rgba.buffer, rgba.byteOffset, W * H), S = W + 1;
  // running sums wrap at 65536, which cancels out in the differences below
  for (let y = 0, i = 0; y < H; y++) for (let x = 0, row = 0; x < W; x++, i++) { if (x + 1 < W && px[i] !== px[i + 1]) row++; if (y + 1 < H && px[i] !== px[i + W]) row++; sums[(y + 1) * S + x + 1] = sums[y * S + x + 1] + row; }
  tagged.set(px);
  for (let y = 0, i = 0; y < H; y++) { const a = Math.max(0, y - R) * S, b = Math.min(H, y + R + 1) * S; for (let x = 0; x < W; x++, i++) { const l = Math.max(0, x - R), r = Math.min(W, x + R + 1); bytes[i * 4 + 3] = (sums[b + r] - sums[a + r] - sums[b + l] + sums[a + l] & 0xffff) * 255 / (2 * (r - l) * (b - a) / S); } }
  return bytes;
}
export class Smoother {
  readonly ok: boolean; on = false; private gl: WebGL2RenderingContext | null; private last: Uint8ClampedArray | null = null;
  constructor(private canvas: HTMLCanvasElement) {
    canvas.width = W * SCALE; canvas.height = H * SCALE; this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); this.ok = this.build();
    // the system may take the graphics chip away, for example while the app is in the background
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.hidden = true; });
    canvas.addEventListener('webglcontextrestored', () => { if (this.build()) this.set(this.on); });
  }
  private build() {
    const gl = this.gl; if (!gl) return false; const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('smoothing is not available:', gl.getShaderInfoLog(s)); return false; } gl.attachShader(prog, s); }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('smoothing is not available:', gl.getProgramInfoLog(prog)); return false; }
    gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    gl.viewport(0, 0, W * SCALE, H * SCALE); return true;
  }
  /** returns whether smoothing is now on */
  set(on: boolean) { this.on = on && this.ok; this.canvas.hidden = !this.on; if (this.on && this.last) this.show(this.last); return this.on; }
  show(rgba: Uint8ClampedArray) {
    this.last = rgba; const gl = this.gl; if (!this.on || !gl || gl.isContextLost()) return;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, tagBusy(rgba)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
