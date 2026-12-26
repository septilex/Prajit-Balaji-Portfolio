/**
 * A macOS "Genie" warp between an element and an origin (e.g. a button).
 *
 * The warp itself (each row's delay and easing, and the glow at the origin) is
 * the one in UI Layouts' Mac Genie Effect
 * (https://www.ui-layouts.com/components/mac-genie). That component draws one
 * canvas strip per pixel row of a small window; here the same row equations
 * move the rows of a WebGL mesh, so a full-size panel stays sharp and cheap.
 *
 * What surrounds the warp is built to avoid stalls:
 *
 * - The WebGL canvas covers only the box the animation passes through, not the
 *   whole viewport, has no MSAA, and is created, sized and given its texture
 *   ahead of time: resizing a full-screen canvas around every animation cost
 *   0.3–1s on an integrated GPU.
 * - The snapshot is uploaded when it changes, never during a click.
 * - Opening and closing are one timeline: reversing mid-way continues from the
 *   current frame instead of queueing behind the running animation.
 * - The real element and the canvas swap in the same frame, at the same pixel
 *   ratio, so there is no visible "settle" at either end.
 */

type Rect = { left: number; top: number; right: number; bottom: number; width: number; height: number };

export type GenieOptions = {
  /** Milliseconds for a full open or close. */
  duration?: number;
  /**
   * Margin, in px, that snapshots include around the element (e.g. for its
   * shadow). The warped picture covers the element's box grown by this much.
   */
  bleed?: number;
  /** Colour ("r, g, b") of the soft glow at the origin as the element lands in it. */
  glow?: string;
  /**
   * Called shortly after the element is fully open and visible, once the
   * hand-off frames have been painted (so work done here can't stall them).
   */
  onOpened?: () => void;
  /** Called when a close starts. */
  onCloseStart?: () => void;
  /** Called once the element is fully closed. */
  onClosed?: () => void;
};

const COLS = 20;
const ROWS = 80;
/** How long the farthest row waits before it narrows / travels (fraction of the timeline). */
const NARROW_DELAY = 0.65;
const TRAVEL_DELAY = 0.2;
/** Width of the collapsed element, as a fraction of the origin's width. */
const MOUTH = 0.5;
/** The glow at the origin: its radius in px, when it starts, and its peak opacity. */
const GLOW_RADIUS = 55;
const GLOW_START = 0.75;
const GLOW_PEAK = 0.3;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeInQuad = (t: number) => t * t;

function toRect(r: DOMRect): Rect {
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
}

/**
 * Fill `out` with mesh vertex positions for progress `t`
 * (0 = fully at `e`, the element; 1 = fully collapsed into `o`, the origin).
 *
 * Rows near the origin's height go first and the farthest go last, so the
 * element pours into the origin through a curved neck. Works for an origin
 * above, below or beside the element.
 */
function layoutMesh(t: number, e: Rect, o: Rect, out: Float32Array) {
  const cx = o.left + o.width / 2;
  const cy = o.top + o.height / 2;
  const mouth = (o.width * MOUTH) / 2;
  const toTop = Math.abs(e.top - cy);
  const toBottom = Math.abs(e.bottom - cy);
  const nearest = cy > e.top && cy < e.bottom ? 0 : Math.min(toTop, toBottom);
  const reach = Math.max(Math.max(toTop, toBottom) - nearest, 1);
  let k = 0;
  for (let r = 0; r <= ROWS; r++) {
    const y = lerp(e.top, e.bottom, r / ROWS);
    const far = (Math.abs(y - cy) - nearest) / reach;
    const wait = far * NARROW_DELAY;
    const narrow = easeInOutCubic(clamp((t - wait) / (1 - wait), 0, 1));
    const hold = far * TRAVEL_DELAY;
    const travel = easeInQuad(clamp((t - hold) / (1 - hold), 0, 1));
    const left = lerp(e.left, cx - mouth, narrow);
    const right = lerp(e.right, cx + mouth, narrow);
    const rowY = lerp(y, cy, travel);
    for (let c = 0; c <= COLS; c++) {
      out[k++] = lerp(left, right, c / COLS);
      out[k++] = rowY;
    }
  }
}

/** Fill `out` with the mesh laid flat over the glow's square around the origin. */
function layoutGlow(o: Rect, out: Float32Array) {
  const left = o.left + o.width / 2 - GLOW_RADIUS;
  const top = o.top + o.height / 2 - GLOW_RADIUS;
  let k = 0;
  for (let r = 0; r <= ROWS; r++) {
    for (let c = 0; c <= COLS; c++) {
      out[k++] = left + (c / COLS) * GLOW_RADIUS * 2;
      out[k++] = top + (r / ROWS) * GLOW_RADIUS * 2;
    }
  }
}

