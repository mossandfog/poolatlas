// The Pool Atlas pool: a real sheet of water in the browser. A small wave simulation runs on the graphics
// chip and the picture is drawn through it: tiled floor, anything painted on the floor, light, reflections.
// Used by the homepage pool and the deep end in the footer (components/water/*).
// Needs WebGL2 with half-float targets. Without them start() returns null and the plain page underneath stays.

export type Light = "day" | "sunset" | "night" | "deep"

export interface Water {
  drop: (x: number, y: number, radius?: number, power?: number) => void
  stroke: (x0: number, y0: number, x1: number, y1: number, power?: number) => void
  setLight: (l: Light) => void
  /** Something afloat, for its shadow on the floor: center, radius, tube width. Radius 0 clears it */
  setFloat: (x: number, y: number, r: number, tube: number) => void
  repaint: () => void
  stop: () => void
}

export interface Edge { side: 1 | -1; base: number; amp: number; freq: number; phase: number }
/** Where the pool's edge runs at x. side 1: water above it (homepage). side -1: water below it (footer) */
export const edgeAt = (e: Edge, x: number, w: number, h: number) =>
  (e.side > 0 ? h - e.base : e.base) + e.amp * Math.sin((x / w) * e.freq + e.phase)

const VERT = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`

const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;
uniform vec2 size;uniform vec4 edge;uniform float side;
// Distance in px to the pool's edge: positive in the water
float pool(vec2 q){float a=q.x/size.x*edge.z+edge.w;float y=(side>0.?size.y-edge.x:edge.x)+edge.y*sin(a);
  float s=edge.y*cos(a)*edge.z/size.x;return (y-q.y)*side/sqrt(1.+s*s);}
`

// h in x, speed in y. Waves bounce off the pool's own wall
const SIM = HEAD + `uniform sampler2D s;uniform vec2 cells;uniform vec4 d[8];uniform float r[8];uniform int n;out vec4 o;
float at(ivec2 c,float self){ivec2 m=ivec2(cells)-1;if(c.x<0||c.y<0||c.x>m.x||c.y>m.y)return self;
  if(pool((vec2(c)+.5)/cells*size)<0.)return self;return texelFetch(s,c,0).x;}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec2 q=(vec2(c)+.5)/cells*size;vec2 v=texelFetch(s,c,0).xy;
  float avg=(at(c+ivec2(1,0),v.x)+at(c-ivec2(1,0),v.x)+at(c+ivec2(0,1),v.x)+at(c-ivec2(0,1),v.x))*.25;
  v.y=(v.y+(avg-v.x)*1.1)*.989;v.x=(v.x+v.y)*.9992;
  for(int i=0;i<8;i++){if(i>=n)break;vec2 a=d[i].xy,b=d[i].zw,ab=b-a;float t=clamp(dot(q-a,ab)/max(dot(ab,ab),1e-4),0.,1.);
    float e=length(q-a-ab*t)/abs(r[i]);v.x-=exp(-e*e)*.2*sign(r[i])*min(1.,abs(r[i])/26.);}
  if(pool(q)<0.)v=vec2(0.);o=vec4(v,0.,1.);}`

