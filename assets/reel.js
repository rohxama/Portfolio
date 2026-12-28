// One scrolling coordinate runs through every image and the progress dial.
function mountReel(host, projects, pause, reduced, surface, initialIndex, onChange) {
  const canvas = host.querySelector('canvas'),
    ctx = canvas.getContext('2d'),
    cover = host.querySelector('.cover-target')
  const arc = pause.querySelector('#arc'),
    bead = pause.querySelector('#bead'),
    story = surface.querySelector('.story')
  const frames = projects.map((project) => ({ project, img: null }))
  const ratio = 2000 / 3200
  let active = initialIndex
  let w = 0,
    h = 0,
    total = 0,
    offset = 0,
    pending = 0,
    bulge = 0,
    drag = null
  let last = 0,
    raf = 0,
    disposed = false,
    suspended = false,
    playing = !reduced.matches,
    hold = performance.now() + 1300
  let sheetW = 0,
    sheetH = 0,
    shape = null
  let lastWheel = -Infinity,
    trackUntil = 0,
    shift = 0,
    progress = 0
  const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
  const wrap = (x) => ((x % total) + total) % total
  const distance = (frame) => wrap(offset - frame.top - frame.height / 2 + total / 2) - total / 2
  function resize() {
    const scale = Math.min(devicePixelRatio || 1, 2)
    const selected = frames[active]
    const fraction = total ? distance(selected) / selected.height : 0
    w = host.clientWidth
    h = host.clientHeight
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    if (!w || !h) return
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
    const gap = clamp(w * 0.064, 16, 58)
    let cursor = 0
    for (const f of frames) {
      f.width = Math.min(w * 0.808, (h * 1.04) / ratio)
      f.height = f.width * ratio
      f.top = cursor
      cursor += f.height + gap
    }
    total = cursor
    offset = wrap(selected.top + selected.height * (0.5 + fraction))
    // A common vanishing point makes the outside edge bow more than the inside edge.
    shape = null
    sheetW = surface.clientWidth
    sheetH = surface.clientHeight
    story.classList.toggle('long', story.scrollHeight > story.clientHeight + 1)
    shift = sheetW > w + 10 ? w * 0.2 : 0
    paint()
  }
  function draw(f, top, warp) {
    const height = f.height
    if (top >= h || top + height <= 0) return
    if (!f.img) {
      f.img = new Image()
      f.img.alt = f.project.thumbnail ? f.project.title : f.project.workflowAlt
      f.img.onload = wake
      f.img.src = f.project.thumbnail || workflowImageUrl(f.project)
    }
    const img = f.img
    if (!img.naturalWidth) return
    const radius = Math.min(35, f.width * 0.069, height * 0.2)
    ctx.save()
    ctx.beginPath()
    // A short cubic at each corner avoids resampling straight edges at rest.
    if (!warp) {
      const x = (w - f.width) / 2,
        right = x + f.width,
        bottom = top + height,
        r = radius,
        k = r * 0.725
      ctx.moveTo(x + r, top)
      ctx.lineTo(right - r, top)
      ctx.bezierCurveTo(right - r + k, top, right, top + r - k, right, top + r)
      ctx.lineTo(right, bottom - r)
      ctx.bezierCurveTo(right, bottom - r + k, right - r + k, bottom, right - r, bottom)
      ctx.lineTo(x + r, bottom)
      ctx.bezierCurveTo(x + r - k, bottom, x, bottom - r + k, x, bottom - r)
      ctx.lineTo(x, top + r)
      ctx.bezierCurveTo(x, top + r - k, x + r - k, top, x + r, top)
      ctx.clip()
      ctx.drawImage(img, x, top, f.width, height)
      ctx.restore()
      return
    }
    // Project the entire strip, including rounded corners, onto a single curved plane.
    const bend = (y) => warp * (1 - ((2 * y) / h - 1) ** 2)
    const edge = (side, y) => {
      const r = Math.max(0, radius - Math.min(y - top, top + height - y))
      // A superellipse eases from the straight sides into each corner.
      const inset = r ? radius * (1 - Math.pow(Math.max(0, 1 - (r / radius) ** 3), 1 / 3)) : 0
      return w / 2 + side * (f.width / 2 - inset) * (1 + bend(y)) + shift * bend(y)
    }
    const low = Math.max(0, top),
      high = Math.min(h, top + height)
    for (let y = low; y < high; y += 1) ctx.lineTo(edge(1, y), y)
    ctx.lineTo(edge(1, high), high)
    for (let y = high; y > low; y -= 1) ctx.lineTo(edge(-1, y), y)
    ctx.lineTo(edge(-1, low), low)
    ctx.closePath()
    ctx.clip()
    const density = canvas.height / h
    let row = Math.max(0, Math.floor(top * density))
    const end = Math.min(canvas.height, Math.ceil((top + height) * density))
    while (row < end) {
      const stop = Math.min(row + Math.ceil(1.5 * density), end)
      const y = row / density,
        y2 = stop / density
      const z = bend((y + y2) / 2),
        span = f.width * (1 + z)
      const sy = ((y - top) / height) * img.naturalHeight
      ctx.drawImage(
        img,
        0,
        sy,
        img.naturalWidth,
        ((y2 - y) / height) * img.naturalHeight,
        (w - span) / 2 + shift * z,
        y,
        span,
        y2 - y,
      )
      row = stop
    }
    ctx.restore()
  }
  // Keep the text and controls still. Only the white sheet bows with the reel.
  function contour(warp) {
    const z = Math.round(warp * sheetW * 0.09 * 4) / 4
    if (shape === z) return
    shape = z
    const l = 24,
      r = sheetW + 24,
      b = sheetH,
      k = Math.min(sheetW * 0.097, b * 0.16, 48)
    const a = k * 0.7,
      m = b / 2
    const path = `M ${l + k} 0 H ${r - k}
      C ${r - k + a} 0 ${r} ${k - a} ${r} ${k}
      C ${r} ${k + (m - k) * 0.42} ${r + z} ${m - (m - k) * 0.55} ${r + z} ${m}
      S ${r} ${b - k - (m - k) * 0.42} ${r} ${b - k}
      C ${r} ${b - k + a} ${r - k + a} ${b} ${r - k} ${b}
      H ${l + k} C ${l + k - a} ${b} ${l} ${b - k + a} ${l} ${b - k}
      C ${l} ${b - k - (m - k) * 0.42} ${l - z} ${m + (m - k) * 0.55} ${l - z} ${m}
      S ${l} ${k + (m - k) * 0.42} ${l} ${k}
      C ${l} ${k - a} ${l + k - a} 0 ${l + k} 0Z`.replaceAll('\n', ' ')
    surface.style.setProperty('--outline', 'path("' + path + '")')
  }
  function paint() {
    if (!total || !w || !h) return
    ctx.clearRect(0, 0, w, h)
    const warp = reduced.matches ? 0 : bulge
    contour(warp)
    const origin = offset
    const closest = frames.reduce((best, frame, i) =>
      Math.abs(distance(frame)) < Math.abs(distance(frames[best])) ? i : best, 0)
    if (closest !== active && !suspended) {
      active = closest
      onChange(active)
    }
    // Align the DOM action with the active cover drawn on the canvas.
    const frame = frames[active]
    const center = h / 2 - distance(frame)
    const bend = warp * (1 - ((2 * center) / h - 1) ** 2)
    const width = frame.width * (1 + bend)
    cover.style.width = width + 'px'
    cover.style.height = frame.height + 'px'
    cover.style.transform = `translate(${(w - width) / 2 + shift * bend}px, ${center - frame.height / 2}px)`
    cover.style.borderRadius = Math.min(35, frame.width * 0.069, frame.height * 0.2) + 'px'
    const from = Math.floor((origin - h / 2) / total),
      to = Math.floor((origin + h / 2) / total)
    for (let cycle = from; cycle <= to; cycle++) {
      for (const f of frames) draw(f, h / 2 + cycle * total + f.top - origin, warp)
    }
    const next = wrap(offset - frames[0].height / 2) / total
    if (Math.abs(progress - next) > 0.5 && !reduced.matches) {
      arc.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 })
    }
    progress = next
    arc.setAttribute('stroke-dashoffset', 1 - progress)
    bead.setAttribute('transform', 'rotate(' + 360 * progress + ' 20 20)')
  }
  function animate(time) {
    raf = 0
    if (disposed || suspended || !total) return
    const dt = last ? clamp((time - last) / 1000, 0, 0.05) : 1 / 60
    last = time
    const advance = pending * (1 - Math.exp(-dt * 9))
    pending -= advance
    if (Math.abs(pending) < 0.04) pending = 0
    const focusOnAction = surface.querySelector(':is(.cover-action, .launch):focus-visible')
    const auto = playing && !drag && !dial && !focusOnAction && time >= hold
      ? clamp(h * 0.114, 36, 88) * dt
      : 0
    offset = wrap(offset + advance + auto)
    const v = Math.tanh(pending / clamp(h * 0.3, 110, 240))
    const target = reduced.matches ? 0 : v * Math.abs(v) * 0.147
    bulge += (target - bulge) * (1 - Math.exp(-dt * 31))
    if (Math.abs(bulge) < 0.00065 && Math.abs(target) < 0.00065) bulge = 0
    paint()
    if (playing || pending || bulge) wake()
  }
  function wake() {
    if (!raf && !disposed && !suspended) raf = requestAnimationFrame(animate)
  }
  function scroll(dy) {
    if (!total || !dy || suspended) return
    hold = performance.now() + 520
    if (reduced.matches) offset = wrap(offset + dy)
    else {
      if (pending * dy < 0) pending *= 0.15
      pending = clamp(pending + dy, -h * 3, h * 3)
    }
    wake()
  }
  function toggle(active) {
    playing = active
    const label = playing ? 'Pause gallery' : 'Play gallery'
    pause.setAttribute('aria-label', label)
    pause.setAttribute('title', label + ' · Drag to scrub')
    pause.classList.toggle('paused', !playing)
    wake()
  }
  function preference() {
    pending = bulge = 0
    toggle(!reduced.matches)
  }
  // A click controls playback. Dragging around the rim seeks within one loop.
  let dial = null,
    ignoreClick = false
  pause.onpointerdown = (e) => {
    if (e.button !== 0 || dial || drag) return
    e.stopPropagation()
    const box = pause.getBoundingClientRect()
    ignoreClick = false
    dial = {
      id: e.pointerId,
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      startX: e.clientX,
      startY: e.clientY,
    }
    pause.setPointerCapture(e.pointerId)
    pending = 0
  }
  pause.onpointermove = (e) => {
    if (e.pointerId !== dial?.id) return
    const dx = e.clientX - dial.x,
      dy = e.clientY - dial.y
    if (Math.hypot(e.clientX - dial.startX, e.clientY - dial.startY) > 4) ignoreClick = true
    if (!ignoreClick || Math.hypot(dx, dy) < 5) return
    offset = wrap((Math.atan2(dx, -dy) / (2 * Math.PI)) * total + frames[0].height / 2)
    pending = bulge = 0
    hold = performance.now() + 750
    wake()
  }
  pause.onpointerup =
    pause.onpointercancel =
    pause.onlostpointercapture =
      (e) => {
        if (e.pointerId === dial?.id) dial = null
      }
  pause.onclick = (e) => {
    if (!ignoreClick || !e?.detail) toggle(!playing)
    ignoreClick = false
  }
  toggle(playing)
  function outside(e) {
    if (e.target !== surface) return false
    const b = surface.getBoundingClientRect()
    return e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom
  }
  surface.onwheel = (e) => {
    if (suspended || e.ctrlKey || e.metaKey || !e.deltaY || outside(e)) return
    // Keep unusually long descriptions accessible in short windows.
    if (
      story.contains(e.target) &&
      story.scrollHeight > story.clientHeight + 1 &&
      (e.deltaY > 0
        ? story.scrollTop + story.clientHeight < story.scrollHeight - 1
        : story.scrollTop > 0)
    )
      return
    e.preventDefault()
    const now = performance.now()
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1)
    if (Math.abs(dy) < 40 || now - lastWheel < 27) trackUntil = now + 350
    lastWheel = now
    scroll(dy * (e.deltaMode === 2 ? 1 : now < trackUntil ? 1.65 : 2.9))
  }
  surface.onpointerdown = (e) => {
    if (suspended || e.button !== 0 || drag || dial || outside(e) || e.target.closest('input,textarea')) return
    const onCover = Boolean(e.target.closest('.cover-action'))
    if (story.contains(e.target) && story.scrollHeight > story.clientHeight + 1) return
    drag = {
      y: e.clientY,
      id: e.pointerId,
      time: e.timeStamp,
      v: 0,
      distance: 0,
      canvas: host.contains(e.target) && !onCover,
    }
    pending = 0
  }
  surface.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return
    const dy = drag.y - e.clientY
    drag.distance += Math.abs(dy)
    if (drag.distance > 5 && !drag.captured) {
      surface.setPointerCapture(e.pointerId)
      surface.classList.add('dragging')
      drag.captured = true
    }
    if (drag.captured) {
      const v = (dy * 16) / clamp(e.timeStamp - drag.time, 8, 65)
      drag.v = 0.5 * drag.v + 0.5 * v
      scroll(dy * (e.pointerType === 'mouse' ? 1.65 : 1.88))
    }
    drag.time = e.timeStamp
    drag.y = e.clientY
  }
  surface.onpointerup =
    surface.onlostpointercapture =
    surface.onpointercancel =
      (e) => {
        // Touch starts with implicit capture on the child, then transfers to the dialog.
        if (e.type === 'lostpointercapture' && e.target !== surface) return
        if (e.pointerId !== drag?.id) return
        if (e.type === 'pointerup') {
          if (!drag.captured && drag.canvas) toggle(!playing)
          if (drag.captured && !reduced.matches && e.timeStamp - drag.time < 90)
            scroll(clamp(drag.v * 14, -h * 1.45, h * 1.45))
        }
        drag = null
        surface.classList.remove('dragging')
      }
  function step(direction) {
    const target = (active + direction + frames.length) % frames.length
    const frame = frames[target]
    const delta = direction * wrap(direction * (frame.top + frame.height / 2 - offset))
    pending = 0
    scroll(delta)
    hold = performance.now() + 4000
  }
  surface.querySelector('.prev').onclick = () => step(-1)
  surface.querySelector('.next').onclick = () => step(1)
  surface.onkeydown = (e) => {
    if (suspended) return
    const key = e.key
    if ((key === ' ' || key === 'Enter') && e.target === host) {
      e.preventDefault()
      toggle(!playing)
      return
    }
    const direction = ['ArrowDown', 'PageDown'].includes(key)
      ? 1
      : ['ArrowUp', 'PageUp'].includes(key)
        ? -1
        : 0
    if (!direction || !total || e.target.closest('input,textarea')) return
    e.preventDefault()
    step(direction)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  observer.observe(story)
  reduced.addEventListener('change', preference)
  resize()
  wake()
  return {
    suspend(value) {
      if (disposed) return
      suspended = value
      if (suspended) {
        if (drag?.captured && surface.hasPointerCapture(drag.id)) surface.releasePointerCapture(drag.id)
        if (dial && pause.hasPointerCapture(dial.id)) pause.releasePointerCapture(dial.id)
        drag = dial = null
        surface.classList.remove('dragging')
        cancelAnimationFrame(raf)
        raf = pending = last = 0
        return
      }
      hold = performance.now() + 1500
      wake()
    },
    dispose() {
      disposed = true
      observer.disconnect()
      surface.style.removeProperty('--outline')
      for (const type of [
        'wheel',
        'pointerdown',
        'pointermove',
        'pointerup',
        'lostpointercapture',
        'pointercancel',
        'keydown',
      ])
        surface['on' + type] = null
      reduced.removeEventListener('change', preference)
      cancelAnimationFrame(raf)
    },
  }
}
