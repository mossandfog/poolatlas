"use client"

import { useEffect, useRef, useState } from "react"
import { Droplet } from "lucide-react"

// Tap a pool's cover photo and the water ripples. The canvas appears on the first tap, redraws the
// photo with the ripples bending it, and leaves again once the water settles, so it costs nothing
// until someone plays. The title steps aside while the water moves. Ripples follow the water: they bend blue-green pixels a lot and walls barely.
const MAX = 12
const LIFE = 4 // seconds

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"
const FRAG = `precision highp float;
uniform sampler2D t;uniform vec2 res,off,scale;uniform vec4 d[${MAX}];uniform float px;
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/px;
  vec2 o=vec2(0.);float light=0.;
  for(int i=0;i<${MAX};i++){
    vec4 q=d[i];if(q.w<=0.)continue;
    vec2 v=p-q.xy;float near=smoothstep(-110.,-10.,v.y);v.y*=2.3;
    float r=length(v)+.001,front=q.z*270.,b=r-front;
    // A train of rings behind the front, flattened like water seen from the deck, and little above the tap (that's usually sky)
    float w=sin(b*.11)*smoothstep(12.,-14.,b)*exp(b*.011)*exp(-q.z*.75)*near*q.w/(1.+r*.0016);
    o+=vec2(v.x,v.y*.45)/r*w;light+=w;
  }
  vec3 c=texture2D(t,(p-off)/scale).rgb;
  float lum=max(c.r,max(c.g,c.b));
  float water=mix(.12,1.,smoothstep(.02,.16,(max(c.b,c.g)-c.r)/(lum+.08)));
  vec3 k=texture2D(t,clamp((p+o*30.*water-off)/scale,0.,1.)).rgb;
  gl_FragColor=vec4(k+light*.3*water,1.);
}`

export function Splash() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drop = useRef<(x: number, y: number, power?: number) => void>(() => {})
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = canvas.current
    const box = el?.parentElement
    const img = box?.querySelector<HTMLImageElement>("img[data-pool-cover]")
    if (!el || !box || !img || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.WebGLRenderingContext) return
    setReady(true)

    let gl: WebGLRenderingContext | null = null
    let u: Record<string, WebGLUniformLocation | null> = {}
    let drops: { x: number; y: number; at: number; power: number }[] = []
    let frame = 0
    let loaded = ""
    let last = { x: 0, y: 0 }
    let tapped = 0

    const setup = () => {
      gl = el.getContext("webgl", { antialias: false, premultipliedAlpha: false })
      if (!gl) return false
      const prog = gl.createProgram()!
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
        const s = gl.createShader(type)!
        gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s)
      }
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false }
      gl.useProgram(prog)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const p = gl.getAttribLocation(prog, "p")
      gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
      u = Object.fromEntries(["res", "off", "scale", "d", "px"].map((n) => [n, gl!.getUniformLocation(prog, n)]))
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
      return true
    }

    const draw = (now: number) => {
      drops = drops.filter((d) => (now - d.at) / 1000 < LIFE)
      if (!gl || !drops.length) { frame = 0; el.style.visibility = "hidden"; delete box.dataset.splash; return }
      const w = box.clientWidth, h = box.clientHeight, px = Math.min(devicePixelRatio || 1, 1.5)
      if (el.width !== Math.round(w * px) || el.height !== Math.round(h * px)) { el.width = Math.round(w * px); el.height = Math.round(h * px) }
      if (loaded !== img.currentSrc) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); loaded = img.currentSrc }
      gl.viewport(0, 0, el.width, el.height)
      // Same crop as object-cover, centered
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight)
      gl.uniform2f(u.res, el.width, el.height)
      gl.uniform1f(u.px, px)
      gl.uniform2f(u.scale, img.naturalWidth * s, img.naturalHeight * s)
      gl.uniform2f(u.off, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2)
      const data = new Float32Array(MAX * 4)
      drops.slice(-MAX).forEach((d, i) => data.set([d.x, d.y, Math.max(0, now - d.at) / 1000, now < d.at ? 0 : d.power], i * 4))
      gl.uniform4fv(u.d, data)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      el.style.visibility = "visible"
      frame = requestAnimationFrame(draw)
    }

    drop.current = (x, y, power = 1) => {
      if (!img.complete || !img.naturalWidth || (!gl && !setup())) return
      drops.push({ x, y, at: performance.now(), power })
      box.dataset.splash = ""
      if (!frame) frame = requestAnimationFrame(draw)
    }

    const at = (e: MouseEvent) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest("a, button")) return
      last = at(e)
      tapped = performance.now()
      drop.current(last.x, last.y)
    }
    // Once the water is moving, trailing a mouse through it leaves a small wake
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !frame || performance.now() - tapped > 5000) return
      const p = at(e)
      if (Math.hypot(p.x - last.x, p.y - last.y) < 70) return
      last = p
      drop.current(p.x, p.y, 0.35)
    }
    box.addEventListener("click", onClick)
    box.addEventListener("pointermove", onMove)
    return () => {
      box.removeEventListener("click", onClick)
      box.removeEventListener("pointermove", onMove)
      cancelAnimationFrame(frame)
      gl?.getExtension("WEBGL_lose_context")?.loseContext()
    }
  }, [])

  const splash = () => {
    const box = canvas.current?.parentElement
    if (!box) return
    const w = box.clientWidth, h = box.clientHeight
    ;[[0.5, 0.5, 1.1], [0.27, 0.62, 0.8], [0.74, 0.58, 0.8]].forEach(([x, y, p], i) => setTimeout(() => drop.current(w * x, h * y, p), i * 170))
  }

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" style={{ visibility: "hidden" }} />
      {ready ? (
        <button type="button" onClick={splash} className="absolute left-1/2 top-6 z-10 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-background/80 px-4 py-2 text-sm font-medium text-foreground backdrop-blur-sm transition-colors hover:bg-background max-sm:left-4 max-sm:top-[4.25rem] max-sm:translate-x-0">
          <Droplet className="h-4 w-4" />Make a splash
        </button>
      ) : null}
    </>
  )
}