const DRAW = HEAD + `uniform sampler2D s,paint;uniform vec2 cells;uniform float px,t,unit;uniform vec4 look,ring;out vec4 o; // look: day, sunset, night, deep
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec2 hash2(vec2 p){float n=hash(p);return vec2(n,hash(p+n*7.13+1.7));}
// Light through moving water gathers along the seams between slow, drifting cells
float net(vec2 p,float t){p+=.34*vec2(sin(p.y*1.7+t*.9),cos(p.x*1.5-t*.8))+.15*vec2(sin(p.y*4.3-t*1.3+p.x),cos(p.x*3.9+t*1.1-p.y))+.06*vec2(sin(p.y*9.1+t*1.7),cos(p.x*8.3-t*1.9));
  vec2 g=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=vec2(x,y),h=hash2(g+c);vec2 r=c+.5+.42*sin(t+6.283*h)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
  float e=sqrt(b)-sqrt(a);return (exp(-e*13.)+.32*exp(-e*3.4))*(.55+.75*smoothstep(-.9,.9,sin(p.x*.83+t*.6)*cos(p.y*.71-t*.5)));}
float H(vec2 q){return texture(s,q/size).x;}
void main(){
  vec2 q=vec2(gl_FragCoord.x,size.y*px-gl_FragCoord.y)/px;
  float sd=pool(q);
  float lip=clamp(sd+13.,0.,1.); // coping
  if(lip<=0.){o=vec4(0.);return;}
  vec2 e=size/cells;
  float hc=H(q);vec2 g=vec2(H(q+vec2(e.x,0.))-H(q-vec2(e.x,0.)),H(q+vec2(0.,e.y))-H(q-vec2(0.,e.y)));
  float lap=H(q+vec2(e.x,0.))+H(q-vec2(e.x,0.))+H(q+vec2(0.,e.y))+H(q-vec2(0.,e.y))-4.*hc;
  // A light breeze, so the water is never quite still
  vec2 b=vec2(cos(q.x*.021+q.y*.013+t*1.1)+.7*cos(q.x*.011-q.y*.031-t*.8),cos(q.y*.024-q.x*.009+t*.9)+.7*sin(q.x*.017+q.y*.019+t*1.3));
  vec2 n=g*7.5+b*.045;
  vec2 f=q-n*unit*.62;                       // where the eye lands on the floor
  float deep=smoothstep(0.,1.,clamp((side>0.?1.-q.y/size.y:q.y/size.y)*.75+.25*q.x/size.x,0.,1.));
  // Floor
  float T=unit;vec2 id=floor(f/T),uv=fract(f/T);
  float grout=smoothstep(0.,1.6/T,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  float v=hash(id);
  vec3 day=mix(vec3(.34,.85,.87),vec3(.05,.60,.77),deep),dusk=mix(mix(vec3(.30,.74,.76),vec3(.80,.70,.74),smoothstep(.12,.55,deep)),vec3(1.,.585,.50),smoothstep(.45,1.,deep)),night=mix(vec3(.02,.20,.30),vec3(.01,.09,.19),deep),abyss=mix(vec3(.03,.36,.47),vec3(.012,.085,.17),smoothstep(0.,.55,q.y/size.y));
  vec3 base=day*look.x+dusk*look.y+night*look.z+abyss*look.w;
  float lit=look.x+look.y*.75+look.z*.35+look.w*.3;
  vec3 c=base*(.955+.09*v);c=mix(c+.075*lit,c,grout);
  // Lamps in the wall, for after dark
  float lamp=0.;
  for(int i=0;i<3;i++){float X=size.x*(.17+.33*float(i));vec2 w=vec2(X,(size.y-edge.x)+edge.y*sin(X/size.x*edge.z+edge.w)-6.);vec2 k=f-w;float L=length(k*vec2(1.,.72));lamp+=(exp(-L/(size.y*.36))*.72+exp(-L/30.)*.6)*clamp(size.x/1100.,.42,1.);}
  c+=vec3(.10,.62,.66)*lamp*look.z;
  // Paint on the floor
  vec4 P=texture(paint,clamp(f/size,0.,1.));
  vec3 ink=vec3(.008,.09,.235)*(look.x+look.y*.8)+vec3(.80,.97,.95)*(look.z)+vec3(.55,.93,.93)*look.w;
  float wear=mix(.80,1.,grout)*(.93+.07*v);
  c=mix(c,ink*(look.z>.5||look.w>.5?.8+.35*lamp:1.),P.a*wear*(look.w>.5?.5:.94));
  // Light
  float ca=net(f/(unit*5.6)+b*.05+g*1.4,t*.55)*.62+net(f.yx/(unit*8.7)+3.7,t*.4)*.5;
  float focus=clamp(-lap*7.,-.35,1.3);
  vec3 sun=vec3(1.,.93,.86)*look.x+vec3(1.,.76,.52)*look.y+vec3(.45,.95,1.)*look.z*(.25+lamp)+vec3(.35,.85,.95)*look.w*(1.-.85*smoothstep(0.,.8,q.y/size.y));
  c+=sun*(ca*(.40-.24*P.a)+focus*.38)*(look.x*.95+look.y*.62+look.z*.5+look.w*.42);
  // Whatever floats leaves a shadow
  if(ring.z>0.){vec2 k=f-ring.xy-vec2(-26.,34.);float d=abs(length(k)-ring.z)-ring.w;c*=1.-.34*(1.-smoothstep(-5.,9.,d))*(look.x+look.y+look.z*.4);}
  // Wall and waterline
  float wall=1.-smoothstep(0.,16.,sd-n.y*3.);c=mix(c,c*vec3(.60,.76,.82),wall*.85);
  c*=1.-.30*exp(-max(sd,0.)/34.)*(1.-look.z);
  // Sky on the surface
  vec3 N=normalize(vec3(-n*1.15,1.));
  float glint=pow(max(dot(N,normalize(vec3(-.36,.42,1.))),0.),340.);
  vec3 sky=vec3(.80,.94,1.)*look.x+mix(vec3(1.,.86,.66),vec3(1.,.72,.62),q.x/size.x)*look.y+vec3(.10,.16,.34)*look.z+vec3(.02,.1,.2)*look.w;
  float slope=clamp(.5+n.y*.9-n.x*.5,0.,1.);
  c=mix(c,sky,slope*slope*(look.x*.20+look.y*.44+look.z*.10+look.w*.08));
  c+=(vec3(1.)*look.x+vec3(1.,.82,.6)*look.y+vec3(.7,.85,1.)*look.z*.5)*glint*.5;
  // Coping: pale stone, one slab at a time
  float slab=smoothstep(0.,.02,abs(fract(q.x/86.)-.5)*2.);slab=min(1.,abs(fract(q.x/86.)-.5)*86./1.1);
  vec3 stone=vec3(.965,.955,.925)*(.93+.07*hash(vec2(floor(q.x/86.+.5),2.)))*mix(.86,1.,slab);
  stone*=look.x+look.y*vec3(1.,.93,.87)+look.z*vec3(.42,.52,.62)+look.w*vec3(.80,.90,.93);
  c=mix(c,stone,1.-smoothstep(-.6,.6,sd));
  c+=(hash(q+t)-.5)*.012;
  o=vec4(clamp(c,0.,1.)*lip,lip);
}`

