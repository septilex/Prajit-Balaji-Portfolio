/**
 * A macOS "Genie" warp between an element and an origin (e.g. a button).
 *
 * The funnel geometry is adapted from genie-web (MIT,
 * https://github.com/jazzychad/MeshWarpEffect via genie-web). What differs is
 * everything around it, which is where that library lagged:
 *
 * - The WebGL canvas covers only the box the animation passes through, not the
 *   whole viewport, has no MSAA, and is created, sized and given its texture
 *   ahead of time. genie-web resized a full-screen, antialiased canvas from
 *   1×1 at the start of every animation and back to 1×1 at the end; on an
 *   integrated GPU each of those cost 0.3–1s.
 * - The snapshot is uploaded when it changes, never during a click.
 * - Opening and closing are one timeline: reversing mid-way continues from the
 *   current frame instead of queueing behind the running animation.
 * - The real element and the canvas swap in the same frame, at the same pixel
 *   ratio, so there is no visible "settle" at either end.
 */

type Rect = { left: number; top: number; right: number; bottom: number; width: number; height: number };
type Side = "top" | "right" | "bottom" | "left";

export type GenieOptions = {
  /** Milliseconds for a full open or close. */
  duration?: number;
  /**
   * Margin, in px, that snapshots include around the element (e.g. for its
   * shadow). The warped picture covers the element's box grown by this much.
   */
  bleed?: number;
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
const ROWS = 48;
/** When the funnel mouth finishes pinching (fraction of the timeline). */
const SLIDE_END = 0.5;
/** When the body starts sliding toward the origin. */
const TRANSLATE_START = 0.38;
/** When the mesh starts fading out near the origin. */
const FADE_START = 0.88;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const curve = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function toRect(r: DOMRect): Rect {
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
}

/** The side of `target` that faces `origin`. */
function facingSide(target: Rect, origin: Rect): Side {
  const dx = origin.left + origin.width / 2 - (target.left + target.width / 2);
  const dy = origin.top + origin.height / 2 - (target.top + target.height / 2);
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
}

/**
 * Fill `out` with mesh vertex positions for progress `p`
 * (0 = fully at `e`, the element; 1 = fully collapsed into `t`, the origin).
 */
function layoutMesh(p: number, e: Rect, t: Rect, out: Float32Array, side: Side) {
  const pinch = clamp(p / SLIDE_END, 0, 1);
  const slide = clamp((p - TRANSLATE_START) / (1 - TRANSLATE_START), 0, 1);
  let k = 0;

  if (side === "top" || side === "bottom") {
    const toTop = side === "top";
    let a: number, b: number;
    if (toTop) {
      const d = t.bottom - e.bottom;
      a = Math.max(e.top + slide * d, t.top);
      b = e.bottom + slide * d;
    } else {
      const d = t.top - e.top;
      a = e.top + slide * d;
      b = Math.min(e.bottom + slide * d, t.bottom);
    }
    const left = lerp(e.left, t.left, pinch);
    const right = lerp(e.right, t.right, pinch);
    const span = Math.max(toTop ? e.bottom - t.bottom : t.top - e.top, 1);
    const wall = (y: number, from: number, to: number) =>
      toTop
        ? y >= e.bottom ? from : y <= t.bottom ? to : lerp(from, to, curve((e.bottom - y) / span))
        : y <= e.top ? from : y >= t.top ? to : lerp(from, to, curve((y - e.top) / span));
    for (let r = 0; r <= ROWS; r++) {
      const y = lerp(a, b, r / ROWS);
      const x0 = wall(y, e.left, left);
      const x1 = wall(y, e.right, right);
      for (let c = 0; c <= COLS; c++) {
        out[k++] = lerp(x0, x1, c / COLS);
        out[k++] = y;
      }
    }
    return;
  }

  const toLeft = side === "left";
  let a: number, b: number;
  if (toLeft) {
    const d = t.right - e.right;
    a = Math.max(e.left + slide * d, t.left);
    b = e.right + slide * d;
  } else {
    const d = t.left - e.left;
    a = e.left + slide * d;
    b = Math.min(e.right + slide * d, t.right);
  }
  const top = lerp(e.top, t.top, pinch);
  const bottom = lerp(e.bottom, t.bottom, pinch);
  const span = Math.max(toLeft ? e.right - t.right : t.left - e.left, 1);
  const wall = (x: number, from: number, to: number) =>
    toLeft
      ? x >= e.right ? from : x <= t.right ? to : lerp(from, to, curve((e.right - x) / span))
      : x <= e.left ? from : x >= t.left ? to : lerp(from, to, curve((x - e.left) / span));
  for (let r = 0; r <= ROWS; r++) {
    for (let c = 0; c <= COLS; c++) {
      const x = lerp(a, b, c / COLS);
      const y0 = wall(x, e.top, top);
      const y1 = wall(x, e.bottom, bottom);
      out[k++] = x;
      out[k++] = lerp(y0, y1, r / ROWS);
    }
  }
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
  private hasTexture = false;

  /** Timeline position: 0 = open (element shown), 1 = closed (at origin). */
  private t = 1;
  private goal = 1;
  private raf = 0;
  private last = 0;
  private box: Rect | null = null;
  private target: Rect | null = null;
  private origin: Rect | null = null;
  private side: Side = "top";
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

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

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
    const e: Rect = {
      left: r.left - b, top: r.top - b, right: r.right + b, bottom: r.bottom + b,
      width: r.width + 2 * b, height: r.height + 2 * b,
    };
    const t = toRect(o.getBoundingClientRect());
    if (e.width < 1 || e.height < 1) return false;
    const pad = 2;
    const left = Math.floor(Math.min(e.left, t.left) - pad);
    const top = Math.floor(Math.min(e.top, t.top) - pad);
    const right = Math.ceil(Math.max(e.right, t.right) + pad);
    const bottom = Math.ceil(Math.max(e.bottom, t.bottom) + pad);
    const box = { left, top, right, bottom, width: right - left, height: bottom - top };
    const shift = (r: Rect): Rect => ({ ...r, left: r.left - left, right: r.right - left, top: r.top - top, bottom: r.bottom - top });
    this.target = shift(e);
    this.origin = shift(t);
    this.side = facingSide(e, t);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
    // Mostly quadratic: an opening (t: 1 → 0) leaves the origin briskly and
    // eases into place; a closing (0 → 1) starts gently and speeds into the
    // origin, like macOS. Not flat at t = 1, so the opening shows at once.
    const p = 0.35 * this.t + 0.65 * this.t * this.t;
    layoutMesh(p, this.target, this.origin, this.positions, this.side);
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.positions);
    gl.uniform1f(this.uAlpha, alpha ?? (p < FADE_START ? 1 : 1 - (p - FADE_START) / (1 - FADE_START)));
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