function glowImage(rgb: string) {
  const image = document.createElement("canvas");
  image.width = image.height = GLOW_RADIUS * 2;
  const ctx = image.getContext("2d")!;
  const g = ctx.createRadialGradient(GLOW_RADIUS, GLOW_RADIUS, 0, GLOW_RADIUS, GLOW_RADIUS, GLOW_RADIUS);
  g.addColorStop(0, `rgba(${rgb}, 1)`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, image.width, image.height);
  return image;
}

const VERT = `
attribute vec2 a_pos;
attribute vec2 a_uv;
uniform vec2 u_res;
varying vec2 v_uv;
void main() {
  vec2 clip = (a_pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_uv = a_uv;
}`;
const FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_tex;
uniform float u_alpha;
void main() {
  gl_FragColor = texture2D(u_tex, v_uv) * u_alpha;
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
  return s;
}

export class Genie {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGLRenderingContext;
  private readonly posBuf: WebGLBuffer;
  private readonly uRes: WebGLUniformLocation;
  private readonly uAlpha: WebGLUniformLocation;
  private readonly positions = new Float32Array((COLS + 1) * (ROWS + 1) * 2);
  private readonly snapshotTex: WebGLTexture;
  private readonly glowTex: WebGLTexture | null = null;
  private hasTexture = false;

  /** Timeline position: 0 = open (element shown), 1 = closed (at origin). */
  private t = 1;
  private goal = 1;
  private raf = 0;
  private last = 0;
  private box: Rect | null = null;
  private target: Rect | null = null;
  private origin: Rect | null = null;
  private destroyed = false;

