const $ = (s) => document.querySelector(s)
// Hand-drawn 28-unit symbols. The folded edges share the blue of the sky.
const icons = {
  sun: `<g class="rays" stroke-width="2"><path d="M14 2v2.1M14 23.9V26M2 14h2.1M23.9 14H26M5.6 5.6 7 7m14 14 1.4 1.4M5.6 22.4 7 21M21 7l1.4-1.4"/></g>
  <circle cx="14" cy="14" r="6.5" fill="#a4dbff"/><path d="M10 14a4 4 0 0 1 4-4" stroke="white" stroke-width="2"/>
  <path d="M9.5 18.3Q16 20.3 19 13.2Q19.7 17.3 16 19T9.5 18.3" fill="#6e99f6" stroke="none"/>`,
  moon: `<path fill="#b5baff" d="M23.6 17.2A10.2 10.2 0 1 1 11.6 4C8.9 13.5 16.1 20 23.6 17.2Z"/>
  <path d="M7 10.6q-2 5.2 2 9" stroke="#fff"/><path d="M19 2.4q.6 4.1 4.6 4.6Q19.6 7.6 19 12q-.7-4.4-4.6-5Q18.3 6.5 19 2.4Z" fill="#e3f8ff" stroke-width="1.5"/><circle cx="24.3" cy="12.8" r="1.15" stroke="none" fill="currentColor"/>`,
  mail: `<g transform="rotate(-8 14 14)"><path fill="var(--wash)" d="M2.6 13C2.6 7.6 3.1 6 9 6h10c5.7 0 6.4 1.4 6.4 7v3c0 5-.9 6-6.4 6H9c-5.7 0-6.4-1.2-6.4-6Z"/>
  <path d="m4.5 20 6.2-6.1m12.8 6.1-6.2-6.1" opacity=".54" stroke-width="1.4"/><path d="m3.6 8.4 7.3 6c2.2 1.8 4 1.8 6.2 0l7.3-6" fill="var(--paper-ink)" />
  <path d="m7.7 9.2 5.3 4" stroke="#fff" stroke-width="1.4"/></g>`,
  expand: `<path d="M4 10V9q0-5 5-5h1m8 0h1q5 0 5 5v1M4 18v1q0 5 5 5h1m8 0h1q5 0 5-5v-1" stroke-width="2.5"/>
  <path d="M9.8 18.2 18 10M11.6 10H18v6.4" stroke="var(--detail)" stroke-width="2.6"/>`,
  arrow: `<path d="M5 22q11-5 16.5-16M9 6.5q6-1.6 13-1-.1 6.5-1.2 12" stroke-width="2.7"/>`,
  close: `<path d="M6 6c3.3 3.1 5.6 6.4 8 8s5.5 5.4 8 8M22 6q-4 4.8-8 8-4.6 3.7-8 8" stroke-width="3.2"/><path d="m17.8 18.1 4.3 4" stroke="var(--detail)" stroke-width="3.2"/>`,
  minus: `<path d="M6 14h16" stroke-width="2.7"/>`,
  plus: `<path d="M6 14h16M14 6v16" stroke-width="2.7"/>`,
  reset: `<path d="M6 10a9 9 0 1 1-1 7m1-13v6h6" stroke-width="2.7"/>`,
  copy: `<g transform="rotate(-9 12 12)"><rect x="3.6" y="3.4" width="14" height="17" rx="4.4" fill="var(--wash)"/></g><path d="M10 12q0-4 4-4h5l5 5v7.8Q24 25 20 25h-6q-4 0-4-4z" fill="var(--paper-ink)"/><path d="M18.7 8.4v2q0 3.1 3.1 3.1h2M14 18h6m-6 3h3" stroke-width="1.5"/>`,
  link: `<g stroke-width="2.7"><path d="m11 9 3.1-3.1a5.7 5.7 0 0 1 8 8L19 17" stroke="var(--detail)"/><path d="m17 19-3.1 3.1a5.7 5.7 0 0 1-8-8L9 11"/><path d="m10.2 17.8 7.6-7.6"/></g>`,
}
function icon(k) {
  return (
    '<svg class="icon icon-' +
    k +
    '" aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round">' +
    icons[k] +
    '</svg>'
  )
}
document
  .querySelectorAll('[data-icon]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)))
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const dialog = $('#project-dialog'),
  panel = $('#panel'),
  collection = $('#collection')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

const themeButton = $('#theme')
themeButton.innerHTML = icon('moon') + icon('sun')
function theme(night) {
  document.body.classList.toggle('night', night)
  $('meta[name="theme-color"]').content = night ? '#050c30' : '#abdfff'
  themeButton.title = themeButton.ariaLabel = night ? 'Switch to light mode' : 'Switch to dark mode'
}
themeButton.onclick = () => {
  document.body.classList.add('cycling')
  theme(!document.body.classList.contains('night'))
}
for (let i = 0; i < 26; i++) {
  const light = document.createElement('i')
  light.style.cssText =
    'left:' +
    ((7 + i * 41.4) % 100) +
    '%;top:' +
    ((23 + i * 17.2) % 100) +
    '%;animation-delay:-' +
    i * 0.7 +
    's;animation-duration:' +
    (4 + (i % 6)) +
    's'
  $('.glints').append(light)
}
const stopSkyPixels = createSkyPixels($('.wall'), dialog, reduced)
if (typeof createCloudSky === 'function') createCloudSky($('.wall'), reduced, dialog)
const stopLens = createCursorLens(dialog, reduced)
const resetMagnets = createMagnets(dialog, reduced)
let reelController
let modalCloseTimer
const workflowViewer = createWorkflowViewer($('#workflow-viewer'), reduced)
function openModal(html, kind = 'plain') {
  clearTimeout(modalCloseTimer)
  stopSkyPixels()
  stopLens()
  resetMagnets()
  reelController?.dispose()
  reelController = null
  dialog.className = kind
  panel.innerHTML = html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = panel.scrollTop = 0
}
function dismiss() {
  if (dialog.classList.contains('closing')) return
  if (reduced.matches) return closeModal()
  dialog.classList.add('closing')
  modalCloseTimer = setTimeout(closeModal, 200)
}
dialog.querySelector('.close').onclick = dismiss
dialog.oncancel = (e) => {
  e.preventDefault()
  dismiss()
}
dialog.onclick = (e) => {
  if (e.target !== dialog) return
  const { left, right, top, bottom } = dialog.getBoundingClientRect()
  if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dismiss()
}
function closeModal() {
  dialog.close()
  stopSkyPixels()
  stopLens()
  resetMagnets()
  reelController?.dispose()
  reelController = null
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  panel.replaceChildren()
}

const symbols = {
  websites: [
    '#62bdff',
    '#2858ef',
    '<circle cx="32" cy="32" r="19"/><ellipse cx="32" cy="32" rx="8" ry="19"/><path d="M14 27h36M14 37h36"/>',
  ],
  apps: [
    '#cfa0ff',
    '#703bea',
    '<rect x="14" y="14" width="15" height="15" rx="4"/><rect x="35" y="35" width="15" height="15" rx="4"/><rect x="14" y="35" width="15" height="15" rx="4"/><path d="M42.5 12q1.2 8.3 9.5 9.5-8.3 1.2-9.5 9.5Q41.3 22.7 33 21.5 41.3 20.3 42.5 12" fill="white" stroke-width="1.6"/>',
  ],
  dashboards: [
    '#4bddbd',
    '#008171',
    '<path d="M17 47V34m15 13V16m15 31V25" stroke-width="9" stroke-linecap="round"/>',
  ],
}
function logo(p) {
  const [top, bottom, lines] = symbols[p.id]
  return `<span class="appicon" aria-hidden="true"><svg viewBox="0 0 64 64"><defs>
    <linearGradient id="icon-${p.id}" x2=".25" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
    <rect x="1" y="1" width="62" height="62" rx="17" fill="url(#icon-${p.id})" stroke="${top}" stroke-width="1.3"/>
    <path d="M6 19Q6 6 20 6H44" stroke="white" stroke-width="2" fill="none" opacity=".36"/>
    <g stroke="white" stroke-width="3" fill="none">${lines}</g></svg></span>`
}
function folder(p, i) {
  const path =
    'M1 40Q1 1 40 1H87C116 1 119 26 145 26H317Q359 26 359 66V249Q359 294 315 294H45Q1 294 1 250Z'
  const prints = ['a', 'b', 'c']
    .map((slot) => {
      const preview = 'assets/' + p.id + '-' + slot + '.svg'
      return (
        '<span aria-hidden="true" class="pic custom insert ' +
        slot +
        '"><img draggable="false" alt="" src="' +
        preview +
        '"></span>'
      )
    })
    .join('')
  const sticker = 'assets/sticker-' + p.id + '.svg'
  return (
    '<span class="back"><svg aria-hidden="true" viewBox="0 0 360 295" preserveAspectRatio="none"><defs><linearGradient id="back' +
    i +
    '" x2="0" y2="1"><stop stop-color="#ffffff" stop-opacity=".85"/><stop offset=".55" stop-color="#e9f2fb"/></linearGradient></defs><path d="' +
    path +
    '" fill="url(#back' +
    i +
    ')" stroke="white" stroke-width="2.3"/></svg></span>' +
    prints +
    '<span class="front">' +
    logo(p) +
    '<span class="text"><strong>' +
    esc(p.title) +
    '</strong></span><span class="expand">' +
    icon('expand') +
    '</span><img class="sticker" alt="" draggable="false" src="' +
    esc(sticker) +
    '"></span>'
  )
}

for (const [i, folderData] of folders.entries()) {
  const b = document.createElement('button')
  b.className = 'project'
  b.setAttribute('aria-haspopup', 'dialog')
  b.innerHTML = folder(folderData, i)
  b.onclick = () => browse(folderData, 0)
  collection.append(b)
}
document
  .querySelectorAll('.resume, .links a')
  .forEach((a) => a.insertAdjacentHTML('beforeend', icon('arrow')))
// Older shared links follow their original projects when the galleries change order.
const projectAliases = new Map([
  ['saas', 'zesty'],
  ['restaurant', 'creatix'],
  ['shop', 'devtown'],
  ['portfolio', 'sundown-studio'],
  ['habit', 'propagande-studio'],
  ['tasks', 'gallery-website'],
  ['student', 'boldo'],
  ['finance', 'remote-dev'],
  ['weather', 'viztrust'],
  ['real-estate', 'estatia'],
])
function browse(group, start) {
  const items = group.projects
  dialog.style.setProperty('--origin', ['20%', '50%', '80%'][folders.indexOf(group)] + ' 60%')
  const progress =
    '<button id="pause" aria-label="Pause gallery"><svg class="meter" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle id="arc" cx="20" cy="20" r="17" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><circle id="bead" cx="37" cy="20" r="2.7" stroke="none"/></svg></button>'

  const details = `<div class="details"><div class="story">
    <span class="overline"></span>
    <h2 id="heading" aria-live="polite"></h2><p></p>
    <div class="project-actions">
      <button class="browse prev" aria-label="Previous project" title="Previous project">${chevron(-1)}</button>
      <button class="browse next" aria-label="Next project" title="Next project">${chevron(1)}</button>
      <span class="category"></span>
      <button id="share" title="Copy project link" aria-label="Copy project link">${icon('link')}</button>
      <a class="launch round" hidden target="_blank" rel="noopener noreferrer">${icon('arrow')}</a>
    </div>
    <span class="copy-status" role="status"></span></div>${progress}</div>`
  const reel = `<section class="reel" tabindex="0" aria-label="Project gallery. Scroll or drag anywhere in this window. Space pauses or resumes. Use the up and down keys to browse.">
    <canvas aria-hidden="true"></canvas>
    <div class="cover-target">
      <a class="cover-action" hidden target="_blank" rel="noopener noreferrer"></a>
      <button class="cover-action" type="button" aria-haspopup="dialog" hidden></button>
    </div>
    <ol class="sr">${items.map((item) => '<li>' + esc(item.title) + '</li>').join('')}</ol>
  </section>`

  openModal(details + reel, 'detail')
  const launch = $('.launch'),
    coverLink = $('a.cover-action'),
    coverButton = $('button.cover-action')
  let activeProject
  coverButton.onclick = (event) => {
    stopLens()
    resetMagnets()
    const controller = reelController
    controller.suspend(true)
    workflowViewer.show(activeProject, event.currentTarget, () => controller.suspend(false))
  }
  function update(index) {
    const item = items[index]
    activeProject = item
    history.replaceState(null, '', '#' + item.id)
    $('.overline').textContent = group.title + ' · ' + (index + 1) + ' / ' + items.length
    $('#heading').textContent = item.title
    $('.story p').textContent = item.description || ''
    $('.category').textContent = item.type || group.title
    const liveLabel = 'Open ' + item.title + ' in a new tab'
    const workflowLabel = 'View ' + item.title + ' workflow'
    const focused = document.activeElement
    for (const link of [launch, coverLink]) {
      link.hidden = !item.liveUrl
      link.ariaLabel = liveLabel
      if (item.liveUrl) link.href = item.liveUrl
      else link.removeAttribute('href')
    }
    launch.title = liveLabel
    coverButton.ariaLabel = workflowLabel
    coverButton.hidden = Boolean(item.liveUrl)
    if (coverLink.hidden && (focused === launch || focused === coverLink)) coverButton.focus({ preventScroll: true })
    if (coverButton.hidden && focused === coverButton) coverLink.focus({ preventScroll: true })
    $('.story').scrollTop = 0
    $('.copy-status').textContent = ''
  }
  update(start)
  reelController = mountReel($('.reel'), items, $('#pause'), reduced, dialog, start, update)
  $('#share').onclick = async (e) => {
    const b = e.currentTarget,
      label = $('.copy-status'),
      url = location.href
    try {
      await navigator.clipboard.writeText(url)
      label.textContent = 'Link copied'
      setTimeout(() => (label.textContent = ''), 2000)
    } catch {
      const el = document.createElement('input')
      el.value = url
      el.readOnly = true
      el.ariaLabel = 'Project link'
      b.parentElement.after(el)
      el.select()
    }
  }
}
const contactAddress = 'rohxama@gmail.com'
function contact() {
  dialog.style.setProperty('--origin', '85% 8%')
  const sticker =
    '<img class="mail-sticker" src="assets/sticker-mail.svg" alt="" draggable="false">'
  openModal(
    '<form method="post"><input name="_honey" type="text" hidden tabindex="-1" autocomplete="off">' +
      sticker +
      '<h2 id="heading">Hey Rohama,</h2><label for="message" class="sr">Your message</label><textarea id="message" name="message" maxlength="1400" rows="4" required placeholder="I wanted to tell you…"></textarea><div class="sign"><label for="email">From</label><input id="email" type="email" required name="email" maxlength="150" placeholder="your@email.com" autocomplete="email"></div><footer><div class="contact-line"><a href="mailto:' +
      contactAddress +
      '">' +
      contactAddress +
      '</a><button id="copyEmail" type="button" aria-label="Copy email address" title="Copy email address">' +
      icon('copy') +
      '</button></div><button class="dark" type="submit">Send message' +
      icon('arrow') +
      '</button></footer><small role="status" id="mailStatus"></small></form>',
    'postcard',
  )
  const form = $('form'),
    status = $('#mailStatus')
  $('#message').oninput = (e) => e.target.setCustomValidity('')
  $('#copyEmail').onclick = async () => {
    try {
      await navigator.clipboard.writeText(contactAddress)
      status.textContent = 'Email address copied.'
    } catch {
      status.textContent = 'Select the address above to copy it.'
    }
  }
  const send = form.querySelector('[type=submit]')
  const message = form.elements.message
  const email = form.elements.email
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (send.disabled || form.elements._honey.value) return
    if (!message.value.trim()) {
      message.setCustomValidity('Please write a message.')
      message.reportValidity()
      return
    }
    if (!form.reportValidity()) return
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 20000)
    send.disabled = message.readOnly = email.readOnly = true
    send.firstChild.textContent = 'Sending…'
    status.textContent = 'Sending your message to Rohama…'
    try {
      const response = await fetch('https://formsubmit.co/ajax/' + contactAddress, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        credentials: 'omit',
        signal: controller.signal,
        body: JSON.stringify({
          email: email.value.trim(),
          message: message.value.trim(),
          _subject: 'Portfolio enquiry for Rohama',
          _honey: ''
        })
      })
      const result = await response.json()
      if (/activat|confirm your email/i.test(result.message || '')) {
        status.textContent = 'This form is awaiting activation. Please email Rohama directly using the address above.'
        return
      }
      if (!response.ok || ![true, 'true'].includes(result.success)) throw Error('Unconfirmed')
      form.reset()
      status.textContent = 'Thanks! Your message was submitted to Rohama.'
    } catch {
      status.textContent = 'Couldn’t confirm submission. Your message is still here. Try again or email Rohama directly.'
    } finally {
      clearTimeout(timeout)
      send.disabled = message.readOnly = email.readOnly = false
      send.firstChild.textContent = 'Send message'
    }
  }
}
$('#contact').onclick = contact

