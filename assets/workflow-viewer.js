function createWorkflowViewer(viewer, reduced) {
  const heading = viewer.querySelector('#workflow-heading')
  const stage = viewer.querySelector('.workflow-stage')
  const image = viewer.querySelector('.workflow-image')
  const status = viewer.querySelector('.workflow-status')
  const zoomDisplay = viewer.querySelector('.workflow-zoom')
  const closeButton = viewer.querySelector('.close')
  const zoomIn = viewer.querySelector('[data-zoom="in"]')
  const zoomOut = viewer.querySelector('[data-zoom="out"]')
  const reset = viewer.querySelector('[data-zoom="reset"]')
  const controls = [...viewer.querySelectorAll('button')]
  const pointers = new Map()
  const maxZoom = 8
  let scale = 1, x = 0, y = 0
  let backdropPress, trigger, onClose, closeTimer
  let request = 0

  function render() {
    const boundX = Math.max(0, (image.offsetWidth * scale - stage.clientWidth) / 2)
    const boundY = Math.max(0, (image.offsetHeight * scale - stage.clientHeight) / 2)
    x = Math.max(-boundX, Math.min(x, boundX))
    y = Math.max(-boundY, Math.min(y, boundY))
    image.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`
    stage.classList.toggle('zoomed', scale > 1)
    zoomDisplay.textContent = Math.round(scale * 100) + '%'
    const ready = image.classList.contains('ready')
    zoomIn.ariaDisabled = String(!ready || scale === maxZoom)
    zoomOut.ariaDisabled = reset.ariaDisabled = String(!ready || scale === 1)
  }

  function changeZoom(value, from = { x: 0, y: 0 }, to = from) {
    if (!image.classList.contains('ready')) return
    const next = Math.max(1, Math.min(value, maxZoom))
    x = to.x + (x - from.x) * next / scale
    y = to.y + (y - from.y) * next / scale
    scale = next
    render()
  }

  function show(project, source, restoreReel) {
    const loading = ++request
    trigger = source
    onClose = restoreReel
    heading.textContent = project.title + ' workflow'
    image.alt = project.workflowAlt
    status.textContent = 'Loading workflow…'
    status.hidden = false
    scale = 1
    x = y = 0
    viewer.showModal()
    closeButton.focus({ preventScroll: true })
    render()
    image.src = workflowImageUrl(project)
    image.decode().then(() => {
      if (loading !== request) return
      image.classList.add('ready')
      status.hidden = true
      render()
    }, () => {
      if (loading === request) status.textContent = 'The workflow image could not be loaded.'
    })
  }

  function finish() {
    clearTimeout(closeTimer)
    request++
    pointers.clear()
    backdropPress = null
    stage.classList.remove('panning')
    viewer.close()
    viewer.classList.remove('closing')
    image.classList.remove('ready')
    image.removeAttribute('src')
    if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    onClose?.()
    trigger = onClose = null
  }

  function close(immediate = false) {
    if (!viewer.open) return
    if (immediate || reduced.matches) return finish()
    if (viewer.classList.contains('closing')) return
    viewer.classList.add('closing')
    closeTimer = setTimeout(finish, 180)
  }

  closeButton.onclick = () => close()
  zoomIn.onclick = () => changeZoom(scale * 1.4)
  zoomOut.onclick = () => changeZoom(scale / 1.4)
  reset.onclick = () => changeZoom(1)
  viewer.oncancel = (event) => {
    event.preventDefault()
    close()
  }
  viewer.onkeydown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
    }
    if (event.key !== 'Tab') return
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const isBackdrop = (target) => target === viewer || target === stage
  viewer.addEventListener('pointerdown', (event) => {
    backdropPress = event.isPrimary && isBackdrop(event.target) ? { x: event.clientX, y: event.clientY } : null
  }, true)
  viewer.addEventListener('pointermove', (event) => {
    if (backdropPress && Math.hypot(event.clientX - backdropPress.x, event.clientY - backdropPress.y) > 5) {
      backdropPress = null
    }
  })
  viewer.onclick = (event) => {
    if (backdropPress && isBackdrop(event.target)) close()
    backdropPress = null
  }

  function point(event) {
    const rect = stage.getBoundingClientRect()
    return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 }
  }
  function midpoint(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }

  stage.onpointerdown = (event) => {
    if (event.button !== 0 || !image.classList.contains('ready') || pointers.size >= 2) return
    pointers.set(event.pointerId, point(event))
    event.target.setPointerCapture(event.pointerId)
    if (pointers.size === 2) backdropPress = null
  }
  stage.onpointermove = (event) => {
    const previous = pointers.get(event.pointerId)
    if (!previous) return
    const current = point(event)
    const other = pointers.size === 2 && [...pointers.entries()].find(([id]) => id !== event.pointerId)[1]
    pointers.set(event.pointerId, current)
    if (other) {
      const before = Math.hypot(previous.x - other.x, previous.y - other.y)
      const after = Math.hypot(current.x - other.x, current.y - other.y)
      if (before > 1) changeZoom(scale * after / before, midpoint(previous, other), midpoint(current, other))
    } else if (scale > 1) {
      backdropPress = null
      stage.classList.add('panning')
      x += current.x - previous.x
      y += current.y - previous.y
      render()
    }
  }
  stage.onpointerup = stage.onlostpointercapture = stage.onpointercancel = (event) => {
    pointers.delete(event.pointerId)
    if (!pointers.size) stage.classList.remove('panning')
    if (event.type === 'pointercancel') backdropPress = null
  }
  viewer.addEventListener('wheel', (event) => {
    event.preventDefault()
    if (!stage.contains(event.target)) return
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1)
    changeZoom(scale * Math.exp(-delta * 0.002), point(event))
  }, { passive: false })
  new ResizeObserver(() => {
    if (viewer.open) render()
  }).observe(stage)

  return { show, close }
}