  constructor(
    private readonly element: HTMLElement,
    private readonly getOrigin: () => Element | null,
    private readonly opts: GenieOptions = {}
  ) {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, {
      position: "fixed",
      left: "0",
      top: "0",
      pointerEvents: "none",
      zIndex: "2147483000",
      // Hidden with visibility, not display:none, so the browser keeps the
      // canvas's compositor layer between uses instead of rebuilding it.
      visibility: "hidden",
    });
    document.body.appendChild(canvas);
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) {
      canvas.remove();
      throw new Error("WebGL unavailable");
    }
    this.canvas = canvas;
    this.gl = gl;

    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "link");
    gl.useProgram(program);

    const uv = new Float32Array((COLS + 1) * (ROWS + 1) * 2);
    const idx = new Uint16Array(COLS * ROWS * 6);
    let k = 0;
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) { uv[k++] = c / COLS; uv[k++] = r / ROWS; }
    k = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * (COLS + 1) + c, j = i + COLS + 1;
        idx[k++] = i; idx[k++] = i + 1; idx[k++] = j + 1;
        idx[k++] = i; idx[k++] = j + 1; idx[k++] = j;
      }
    }
    const uvBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    const aUv = gl.getAttribLocation(program, "a_uv");
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    this.posBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.positions, gl.DYNAMIC_DRAW);
    const aPos = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

    const texture = () => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    if (opts.glow) {
      this.glowTex = texture();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glowImage(opts.glow));
    }
    this.snapshotTex = texture();

    this.uRes = gl.getUniformLocation(program, "u_res")!;
    this.uAlpha = gl.getUniformLocation(program, "u_alpha")!;
    gl.uniform1i(gl.getUniformLocation(program, "u_tex"), 0);

    // Hidden with opacity, not visibility: the browser keeps it painted on
    // its own layer, so revealing it at the end of an opening is a
    // compositor-only switch instead of painting the whole panel (and
    // decoding its images) on that frame, which stalled the hand-off.
    this.element.style.willChange = "opacity";
    this.hideElement();
    this.measure();
  }

  private hideElement() {
    this.element.style.opacity = "0";
    this.element.style.pointerEvents = "none";
  }

  private showElement() {
    this.element.style.opacity = "";
    this.element.style.pointerEvents = "";
  }

  /** True once a snapshot has been uploaded, i.e. the warp can play. */
  get ready() {
    return this.hasTexture;
  }

  /** Upload a new snapshot of the element. Call when its look changes. */
  setSnapshot(image: HTMLCanvasElement) {
    if (this.destroyed) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.snapshotTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    this.hasTexture = true;
    // Warm up now, while nothing is animating: size the canvas and draw one
    // invisible frame so the GPU actually receives the texture. Otherwise
    // that upload happened on the first frame of the next opening and
    // swallowed its first ~half second.
    if (!this.raf && this.t === 1 && this.measure()) {
      this.draw(0);
      gl.flush();
    }
  }

  /**
   * Measure the element and origin, and size the canvas to the box the
   * animation passes through. Cheap when nothing moved (no reallocation).
   */
  measure() {
    const o = this.getOrigin();
    if (!o) return false;
    const b = this.opts.bleed ?? 0;
    const r = this.element.getBoundingClientRect();
    // On whole device pixels and at the snapshot's own size, as the browser
    // paints the element: between pixels, the picture's text would blur.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const x = Math.round(r.left * dpr) / dpr - b, y = Math.round(r.top * dpr) / dpr - b;
    const ew = this.element.offsetWidth + 2 * b, eh = this.element.offsetHeight + 2 * b;
    const e: Rect = { left: x, top: y, right: x + ew, bottom: y + eh, width: ew, height: eh };
    const t = toRect(o.getBoundingClientRect());
    if (e.width < 1 || e.height < 1) return false;
    const pad = 2;
    const cx = t.left + t.width / 2, cy = t.top + t.height / 2;
    const glow = this.glowTex ? GLOW_RADIUS : 0;
    // Clipped to the viewport: nothing outside it can be seen.
    const left = Math.max(Math.floor(Math.min(e.left, t.left, cx - glow) - pad), 0);
    const top = Math.max(Math.floor(Math.min(e.top, t.top, cy - glow) - pad), 0);
    const right = Math.min(Math.ceil(Math.max(e.right, t.right, cx + glow) + pad), window.innerWidth);
    const bottom = Math.min(Math.ceil(Math.max(e.bottom, t.bottom, cy + glow) + pad), window.innerHeight);
    if (right <= left || bottom <= top) return false;
    const box = { left, top, right, bottom, width: right - left, height: bottom - top };
    const shift = (r: Rect): Rect => ({ ...r, left: r.left - left, right: r.right - left, top: r.top - top, bottom: r.bottom - top });
    this.target = shift(e);
    this.origin = shift(t);

    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const s = this.canvas.style;
    s.width = `${box.width}px`;
    s.height = `${box.height}px`;
    s.transform = `translate(${left}px, ${top}px)`;
    this.gl.viewport(0, 0, w, h);
    this.gl.uniform2f(this.uRes, box.width, box.height);
    this.box = box;
    return true;
  }

  open() { this.play(0); }
  close() { this.play(1); }

  private play(goal: number) {
    if (this.destroyed || goal === this.goal) return;
    const wasOpenAndIdle = goal === 1 && this.t === 0 && !this.raf;
    this.goal = goal;
    if (goal === 1) this.opts.onCloseStart?.();

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !this.hasTexture || !this.measure()) {
      // No warp possible (or wanted): switch straight to the end state.
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.t = goal;
      this.finish();
      return;
    }

    if (wasOpenAndIdle || (goal === 0 && this.t === 1 && !this.raf)) {
      // Starting from rest: draw the first frame now, so the canvas and the
      // element swap within the same frame.
      this.draw();
      this.canvas.style.visibility = "visible";
      this.hideElement();
    }
    if (!this.raf) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.step);
    }
  }

  private step = (now: number) => {
    const duration = this.opts.duration ?? 520;
    // The first frame advances by one ordinary frame (its timestamp can
    // predate the call that requested it, so it can't be measured). Later
    // gaps are capped so a slow frame slows the animation instead of making
    // it jump.
    const dt = this.last ? clamp(now - this.last, 0, 50) : 1000 / 60;
    this.last = now;
    const dir = Math.sign(this.goal - this.t);
    this.t = clamp(this.t + (dir * dt) / duration, 0, 1);
    this.draw();
    if (this.t === this.goal) {
      this.raf = 0;
      this.finish();
      return;
    }
    this.raf = requestAnimationFrame(this.step);
  };

  private finish() {
    if (this.goal === 0) {
      this.showElement();
      // Hide the canvas a frame later, after the element is on screen, and
      // let the caller's follow-up work wait until the hand-off is painted.
      requestAnimationFrame(() => {
        if (this.goal !== 0 || this.raf) return;
        this.canvas.style.visibility = "hidden";
        setTimeout(() => {
          if (this.goal === 0 && !this.raf && !this.destroyed) this.opts.onOpened?.();
        }, 150);
      });
    } else {
      this.hideElement();
      this.canvas.style.visibility = "hidden";
      this.opts.onClosed?.();
    }
  }

  /** Draw the current frame; `alpha` overrides the opacity (for warm-up). */
  private draw(alpha?: number) {
    if (!this.target || !this.origin) return;
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT);
    layoutMesh(this.t, this.target, this.origin, this.positions);
    this.drawMesh(this.snapshotTex, alpha ?? 1);
    if (this.glowTex && this.t > GLOW_START) {
      layoutGlow(this.origin, this.positions);
      // Swells and dies away, so it never pops in or out.
      const swell = Math.sin((Math.PI * (this.t - GLOW_START)) / (1 - GLOW_START));
      this.drawMesh(this.glowTex, alpha ?? swell * GLOW_PEAK);
    }
  }

  private drawMesh(texture: WebGLTexture, alpha: number) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.positions);
    gl.uniform1f(this.uAlpha, alpha);
    gl.drawElements(gl.TRIANGLES, COLS * ROWS * 6, gl.UNSIGNED_SHORT, 0);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.canvas.remove();
    this.showElement();
    this.element.style.willChange = "";
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
