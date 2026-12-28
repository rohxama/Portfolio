// A single pointer field for the whole page. The nearest control follows
// the mouse. Every spring returns to its own resting position.
function createMagnets(dialog, reduced) {
  const moving = new Map()
  let pointer,
    frame = 0,
    last = 0,
    pressed = false,
    dirty = false

  function reset() {
    cancelAnimationFrame(frame)
    for (const el of moving.keys()) el.style.removeProperty('translate')
    moving.clear()
    pointer = null
    pressed = dirty = false
    last = frame = 0
  }
  function requestTick() {
    dirty = true
    if (!frame && !pressed) frame = requestAnimationFrame(tick)
  }
  function aim() {
    for (const s of moving.values()) s.tx = s.ty = 0
    if (!pointer) return
    const scope = dialog.open ? dialog : document
    const candidates = scope.querySelectorAll(
      dialog.open ? 'a:not(.cover-action),button:not(#pause,.cover-action)' : 'header a,header button,#collection button'
    )
    let best = Infinity,
      target,
      x,
      y
    for (const el of candidates) {
      if (el.disabled) continue
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const s = moving.get(el)
      // Remove our last translation so the magnet cannot chase itself.
      const dx = pointer.x - (r.left + r.width / 2) + (s?.x || 0)
      const dy = pointer.y - (r.top + r.height / 2) + (s?.y || 0)
      const distance = Math.hypot(
        Math.max(0, Math.abs(dx) - r.width / 2),
        Math.max(0, Math.abs(dy) - r.height / 2)
      )
      const folder = el.classList.contains('project')
      const reach = folder ? 72 : 48
      if (distance >= reach || distance >= best) continue
      best = distance
      target = el
      const max = folder ? 10 : el.closest('.story,.contact-line') ? 4 : 7
      const t = distance / reach
      const pull =
        (1 - t * t * (3 - 2 * t)) * Math.min(folder ? 0.067 : 0.29, max / (Math.hypot(dx, dy) || 1))
      x = dx * pull
      y = dy * pull
    }
    if (!target) return
    if (!moving.has(target)) moving.set(target, { x: 0, y: 0, vx: 0, vy: 0 })
    const spring = moving.get(target)
    spring.tx = x
    spring.ty = y
  }
  function tick(now) {
    frame = 0
    if (dirty) aim()
    dirty = false
    const dt = last ? Math.min((now - last) / 1000, 0.04) : 1 / 60
    last = now
    const steps = Math.max(1, Math.ceil(dt * 120))
    const h = dt / steps
    let busy = false
    for (const [el, s] of moving) {
      for (let i = 0; i < steps; i++) {
        s.vx += (240 * (s.tx - s.x) - 23 * s.vx) * h
        s.vy += (240 * (s.ty - s.y) - 23 * s.vy) * h
        s.x += s.vx * h
        s.y += s.vy * h
      }
      if (Math.hypot(s.tx - s.x, s.ty - s.y, s.vx / 15, s.vy / 15) < 0.025) {
        s.x = s.tx
        s.y = s.ty
        s.vx = s.vy = 0
        if (!s.x && !s.y) {
          el.style.removeProperty('translate')
          moving.delete(el)
          continue
        }
      } else busy = true
      el.style.translate = s.x.toFixed(2) + 'px ' + s.y.toFixed(2) + 'px'
    }
    if (busy) frame = requestAnimationFrame(tick)
    else last = 0
  }
  function leave() {
    pointer = null
    if (moving.size || frame) requestTick()
  }
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || reduced.matches || e.buttons) return
      pressed = false
      pointer = { x: e.clientX, y: e.clientY }
      requestTick()
    },
    { passive: true }
  )
  // Keep the click target still from press through release.
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'mouse') return reset()
      pressed = true
      cancelAnimationFrame(frame)
      frame = last = 0
    },
    true
  )
  window.addEventListener(
    'pointerup',
    () => {
      pressed = false
      leave()
    },
    true
  )
  window.addEventListener('pointercancel', reset)
  window.addEventListener('blur', reset)
  window.addEventListener('scroll', leave, { passive: true, capture: true })
  window.addEventListener('resize', reset)
  document.documentElement.addEventListener('pointerleave', leave)
  document.addEventListener('keydown', reset)
  document.addEventListener('visibilitychange', reset)
  reduced.addEventListener('change', reset)
  return reset
}
