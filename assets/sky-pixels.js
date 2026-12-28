// Transparent sky detail. Both layers live behind the portfolio, independently
// of the painted background and all interactive elements.
function createSkyPixels(wall, dialog, reduced) {
  const base = document.createElement('canvas')
  const light = document.createElement('canvas')
  const sky = base.getContext('2d')
  const ink = light.getContext('2d')
  if (!sky || !ink) return () => {}
  base.className = 'sky-pixels'
  light.className = 'sky-pixels sky-light'
  wall.append(base, light)

  const stepX = 8,
    stepY = 12
  const clamp = (v) => Math.max(0, Math.min(1, v))
  const smooth = (v) => v * v * (3 - 2 * v)
  let width, height, cols, rows, radius, unit, cells, power
  let columns = [],
    driftTime = 0,
    driftFrame = 0,
    driftLast = 0
  let last = 0,
    frame = 0,
    active = false
  let x = 0,
    y = 0,
    targetX = 0,
    targetY = 0
  let previous = null,
    changed = 0
  const intro = document.querySelector('.intro')
  let textBox
  function measureIntro() {
    textBox = intro.getBoundingClientRect()
  }
  let night = document.body.classList.contains('night')

  function stop() {
    cancelAnimationFrame(frame)
    frame = last = 0
    active = false
    previous = null
    power?.fill(0)
    ink.clearRect(0, 0, light.width, light.height)
  }

  // A fixed distribution prevents shimmer or a new pattern on each crossing.
  function random(n) {
    const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453
    return v - Math.floor(v)
  }
  function resize() {
    stop()
    measureIntro()
    width = wall.clientWidth
    height = wall.clientHeight
    if (!width || !height) return
    unit = Math.min(2, window.devicePixelRatio || 1)
    for (const c of [base, light]) {
      c.width = Math.round(width * unit)
      c.height = Math.round(height * unit)
      c.getContext('2d').setTransform(unit, 0, 0, unit, 0, 0)
    }
    radius = Math.min(220, Math.max(140, width * 0.16))
    cols = Math.ceil(width / stepX)
    rows = Math.ceil(height / stepY)
    power = new Float32Array(cols * rows)
    cells = []
    columns = Array.from({ length: cols }, () => [])
    for (let j = 0; j < rows; ++j) {
      const py = (j + 0.5) * stepY
      for (let i = 0; i < cols; ++i) {
        const px = (i + 0.5) * stepX
        const seed = i + 8191 * j
        const phase =
          py * 0.058 + 1.3 * Math.sin(px * 0.019) + 0.66 * Math.cos(px * 0.037 + py * 0.014)
        const patch =
          0.5 +
          0.24 * Math.sin(px * 0.021 + py * 0.019) +
          0.26 * Math.cos(phase * 0.52 + px * 0.017)
        const rank = random(seed),
          size = random(seed + 3153)
        cells.push({ px, py, phase, patch, rank, size })
        // Only position changes during idle motion. Keep the existing density,
        // size and opacity for every mark and skip empty cells at draw time.
        const depth = clamp((patch - 0.36) * 1.75)
        if (rank <= 0.035 + depth * 0.3) {
          columns[i].push({
            py,
            side: size > 0.87 ? 3 : 2,
            alpha: (0.08 + depth * 0.13) * (0.6 + size * 0.4),
          })
        }
      }
    }
    paintSky()
  }
  function paintSky() {
    sky.clearRect(0, 0, width, height)
    sky.fillStyle = night ? '#eef7ff' : '#ffffff'
    const cycle = rows * stepY
    const time = reduced.matches ? 0 : driftTime
    for (let i = 0; i < cols; i++) {
      const px = (i + 0.5) * stepX
      // Neighboring columns flow together in a slow traveling wave.
      const phase = px * 0.018
      const offset = (10 * time + 11 * (Math.sin(phase + time * 0.62) - Math.sin(phase))) % cycle
      for (const { py, side, alpha } of columns[i]) {
        const top = ((py + cycle - offset) % cycle) - side / 2
        sky.globalAlpha = alpha
        sky.fillRect(px - side / 2, top, side, side)
        if (top < 0) sky.fillRect(px - side / 2, top + cycle, side, side)
        if (top + side > cycle) sky.fillRect(px - side / 2, top - cycle, side, side)
      }
    }
  }

  // The background has its own clock, independent of the pointer trail.
  function drift(now) {
    if (!driftLast || now - driftLast >= 1000 / 30 - 1) {
      if (driftLast) driftTime += Math.min(now - driftLast, 100) / 1000
      driftLast = now
      paintSky()
    }
    driftFrame = requestAnimationFrame(drift)
  }
  function syncDrift() {
    cancelAnimationFrame(driftFrame)
    driftLast = 0
    if (document.hidden) return
    if (reduced.matches) {
      driftTime = 0
      paintSky()
    } else {
      driftFrame = requestAnimationFrame(drift)
    }
  }

  // Illuminate the segment between samples. This keeps the trail connected
  // even when a single pointer event crosses hundreds of pixels.
  function sweep(x0, y0, x1, y1) {
    const vx = x1 - x0,
      vy = y1 - y0,
      length2 = vx * vx + vy * vy
    const firstCol = Math.max(0, Math.floor((Math.min(x0, x1) - radius) / stepX))
    const endCol = Math.min(cols, Math.ceil((Math.max(x0, x1) + radius) / stepX))
    const firstRow = Math.max(0, Math.floor((Math.min(y0, y1) - radius) / stepY))
    const endRow = Math.min(rows, Math.ceil((Math.max(y0, y1) + radius) / stepY))
    for (let j = firstRow; j < endRow; j++) {
      for (let i = firstCol; i < endCol; i++) {
        const k = j * cols + i,
          cell = cells[k]
        const dx = cell.px - x0,
          dy = cell.py - y0
        const f = length2 ? clamp((dx * vx + dy * vy) / length2) : 1
        const nx = (dx - vx * f) / radius,
          ny = (dy - vy * f) / radius
        const energy = 1 - nx * nx - ny * ny
        if (energy > 0) power[k] = Math.max(power[k], energy * energy * energy * (0.72 + 0.28 * f))
      }
    }
  }

  function draw(now) {
    frame = 0
    // Let the wave roll at a lower frame rate when the pointer is stationary.
    if (
      active &&
      Math.abs(targetX - x) + Math.abs(targetY - y) < 0.25 &&
      now - last < 30 &&
      now - changed > 450
    ) {
      frame = requestAnimationFrame(draw)
      return
    }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016
    last = now
    const follow = 1 - Math.exp(-dt * 27)
    const ox = x,
      oy = y
    x += (targetX - x) * follow
    y += (targetY - y) * follow
    const decay = Math.exp(-dt * 4.3)
    for (let k = 0; k < power.length; k++) power[k] *= decay
    if (active) sweep(ox, oy, x, y)

    if (previous) ink.clearRect(...previous)
    let left = width,
      top = height,
      right = 0,
      bottom = 0
    const time = now * 0.001
    const alpha = Math.min(1, (now - changed) / 165)
    // Leave the sky fully transparent between individual moving pixels.
    ink.fillStyle = night ? '#edf8ff' : '#ffffff'
    for (let k = 0; k < cells.length; k++) {
      const energy = power[k]
      if (energy < 0.012) continue
      const { px, py, rank, size, phase, patch } = cells[k]
      const crest =
        0.5 +
        0.5 *
          Math.sin(phase + time * 1.65 + 0.72 * Math.sin(time * 0.86 + px * 0.032) - energy * 2.35)
      const density = clamp((energy * 0.69 + crest * 0.32 + patch * 0.22 - rank) * 3.6)
      if (!density) continue
      const shine = energy * smooth(density) * (0.32 + 0.68 * crest)
      const wide = 1.6 + 1.7 * size + shine * 1.15
      const tall = wide + (10.6 - wide) * shine * shine
      const dx = Math.max(0, textBox.left - px, px - textBox.right)
      const dy = Math.max(0, textBox.top - py, py - textBox.bottom)
      const contrast = 0.24 + 0.76 * smooth(clamp((dx * dx + dy * dy) / 2500))
      ink.globalAlpha = alpha * contrast * Math.min(0.97, shine * (0.65 + 0.53 * size))
      if (tall > wide + 1 && ink.roundRect) {
        ink.beginPath()
        ink.roundRect(px - wide / 2, py - tall / 2, wide, tall, wide * 0.34)
        ink.fill()
      } else {
        ink.fillRect(px - wide / 2, py - wide / 2, wide, wide)
      }
      left = Math.min(left, px)
      top = Math.min(top, py)
      right = Math.max(right, px)
      bottom = Math.max(bottom, py)
    }
    previous =
      right >= left
        ? [
            Math.floor(left) - 8,
            Math.floor(top) - 8,
            Math.ceil(right - left) + 16,
            Math.ceil(bottom - top) + 16,
          ]
        : null
    if (active || previous) frame = requestAnimationFrame(draw)
  }

  function enter(e) {
    if (dialog.open || reduced.matches || document.hidden || !cells) return
    if (e.pointerType === 'touch' && e.type !== 'pointerdown' && !e.buttons) return
    targetX = e.clientX
    targetY = e.clientY
    if (!active) {
      x = targetX
      y = targetY
      if (!frame) changed = performance.now()
    }
    active = true
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function leave() {
    active = false
  }
  function release(e) {
    if (e.pointerType !== 'mouse') leave()
  }
  resize()
  syncDrift()
  new ResizeObserver(measureIntro).observe(document.querySelector('main'))
  window.addEventListener('scroll', measureIntro, { passive: true })
  window.addEventListener('resize', resize)
  document.addEventListener('pointermove', enter, { passive: true })
  document.addEventListener('pointerdown', enter, { passive: true })
  document.addEventListener('pointerup', release, { passive: true })
  document.addEventListener('pointercancel', leave)
  document.documentElement.addEventListener('pointerleave', leave)
  document.addEventListener('visibilitychange', stop)
  window.addEventListener('blur', stop)
  reduced.addEventListener('change', stop)
  document.addEventListener('visibilitychange', syncDrift)
  reduced.addEventListener('change', syncDrift)
  new MutationObserver(() => {
    const next = document.body.classList.contains('night')
    if (night !== next) {
      night = next
      paintSky()
    }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] })
  return stop
}
