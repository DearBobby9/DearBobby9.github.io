"use client";

import { useEffect, useRef } from "react";
import styles from "./PaperBackground.module.css";

/**
 * A quiet, ink-on-paper texture behind every page.
 *
 * The texture is still until the pointer moves; movement adds a little
 * energy that advances the field and then settles, so an idle page costs
 * nothing. It is strongest behind the introduction and recedes down the page.
 */

type Variant = "cycle" | "dots" | "contour" | "dither" | "off";
const PATTERNS = { dots: 0, contour: 1, dither: 2 } as const;
const DEFAULT_VARIANT: Variant = "cycle";

/** Automatic rotation: each texture holds, then dissolves into the next. */
const HOLD_SECONDS = 1.6;
const BLEND_SECONDS = 1.4;

const VERTEX = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 color;

uniform vec2 uSize;      // viewport, CSS px
uniform float uDpr;
uniform float uScroll;   // document scroll, CSS px
uniform vec2 uMouse;     // viewport, CSS px
uniform float uHover;    // 0..1 pointer presence
uniform float uEnergy;   // 0..1 recent movement
uniform float uTime;     // advances only with movement
uniform vec3 uInk;
uniform int uFrom;       // pattern shown before the dissolve
uniform int uTo;         // pattern taking over
uniform float uMix;      // 0..1 dissolve progress
uniform float uCycle;    // dissolve count, varies the boundary shape

vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * snoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s * 0.5 + 0.5;
}
float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}
float bayer4(vec2 c) {
  int x = int(mod(c.x, 4.0)), y = int(mod(c.y, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[y * 4 + x]) + 0.5) / 16.0;
}

