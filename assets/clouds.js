// Procedural sky inspired by Aceternity UI's Cloud Shader. Sample a volume
// of moving billows so that the leading edges and their shadows evolve together.
function createCloudSky(wall, reduced, dialog) {
  const canvas = document.createElement('canvas')
  canvas.className = 'cloud-sky'
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    depth: false,
    stencil: false,
    antialias: false,
    powerPreference: 'low-power',
  })
  if (!gl) return

  const wind = createCloudWind()
  let mapWidth = 0,
    mapHeight = 0
  const vertex = `#version 300 es
  out vec2 uv;
  void main() {
    uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(2.0*uv-1.0,0.,1.);
  }`
  const fragment = `#version 300 es
  precision highp float;
  precision highp sampler3D;
  in vec2 uv;
  uniform float clock, aspect, sweep;
  uniform sampler3D field;
  uniform highp sampler2D windMap;
  uniform float windRadius;
  out vec4 pixel;

  float grain(vec2 p){
    vec3 h = fract(p.xyx * .1031);
    h += dot(h, h.yzx + 33.33);
    return fract((h.x+h.y)*h.z);
  }
  float noise3(vec3 p){
    return textureLod(field, (p+.5)/64.,0.).r-.5;
  }
  const mat3 spin = mat3(.8,.6,0., -.48,.64,.6, .36,-.48,.8);
  float detail(vec3 q){
    float n = noise3(q);
    q = spin*q*2.07;
    n += .49*noise3(q);
    q = spin*q*2.09;
    n += .255*noise3(q);
    q = spin*q*2.03;
    n += .13*noise3(q);
    return n;
  }

  // Distances are in units of screen height. Only the bank's outline
  // depends on the viewport, leaving the proportions of each puff intact.
  float square(float a){ return a*a; }
  float profile(float x){
    float edge = abs(x/aspect-.5)*2.;
    float bank = smoothstep(.29,1.12,edge);
    float portrait = 1.-smoothstep(.55,1.16,aspect);
    float low = .08+bank*(.405+.12*smoothstep(.67,1.,edge));
    return mix(low,.16+.34*exp(-square(x*5.))+.16*exp(-square((aspect-x)*6.)),portrait);
  }
  float density(vec3 p, float level, float t){
    vec3 q = p * vec3(9.5,11.0,9.0) + vec3(12.15-t*.078,7.98,4.18+t*.021);
    float base = level-p.y - 2.9*(p.z-.305)*(p.z-.305);
    float n = noise3(q);
    if (base + n*.285 < -.156) return -.16;
    q = spin*q*2.07 + vec3(t*.022,-t*.027,0.);
    float billow = n + .58*noise3(q);
    if (base+billow*.285 < -.094) return -.1;
    q = spin*q*2.04;
    billow += .32*noise3(q);
    q = spin*q*2.12;
    billow += .18*noise3(q);
    billow += .098*noise3(spin*q*2.16);
    return base + .285*billow;
  }

  // Higher, cooler fragments of cloud cross behind the edge banks.
  vec3 distant(vec3 sky, vec2 p, float night, float t, float offset, float altitude, float width){
    float span = aspect+width*2.8;
    float dx = mod(offset*span + t*.012, span)-width*1.4;
    vec2 q = (p-vec2(dx,altitude+.012*sin(.12*t+offset*27.)))/width;
    if (abs(q.x)>1.35 || abs(q.y)>.61) return sky;
    float edge = length(q*vec2(1.,q.y>0.?2.55:5.5));
    vec3 f = vec3(q*vec2(3.6,5.8),offset*36.+t*.035);
    float d = 1.-edge+.66*detail(f)+.09*detail(f*4.);
    float a = smoothstep(.02,.62,d)*(.11+.66*smoothstep(.19,.47,abs(uv.x-.5)));
    float occlusion = smoothstep(.22,1.1,d+.56*detail(f+vec3(.16,.62,.13))-q.y);
    vec3 color = mix(vec3(1.,.981,.97),vec3(.48,.59,.94),night);
    color = mix(color,sky,occlusion*.55);
    return mix(sky,color,a*smoothstep(-.27,.098,q.y+.08)*(1.-smoothstep(1.18,1.35,abs(q.x))));
  }

  vec3 renderBank(vec3 sky,vec2 p,float night,float t,float jitter,vec3 wind){
    float level = profile(p.x);
    // Only the density samples change. The sky gradient, light source and
    // theme transition remain anchored to the original view.
    vec2 bend = wind.xy;
    if (wind.z > .001) {
      vec3 q = vec3(p*21.,t*.39);
      vec2 curl = vec2(noise3(q),noise3(q+9.4));
      bend += wind.z*windRadius*.105*curl;
    }
    float displacedLevel = profile(p.x-bend.x);
    if (p.y > level+.28+.5*windRadius*wind.z) return sky;
    vec3 shade = mix(vec3(.46,.60,.82),vec3(.016,.029,.116),night);
    vec3 bounce = mix(vec3(.858,.90,1.),vec3(.113,.155,.36),night);
    vec3 sun = mix(vec3(1.045,1.0,.945),vec3(.535,.61,.96),night);
    vec3 ray = normalize(vec3((.64-uv.x)*1.45,.8,.55));
    vec4 cloud=vec4(0.);
    float z = (.36+jitter*.28)*.019;
    for(int i=0;i<30;i++){
      if(z>.57) break;
      float reach = 1.-.64*smoothstep(.0,.56,z);
      vec3 pos = vec3(p-bend*reach,z);
      float localLevel = mix(level,displacedLevel,reach)-.088*wind.z*windRadius*reach;
      float d = density(pos,localLevel,t);
      z += .019 + min(.054,max(0.,-d-.03)*.38);
      if (d < -.008) continue;
      float a = .82*smoothstep(-.008,.045,d);
      float nearD = density(pos+ray*.026,localLevel,t);
      float farD = density(pos+ray*.080,localLevel,t);
      float light = clamp(.33+11.5*(d-nearD),0.,1.);
      float scatter = exp(-max(0.,nearD)*14.-max(0.,farD)*8.);
      float rim = exp(-max(d,0.)*30.)*scatter;
      vec3 base = mix(shade,bounce,clamp(.46+light*.53-d*.86,0.,1.));
      vec3 c = mix(base,sun,(.28+.72*light)*scatter);
      c += rim*mix(vec3(.105,.074,.048),vec3(.128,.133,.18),night);
      c = mix(c,sky,.12*z);
      cloud += (1.-cloud.a)*vec4(c*a,a);
      if (cloud.a>.99) break;
    }
    return cloud.rgb + (1.-cloud.a)*sky;
  }

  void main(){
    vec2 p = uv*vec2(aspect,1.);
    vec3 wind = texture(windMap,uv).rgb;
    wind.xy = (wind.xy-vec2(128./255.))*windRadius*.83;
    float dist = length((uv-vec2(.9,.95))/vec2(.9,.95))*.707107;
    float night = 1.-smoothstep(sweep-.4,sweep,dist);
    float transition = night*(1.-night);
    float haze = exp(-uv.y*6.);
    vec3 day = mix(vec3(.80,.934,1.),vec3(.298,.612,.958),pow(uv.y,.83));
    vec3 midnight = mix(vec3(.055,.132,.44),vec3(.003,.022,.134),smoothstep(.0,.78,uv.y));
    midnight += vec3(.33,.24,.41)*haze;
    float halo = exp(-3.7*length((uv-vec2(.76,.93))*vec2(aspect,1.)));
    vec3 sky = mix(day,midnight,night) + halo*mix(vec3(.29,.24,.13),vec3(.038,.056,.12),night);
    float jitter = grain(gl_FragCoord.xy);
    // Wisps above the banks move more slowly than the dense foreground.
    float sides = smoothstep(.12,.49,abs(uv.x-.5));
    if (uv.y>.43) {
      vec2 cirrus = p-.13*wind.xy;
      vec3 high = vec3(cirrus.x*2.3-clock*.018,(cirrus.y-.11*cirrus.x)*17.,32.1+clock*.011);
      float wisp = smoothstep(.035,.55,detail(high)+.12*detail(high*3.25))*smoothstep(.43,.82,uv.y);
      sky = mix(sky,mix(vec3(1.),vec3(.33,.39,.69),night),wisp*(.045+.45*sides));
    }
    sky = distant(sky,p-.27*wind.xy,night,clock,.167,.66,.139);
    sky = distant(sky,p-.19*wind.xy,night,clock*.67,.812,.73,.106);
    sky = distant(sky,p-.41*wind.xy,night,clock*.86,.706,.457,.2);
    sky = renderBank(sky,p,night,clock,jitter,wind);
    sky += transition*vec3(.36,.08,.23);
    pixel=vec4(sky+(jitter-.5)/255.,1.);
  }`

  function compile(type, source) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    return shader
  }

  function setup() {
    const program = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = compile(type, source)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    // Seed once so reloads and theme switches keep the same formations.
    const noise = new Uint8Array(64 ** 3)
    let seed = 29189
    for (let i = 0; i < noise.length; i++) {
      seed ^= seed << 13
      seed ^= seed >>> 17
      seed ^= seed << 5
      noise[i] = seed & 255
    }
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_3D, tex)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 64, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, noise)
    mapWidth = mapHeight = 0
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(gl.getUniformLocation(program, 'windMap'), 1)
    return ['clock', 'aspect', 'sweep', 'windRadius'].map((name) =>
      gl.getUniformLocation(program, name)
    )
  }

  let uniforms,
    frame = 0,
    last = 0,
    elapsed = 0,
    budget = 400000,
    fence = null,
    samples = 0,
    slow = 0,
    fast = 0
  function size() {
    const w = wall.clientWidth,
      h = wall.clientHeight
    if (!w || !h) return
    wind.resize(w, h)
    const scale = Math.min(devicePixelRatio || 1, Math.sqrt(budget / (w * h)))
    const width = Math.max(1, Math.round(w * scale)),
      height = Math.max(1, Math.round(h * scale))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform1f(uniforms[1], w / h)
  }
  function draw(now) {
    frame = 0
    if (document.hidden || gl.isContextLost()) return
    // Never enqueue another volume while the preceding frame is still rendering.
    if (fence) {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
        frame = requestAnimationFrame(draw)
        return
      }
      gl.deleteSync(fence)
      fence = null
    }
    if (last && now - last < 39) {
      frame = requestAnimationFrame(draw)
      return
    }
    if (last && !reduced.matches) {
      // Adapt detail to the device instead of tying it to display density.
      const ms = now - last
      slow = ms > 73 ? slow + 1 : 0
      fast = ms < 55 ? fast + 1 : 0
      if (slow >= 3 && budget > 110000) {
        budget = Math.max(110000, Math.round(budget * 0.55))
        slow = fast = 0
        size()
      } else if (fast >= 24 && budget < 1440000 && samples < 5) {
        budget = Math.min(1440000, Math.round(budget * 1.5))
        fast = 0
        samples++
        size()
      }
    }
    if (last && !reduced.matches) elapsed += Math.min(0.15, (now - last) / 1000)
    last = now
    const sweep = parseFloat(getComputedStyle(wall).getPropertyValue('--sweep')) / 100
    gl.uniform1f(uniforms[0], elapsed)
    gl.uniform1f(uniforms[2], sweep)
    // A frame can see a motion preference change before its event arrives.
    if (reduced.matches) wind.reset()
    const current = wind.update(now)
    if (current) {
      gl.uniform1f(uniforms[3], current.scale)
      const { cols, rows, pixels } = current
      if (mapWidth !== cols || mapHeight !== rows) {
        mapWidth = cols
        mapHeight = rows
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      }
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    canvas.classList.add('ready')
    if (!reduced.matches) frame = requestAnimationFrame(draw)
  }
  function refresh() {
    cancelAnimationFrame(frame)
    last = 0
    frame = requestAnimationFrame(draw)
  }
  function init() {
    try {
      uniforms = setup()
    } catch (err) {
      console.warn('Using the still sky', err)
      return false
    }
    size()
    wind.reset()
    refresh()
    return true
  }
  if (!init()) return
  wall.querySelector('.sky').append(canvas)
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    fence = null
    canvas.classList.remove('ready')
    cancelAnimationFrame(frame)
  })
  canvas.addEventListener('webglcontextrestored', init)
  new ResizeObserver(() => {
    size()
    refresh()
  }).observe(wall)
  window.addEventListener(
    'pointermove',
    (e) => {
      if (
        e.pointerType !== 'mouse' ||
        e.buttons ||
        dialog.open ||
        reduced.matches ||
        document.hidden ||
        gl.isContextLost()
      ) {
        wind.leave()
        return
      }
      wind.move(e.clientX, e.clientY, e.timeStamp)
    },
    { passive: true }
  )
  document.documentElement.addEventListener('pointerleave', wind.leave)
  window.addEventListener('pointerdown', wind.leave, { passive: true, capture: true })
  window.addEventListener('blur', wind.leave)
  document.addEventListener('visibilitychange', wind.reset)
  reduced.addEventListener('change', refresh)
  document.addEventListener('visibilitychange', refresh)
  new MutationObserver(refresh).observe(document.body, {
    attributes: true,
    attributeFilter: ['class'],
  })
}

