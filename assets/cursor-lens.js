// A moving patch of refracted blur. Only the small lens is composited,
// so lettering outside the pointer's path stays on its normal pixel grid.
function createCursorLens(dialog, reduced) {
  if (
    !CSS.supports('backdrop-filter', 'blur(1px)') &&
    !CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
  )
    return () => {}

  const layer = document.createElement('div')
  layer.className = 'cursor-lens'
  layer.setAttribute('aria-hidden', 'true')
  const lens = document.createElement('i')
  layer.append(lens)

  // Precompute one transparent-edged lens, rather than rebuilding a map
  // or filtering the entire page on each frame.
  const size = 192
  let refraction
  function prepareLens() {
    if (!CSS.supports('backdrop-filter', 'url(#refraction)')) return
    const map = document.createElement('canvas')
    map.width = map.height = size
    const ctx = map.getContext('2d')
    if (!ctx) return
    const pixels = ctx.createImageData(size, size)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (2 * x + 1) / size - 1,
          v = (2 * y + 1) / size - 1
        const radius2 = u * u + v * v
        const slope = 298 * Math.max(0, 1 - radius2) ** 2
        const i = (y * size + x) * 4
        pixels.data[i] = 128 - u * slope
        pixels.data[i + 1] = 128 - v * slope
        pixels.data[i + 3] = 255
      }
    }
    ctx.putImageData(pixels, 0, 0)
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('width', '0')
    svg.setAttribute('height', '0')
    svg.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none'
    svg.innerHTML =
      '<defs><filter id="refraction" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feImage width="' +
      size +
      '" height="' +
      size +
      '" preserveAspectRatio="none" result="field"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="field" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></defs>'
    const image = new Image()
    image.onload = () => {
      svg.querySelector('feImage').setAttribute('href', image.src)
      refraction = svg.querySelector('feDisplacementMap')
      document.body.append(svg)
      lens.style.backdropFilter = 'url("#refraction") blur(1.05px)'
    }
    image.src = map.toDataURL()
  }

  let frame = 0,
    last = 0,
    lastMove = 0,
    prevX = 0,
    prevY = 0
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    tailX = 0,
    tailY = 0,
    strength = 0,
    speed = 0
  let host = null,
    ready = false

  function stop() {
    cancelAnimationFrame(frame)
    layer.remove()
    host = null
    frame = last = lastMove = strength = speed = 0
    lens.style.opacity = '0'
  }

  function render(now) {
    const dt = last ? Math.max(1, Math.min(now - last, 64)) : 16
    last = now
    const ease = 1 - Math.exp(-dt / 23)
    x += (tx - x) * ease
    y += (ty - y) * ease
    tailX += (tx - tailX) * (1 - Math.exp(-dt / 79))
    tailY += (ty - tailY) * (1 - Math.exp(-dt / 79))
    if (now - lastMove > 36) speed *= Math.exp(-dt / 49)
    const amount = Math.tanh(speed / 0.66)
    strength += (amount - strength) * (1 - Math.exp(-dt / (amount > strength ? 30 : 94)))
    if (strength < 0.004 && amount < 0.004 && now - lastMove > 80) {
      stop()
      return
    }

    // Short, speed-dependent stretch along the stroke. Cap lag on large jumps.
    const dx = x - tailX,
      dy = y - tailY,
      length = Math.hypot(dx, dy)
    const stretch = Math.min(1, length / 84),
      vertical = Math.abs(dy) / (length || 1)
    const lead = Math.min(1, 46 / (Math.hypot(x - tx, y - ty) || 1))
    const leadX = tx + (x - tx) * lead,
      leadY = ty + (y - ty) * lead
    // Ease the bend itself back to zero to avoid overlapping letter shapes.
    if (refraction) refraction.scale.baseVal = 36 * strength
    const opacity = refraction ? Math.min(1, strength * 2.6) : strength
    const sx = 0.74 + strength * 0.32 + stretch * 0.25,
      sy = 0.73 + strength * 0.18
    const offset = (sx - sy) * vertical
    lens.style.transform =
      'translate3d(' +
      (leadX - size / 2) +
      'px,' +
      (leadY - size / 2) +
      'px,0) scale(' +
      (sx - offset) +
      ',' +
      (sy + offset) +
      ')'
    lens.style.opacity = opacity
    frame = requestAnimationFrame(render)
  }

  function move(e) {
    if (e.pointerType !== 'mouse' || reduced.matches || e.buttons || document.hidden) return
    const nextHost = dialog.open ? dialog : document.body
    const hit = e.target.closest('.intro,.project,header a,header button,.reel,.story')
    if (
      !hit ||
      (dialog.classList.contains('closing') && dialog.open) ||
      (dialog.open && (!dialog.classList.contains('detail') || !dialog.contains(hit)))
    ) {
      // Keep tracking across open sky without drawing over the particles.
      prevX = e.clientX
      prevY = e.clientY
      if (!host) lastMove = performance.now()
      return
    }
    if (host && nextHost !== host) stop()
    const now = performance.now()
    const delta = now - lastMove
    const distance = Math.hypot(e.clientX - prevX, e.clientY - prevY)
    if (!ready) {
      ready = true
      prepareLens()
    }
    if (!host) {
      host = nextHost
      host.append(layer)
    }
    const box = dialog.open ? dialog.getBoundingClientRect() : null
    tx = e.clientX - (box?.left || 0)
    ty = e.clientY - (box?.top || 0)
    if (!frame) {
      x = tailX = tx
      y = tailY = ty
    }
    const rate = lastMove ? distance / Math.min(45, Math.max(5, delta)) : 0
    speed = Math.max(speed * 0.72, Math.min(3, rate))
    prevX = e.clientX
    prevY = e.clientY
    lastMove = now
    if (!frame) frame = requestAnimationFrame(render)
  }

  document.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('pointerdown', stop, { passive: true })
  document.documentElement.addEventListener('pointerleave', stop)
  document.addEventListener('visibilitychange', stop)
  window.addEventListener('scroll', stop, { passive: true })
  window.addEventListener('resize', stop)
  window.addEventListener('blur', stop)
  reduced.addEventListener('change', stop)
  return stop
}