function chevron(direction) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 15L12 9L18 15" transform="rotate(${direction === -1 ? 0 : 180} 12 12)" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}
function about() {
  dialog.style.setProperty('--origin', '70% 10%')
  openModal(
    `<img class="portrait" src="assets/rohama.webp" width="100" height="100" alt="Rohama Salfi">
    <h2 id="heading">Rohama Salfi</h2>
    <p>I’m a software engineer who enjoys building digital products from the ground up. I love solving complex problems, exploring new technologies, and creating experiences that feel effortless to use.</p>
    <p>Currently building at <a class="bio-accent" href="https://darbaancore.com/" target="_blank" rel="noopener noreferrer">Darbaan Core</a>, based in <a class="bio-accent" href="https://www.google.com/maps/search/?api=1&amp;query=Lahore%2C%20Pakistan" target="_blank" rel="noopener noreferrer">Lahore</a>, Pakistan.</p>
    <a class="dark" target="_blank" rel="noopener" href="assets/resume.pdf">View résumé ${icon('arrow')}</a>`,
    'profile',
  )
}
$('#about').onclick = $('.mobile-about').onclick = about
function route() {
  workflowViewer.close(true)
  const slug = location.hash.slice(1)
  const id = projectAliases.get(slug) || slug
  if (id === 'about') return about()
  if (id === 'contact') return contact()
  for (const group of folders) {
    const i = group.projects.findIndex((project) => project.id === id)
    if (i >= 0) return browse(group, i)
  }
  if (dialog.open) dismiss()
}
window.addEventListener('hashchange', route)
route()