// Mouse motion deposits a short-lived current on a coarse grid. The grid
// stays in screen space even when the GPU changes the sky render resolution.
function createCloudWind() {
  let width, height, cols, rows, radius, impulse, flow, pixels
  let previous = null,
    active = false,
    dirty = false,
    last = null

  function reset() {
    previous = null
    last = null
    active = false
    if (!pixels) return
    impulse.fill(0)
    flow.fill(0)
    pixels.fill(0)
    for (let k = 0; k < pixels.length; k += 4) pixels[k] = pixels[k + 1] = 128
    dirty = true
  }

  function resize(w, h) {
    if (width === w && height === h) return
    width = w
    height = h
    radius = Math.max(90, Math.min(190, 0.195 * h, 0.32 * w))
    cols = Math.min(256, Math.ceil(w / 10))
    rows = Math.min(160, Math.ceil(h / 10))
    impulse = new Float32Array(cols * rows * 3)
    flow = new Float32Array(impulse.length)
    pixels = new Uint8Array(cols * rows * 4)
    reset()
  }

  function leave() {
    previous = null
  }

  function move(x, clientY, now) {
    if (!width || !height) return
    const y = height - clientY
    const start = previous
    previous = { x, y, now }
    if (!start || now - start.now > 250) return
    const dx = x - start.x,
      dy = y - start.y
    const distance = Math.hypot(dx, dy)
    if (!distance) return
    const speed = distance / Math.max(2, now - start.now)
    const gain = 0.23 + (0.77 * speed) / (speed + 0.72)
    const ux = dx / distance,
      uy = dy / distance
    // Integrate along the stroke, even when browser events are far apart.
    const steps = Math.ceil(distance / (radius * 0.24))
    const strength = (distance / (steps * radius)) * gain
    const sx = cols / width,
      sy = rows / height
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps
      const cx = start.x + t * dx,
        cy = start.y + t * dy
      const left = Math.max(0, Math.floor((cx - radius) * sx))
      const right = Math.min(cols, Math.ceil((cx + radius) * sx))
      const bottom = Math.max(0, Math.floor((cy - radius) * sy))
      const top = Math.min(rows, Math.ceil((cy + radius) * sy))
      for (let row = bottom; row < top; row++) {
        const ry = ((row + 0.5) / sy - cy) / radius
        for (let col = left; col < right; col++) {
          const rx = ((col + 0.5) / sx - cx) / radius
          const falloff = 1 - rx * rx - ry * ry
          if (falloff <= 0) continue
          const k = 3 * (row * cols + col)
          const force = strength * falloff * falloff * falloff
          // Push forward in the center, peel sideways, then curl back at the flanks.
          const across = ry * ux - rx * uy
          const pull = 0.74 - 4.6 * across * across * gain
          impulse[k] += force * (ux * pull - uy * across * 2.3)
          impulse[k + 1] += force * (uy * pull + ux * across * 2.3)
          impulse[k + 2] += force
        }
      }
    }
    active = true
  }

  function update(now) {
    if (!active && !dirty) return null
    if (active) {
      const dt = last === null ? 0.04 : Math.max(0.001, (now - last) / 1000)
      last = now
      const ease = 1 - Math.exp(-dt / 0.085)
      const fade = Math.exp(-dt / 0.51)
      let peak = 0
      for (let k = 0, i = 0; k < flow.length; k += 3, i += 4) {
        if (!impulse[k + 2] && !flow[k + 2]) continue
        for (let j = k; j < k + 3; j++) {
          flow[j] += (impulse[j] - flow[j]) * ease
          impulse[j] *= fade
        }
        // Saturate repeated sweeps smoothly instead of accumulating a hard edge.
        const energy = flow[k + 2]
        const weight = 1 / Math.max(1 + 0.85 * energy, Math.abs(flow[k]), Math.abs(flow[k + 1]))
        pixels[i] = 128 + Math.round(123 * flow[k] * weight)
        pixels[i + 1] = 128 + Math.round(123 * flow[k + 1] * weight)
        pixels[i + 2] = Math.round(210 * energy * weight)
        peak = Math.max(peak, energy)
      }
      if (peak < 0.002) reset()
    }
    dirty = false
    return { pixels, cols, rows, scale: radius / height }
  }
  return { resize, move, update, reset, leave }
}