float pattern(int mode, vec2 p, vec2 mouse) {
  if (mode == 0) {
    // Halftone dot matrix; a soft ripple spreads where the pointer moves.
    float S = 12.0;
    vec2 id = floor(p / S);
    vec2 f = fract(p / S) - 0.5;
    vec2 center = (id + 0.5) * S;
    float tone = fbm(center * 0.0016 + vec2(0.0, uTime * 0.18));
    float r = mix(0.0, 0.25, smoothstep(0.48, 0.9, tone));
    float d = distance(center, mouse);
    float lens = exp(-d * d / (2.0 * 110.0 * 110.0)) * uHover;
    float wave = sin(d * 0.055 - uTime * 7.0) * exp(-d / 240.0) * uEnergy;
    r += 0.11 * lens + 0.06 * wave;
    r = clamp(r, 0.0, 0.42);
    float aa = 1.0 / S;
    return (1.0 - smoothstep(r - aa, r + aa, length(f))) * 0.22;
  }
  if (mode == 1) {
    // Topographic contours; the pointer raises a small hill under the paper.
    float d = distance(p, mouse);
    float h = fbm(p * 0.00095 + vec2(uTime * 0.05, 0.0));
    h += 0.12 * exp(-d * d / (2.0 * 150.0 * 150.0)) * uHover;
    float v = h * 10.0;
    float w = fwidth(v);
    float line = 1.0 - clamp(abs(fract(v - 0.5) - 0.5) / w, 0.0, 1.0);
    float major = 1.0 - step(0.5, mod(floor(v + 0.5), 4.0));
    return line * mix(0.14, 0.24, major);
  }
  // Ordered dither; the pointer is a lamp that lifts ink off the paper.
  float B = 3.0;
  vec2 cell = floor(p / B);
  float shade = fbm(cell * B * 0.0012 + vec2(uTime * 0.04, 0.0));
  float d = distance((cell + 0.5) * B, mouse);
  float lamp = exp(-d * d / (2.0 * 220.0 * 220.0)) * uHover;
  float tone = smoothstep(0.35, 0.95, shade) * 0.36 - lamp * 0.3;
  return step(bayer4(cell), tone) * 0.16;
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr; // viewport, top-left
  vec2 p = vec2(frag.x, frag.y + uScroll);                                    // document
  vec2 mouse = vec2(uMouse.x, uMouse.y + uScroll);

  // Strongest behind the introduction, receding to a faint base.
  float strength = mix(0.4, 1.0, 1.0 - smoothstep(240.0, 1100.0, p.y));
  // Recede behind the reading column so text always sits on quiet paper.
  strength *= mix(0.28, 1.0, smoothstep(400.0, 600.0, abs(frag.x - uSize.x * 0.5)));
  // ...except around the pointer, where the texture surfaces like paper under a lamp.
  float near = distance(p, mouse);
  strength = max(strength, exp(-near * near / (2.0 * 170.0 * 170.0)) * uHover * 0.85);

  float a = pattern(uFrom, p, mouse);
  if (uMix > 0.0) {
    // The next texture seeps in along an organic front that travels down the screen.
    float front = mix(fbm(p * 0.0011 + vec2(13.7, uCycle * 5.1)), frag.y / uSize.y, 0.4);
    float reach = uMix * 1.3 - 0.15;
    float w = smoothstep(front - 0.09, front + 0.09, reach);
    a = mix(a, pattern(uTo, p, mouse), w);
  }

  a *= strength;
  float grain = hash(floor(p)) * 0.03;          // static paper tooth
  a = 1.0 - (1.0 - a) * (1.0 - grain);
  color = vec4(uInk * a, a);
}`;

function readInk(): [number, number, number] {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--portfolio-text").trim();
  const hex = value.startsWith("#") ? value.slice(1) : "1f1e1c";
  const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex.slice(0, 6);
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function readVariant(): Variant {
  const requested = new URLSearchParams(window.location.search).get("bg");
  if (requested && (requested in PATTERNS || requested === "cycle" || requested === "off")) return requested as Variant;
  return DEFAULT_VARIANT;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function PaperBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const variant = readVariant();
    if (variant === "off") return;

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uni = {
      size: u("uSize"), dpr: u("uDpr"), scroll: u("uScroll"), mouse: u("uMouse"),
      hover: u("uHover"), energy: u("uEnergy"), time: u("uTime"), ink: u("uInk"),
      from: u("uFrom"), to: u("uTo"), mix: u("uMix"), cycle: u("uCycle"),
    };

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cycling = variant === "cycle";
    const fixedPattern = variant === "cycle" ? PATTERNS.dots : PATTERNS[variant];
    const period = HOLD_SECONDS + BLEND_SECONDS;
    const startedAt = performance.now();
    /** Where the rotation stands: which patterns, how far the dissolve has gone. */
    const rotation = () => {
      if (!cycling || reduceMotion.matches) return { from: fixedPattern, to: fixedPattern, mix: 0, step: 0, blending: false, wait: Infinity };
      const t = (performance.now() - startedAt) / 1000;
      const step = Math.floor(t / period);
      const local = t - step * period;
      const blending = local > HOLD_SECONDS;
      const progress = blending ? (local - HOLD_SECONDS) / BLEND_SECONDS : 0;
      const mix = progress * progress * (3 - 2 * progress);
      return { from: step % 3, to: (step + 1) % 3, mix, step, blending, wait: blending ? 0 : HOLD_SECONDS - local };
    };
    const state = {
      width: 0, height: 0, dpr: 1,
      mouse: [-9999, -9999], target: [-9999, -9999],
      hover: 0, hoverTarget: 0, energy: 0, time: 0,
      ink: readInk(),
    };

    const resize = () => {
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.width = window.innerWidth;
      state.height = window.innerHeight;
      canvas.width = Math.round(state.width * state.dpr);
      canvas.height = Math.round(state.height * state.dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = () => {
      gl.uniform2f(uni.size, state.width, state.height);
      gl.uniform1f(uni.dpr, state.dpr);
      gl.uniform1f(uni.scroll, window.scrollY);
      gl.uniform2f(uni.mouse, state.mouse[0], state.mouse[1]);
      gl.uniform1f(uni.hover, state.hover);
      gl.uniform1f(uni.energy, state.energy);
      gl.uniform1f(uni.time, state.time);
      gl.uniform3f(uni.ink, ...state.ink);
      const r = rotation();
      gl.uniform1i(uni.from, r.from);
      gl.uniform1i(uni.to, r.to);
      gl.uniform1f(uni.mix, r.mix);
      gl.uniform1f(uni.cycle, r.step);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      const ease = 1 - Math.exp(-dt * 7);
      state.mouse[0] += (state.target[0] - state.mouse[0]) * ease;
      state.mouse[1] += (state.target[1] - state.mouse[1]) * ease;
      state.hover += (state.hoverTarget - state.hover) * (1 - Math.exp(-dt * 3));
      state.energy *= Math.exp(-dt * 1.6);
      const blending = rotation().blending;
      state.time += dt * (state.energy + (blending ? 0.12 : 0));
      draw();

      const settled =
        !blending &&
        state.energy < 0.002 &&
        Math.abs(state.hover - state.hoverTarget) < 0.002 &&
        Math.hypot(state.target[0] - state.mouse[0], state.target[1] - state.mouse[1]) < 0.5;
      frame = settled ? 0 : requestAnimationFrame(tick);
      if (settled) { last = 0; scheduleBlend(); }
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    // While a texture holds, nothing renders; a timer wakes the loop for the next dissolve.
    let blendTimer = 0;
    const scheduleBlend = () => {
      window.clearTimeout(blendTimer);
      const { wait } = rotation();
      if (Number.isFinite(wait)) blendTimer = window.setTimeout(wake, wait * 1000 + 16);
    };
    const redraw = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || reduceMotion.matches) return;
      const [x, y] = state.target;
      if (state.hoverTarget === 0) { state.mouse[0] = event.clientX; state.mouse[1] = event.clientY; }
      const speed = x < -999 ? 0 : Math.hypot(event.clientX - x, event.clientY - y);
      state.target[0] = event.clientX;
      state.target[1] = event.clientY;
      state.hoverTarget = 1;
      state.energy = Math.min(1, state.energy + speed / 900);
      wake();
    };
    const onPointerOut = (event: PointerEvent) => {
      if (event.relatedTarget === null) { state.hoverTarget = 0; wake(); }
    };
    const onResize = () => { resize(); redraw(); };
    const themeObserver = new MutationObserver(() => { state.ink = readInk(); redraw(); });

    resize();
    draw();
    scheduleBlend();
    canvas.dataset.ready = "true";
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerout", onPointerOut, { passive: true });
    window.addEventListener("scroll", redraw, { passive: true });
    window.addEventListener("resize", onResize);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(blendTimer);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("scroll", redraw);
      window.removeEventListener("resize", onResize);
      themeObserver.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}