const LOOK: Record<Light, [number, number, number, number]> = { day: [1, 0, 0, 0], sunset: [0, 1, 0, 0], night: [0, 0, 1, 0], deep: [0, 0, 0, 1] }

export function start(canvas: HTMLCanvasElement, opts: {
  light: Light
  edge: () => Edge
  /** Draw whatever is painted on the pool floor, in CSS px */
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  onFrame?: (dt: number, t: number) => void
}): Water | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" })
  if (!gl || !(gl.getExtension("EXT_color_buffer_half_float") || gl.getExtension("EXT_color_buffer_float"))) return null

  const program = (frag: string) => {
    const p = gl.createProgram()!
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s)
    }
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn("water", gl.getProgramInfoLog(p)); return null }
    const u: Record<string, WebGLUniformLocation | null> = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i)!; u[a.name.replace("[0]", "")] = gl.getUniformLocation(p, a.name) }
    return { p, u }
  }
  const sim = program(SIM), draw = program(DRAW)
  if (!sim || !draw) return null
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const texture = () => {
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  let grids: { t: WebGLTexture; f: WebGLFramebuffer }[] = []
  const ink = texture()
  const sheet = document.createElement("canvas")
  let w = 0, h = 0, px = 1, cw = 0, ch = 0, trim = 1
  let look: number[] = [...LOOK[opts.light]], want = LOOK[opts.light]
  let ring = [0, 0, 0, 0]
  let queue: number[][] = []
  let raf = 0, last = 0, clock = 0, debt = 0, seen = false, dead = false, slow = 0

  const size = () => {
    w = canvas.clientWidth; h = canvas.clientHeight
    if (!w || !h) return false
    px = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2.3e6 / (w * h))) * trim
    canvas.width = Math.round(w * px); canvas.height = Math.round(h * px)
    const cell = Math.max(5, Math.sqrt((w * h) / 42000))
    const nw = Math.round(w / cell), nh = Math.round(h / cell)
    if (nw !== cw || nh !== ch) {
      cw = nw; ch = nh
      grids.forEach((g) => { gl.deleteTexture(g.t); gl.deleteFramebuffer(g.f) })
      grids = [0, 1].map(() => {
        const t = texture(), f = gl.createFramebuffer()!
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cw, ch, 0, gl.RGBA, gl.HALF_FLOAT, null)
        gl.bindFramebuffer(gl.FRAMEBUFFER, f)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT)
        return { t, f }
      })
    }
    return true
  }
  const repaint = () => {
    if (!w) return
    const s = Math.min(devicePixelRatio || 1, 2, 4096 / w, 4096 / h)
    sheet.width = Math.round(w * s); sheet.height = Math.round(h * s)
    const ctx = sheet.getContext("2d")!
    ctx.setTransform(s, 0, 0, s, 0, 0)
    opts.paint(ctx, w, h)
    gl.bindTexture(gl.TEXTURE_2D, ink)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
  }
  const shared = (u: Record<string, WebGLUniformLocation | null>) => {
    const e = opts.edge()
    gl.uniform2f(u.size, w, h); gl.uniform4f(u.edge, e.base, e.amp, e.freq, e.phase); gl.uniform1f(u.side, e.side); gl.uniform2f(u.cells, cw, ch)
  }
  const tick = () => {
    const batch = queue.splice(0, 8)
    gl.useProgram(sim.p); shared(sim.u)
    const d = new Float32Array(32), r = new Float32Array(8).fill(1)
    batch.forEach((b, i) => { d.set(b.slice(0, 4), i * 4); r[i] = b[4] })
    gl.uniform4fv(sim.u.d, d); gl.uniform1fv(sim.u.r, r); gl.uniform1i(sim.u.n, batch.length)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grids[0].t); gl.uniform1i(sim.u.s, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, grids[1].f); gl.viewport(0, 0, cw, ch)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    grids.reverse()
  }
  const frame = (now: number) => {
    raf = 0
    if (dead || !seen || document.hidden || gl.isContextLost()) return
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    // A slow machine gets fewer pixels, not a slideshow
    if (last && now - last > 30 && now - last < 400) { if (++slow > 40 && trim > 0.45) { trim *= 0.75; slow = 0; size() } } else slow = Math.max(0, slow - 1)
    last = now; clock += dt
    opts.onFrame?.(dt, clock)
    debt = Math.min(debt + dt * 60, 3)
    while (debt >= 1) { tick(); debt-- }
    look = look.map((v, i) => v + (want[i] - v) * Math.min(1, dt * 2.6))
    gl.useProgram(draw.p); shared(draw.u)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grids[0].t); gl.uniform1i(draw.u.s, 0)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ink); gl.uniform1i(draw.u.paint, 1); gl.activeTexture(gl.TEXTURE0)
    gl.uniform1f(draw.u.px, px); gl.uniform1f(draw.u.t, clock); gl.uniform1f(draw.u.unit, w < 700 ? 15 : 22)
    gl.uniform4fv(draw.u.look, look); gl.uniform4fv(draw.u.ring, ring)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    raf = requestAnimationFrame(frame)
  }
  const go = () => { if (!raf && seen && !dead) { last = 0; raf = requestAnimationFrame(frame) } }

  if (!size()) return null
  repaint()
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() }, { rootMargin: "80px" })
  io.observe(canvas)
  const ro = new ResizeObserver(() => { if (canvas.clientWidth !== w || canvas.clientHeight !== h) { size(); repaint() } })
  ro.observe(canvas)
  document.addEventListener("visibilitychange", go)

  return {
    drop: (x, y, radius = 26, power = 1) => { if (queue.length < 40) queue.push([x, y, x, y, radius * Math.sign(power || 1)]) },
    stroke: (x0, y0, x1, y1, power = 14) => { if (queue.length < 40) queue.push([x0, y0, x1, y1, power]) },
    setLight: (l) => { want = LOOK[l] },
    setFloat: (x, y, r, tube) => { ring = [x, y, r, tube] },
    repaint,
    stop: () => {
      dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", go)
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    },
  }
}

/** Draws an element's text exactly where the browser put it, word by word, so the painted copy lands on the real one */
export function paintText(ctx: CanvasRenderingContext2D, el: HTMLElement, box: DOMRect) {
  const cs = getComputedStyle(el)
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = cs.letterSpacing
  ctx.fillStyle = "#000"; ctx.textBaseline = "alphabetic"
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    for (const m of (n.textContent ?? "").matchAll(/\S+/g)) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length)
      const r = range.getBoundingClientRect(), f = ctx.measureText(m[0])
      ctx.fillText(m[0], r.left - box.left, r.top - box.top + (r.height - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent)
    }
  }
}
