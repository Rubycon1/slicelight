const get = (id) => document.getElementById(id)
const video = document.querySelector('video')
const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const panel = document.querySelector('fieldset')
const start = get('start'),
  end = get('end'),
  seek = get('seek')
const statusLine = document.querySelector('[role=status]')
let audio, audioOut
let localUrl, downloadUrl

function setBusy(busy) {
  panel.disabled = seek.disabled = get('play').disabled = busy
}

// Draw the same center crop and lettering for preview and recording.
function draw() {
  if (video.readyState < 2) return
  const { width, height } = canvas
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight)
  const w = video.videoWidth * scale,
    h = video.videoHeight * scale
  ctx.drawImage(video, (width - w) / 2, (height - h) / 2, w, h)
  const caption = get('caption').value.trim()
  const y = [0.16, 0.5, 0.84][get('position').selectedIndex] * height
  ctx.save()
  ctx.font = 'italic bold ' + Math.round(width * 0.1) + 'px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = get('color').value
  ctx.shadowColor = '#290f38bb'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 4
  const factor = Math.min(1, (width * 0.88) / ctx.measureText(caption).width)
  ctx.translate(width / 2, y)
  ctx.scale(factor, factor)
  ctx.fillText(caption, 0, 0)
  ctx.restore()
  seek.value = video.currentTime
  document.querySelector('time').textContent =
    video.currentTime.toFixed(1) + ' / ' + video.duration.toFixed(1) + 's'
}

function updateTrim() {
  for (const input of [start, end]) {
    document.querySelector('output[for="' + input.id + '"]').value =
      Number(input.value).toFixed(1) + 's'
  }
  get('duration').value = (end.value - start.value).toFixed(1) + 's'
}

function ready() {
  if (!Number.isFinite(video.duration) || video.duration < 0.1) {
    statusLine.textContent = 'Vyberte video dlouhé alespoň 0,1 s se známou délkou.'
    return
  }
  const duration = Math.floor(video.duration * 10) / 10
  start.max = end.max = seek.max = duration
  start.value = 0
  end.value = duration
  get('size').textContent = video.videoWidth + ' × ' + video.videoHeight
  statusLine.textContent = 'Zpracování probíhá jen na tomto zařízení.'
  setBusy(false)
  updateTrim()
  draw()
}
video.onloadeddata = ready
// Blob URLs keep seeking reliable even when a static host ignores range requests.
if (location.protocol === 'file:') {
  video.src = 'ridge.mp4'
} else {
  fetch('ridge.mp4')
    .then((response) => response.blob())
    .then((blob) => {
      if (!localUrl) {
        localUrl = URL.createObjectURL(blob)
        video.src = localUrl
      }
    })
    .catch(() => {
      if (!localUrl) statusLine.textContent = 'Začněte otevřením videa.'
    })
}
video.onerror = () => {
  setBusy(true)
  statusLine.textContent = 'Soubor se nepodařilo načíst. Zkuste MP4 nebo WebM, které váš prohlížeč podporuje.'
}
get('open').onclick = () => get('file').click()
get('file').onchange = () => {
  const file = get('file').files[0]
  if (!file) return
  video.pause()
  setBusy(true)
  get('save').hidden = true
  if (localUrl) URL.revokeObjectURL(localUrl)
  localUrl = URL.createObjectURL(file)
  get('name').textContent = file.name
  // Loading a video from file: may have tainted the previous canvas.
  canvas.width = canvas.width
  video.src = localUrl
  get('file').value = ''
}

for (const button of document.querySelectorAll('.formats button')) {
  button.onclick = () => {
    panel.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', 'false')
    button.setAttribute('aria-pressed', 'true')
    const [x, y] = button.textContent.split(':').map(Number)
    canvas.width = x > y ? 960 : 540
    canvas.height = x < y ? 960 : 540
    draw()
  }
}
for (const id of ['caption', 'color', 'position']) get(id).oninput = draw
for (const input of [start, end, seek]) {
  input.oninput = () => {
    video.pause()
    if (Number(start.value) >= Number(end.value)) {
      if (input === start) start.value = end.value - 0.1
      else end.value = Number(start.value) + 0.1
    }
    updateTrim()
    video.currentTime = input.value
  }
}
video.onseeked = draw
function tick() {
  draw()
  if (video.currentTime >= Number(end.value)) video.pause()
  if (!video.paused) requestAnimationFrame(tick)
}
video.onplay = () => {
  get('play').textContent = 'Ⅱ'
  get('play').setAttribute('aria-label', 'Pozastavit')
  requestAnimationFrame(tick)
}
video.onpause = () => {
  get('play').textContent = '▶'
  get('play').setAttribute('aria-label', 'Přehrát')
}
get('play').onclick = () => {
  if (!video.paused) return video.pause()
  if (video.currentTime < Number(start.value) || video.currentTime >= Number(end.value))
    video.currentTime = start.value
  video.play()
}

function record(stream) {
  const recorder = new MediaRecorder(stream)
  const parts = []
  return new Promise((resolve, reject) => {
    recorder.ondataavailable = (event) => {
      if (event.data.size) parts.push(event.data)
    }
    recorder.onstop = () => resolve(new Blob(parts, { type: recorder.mimeType }))
    recorder.onerror = reject
    video.addEventListener(
      'pause',
      () => {
        if (recorder.state !== 'inactive') recorder.stop()
      },
      { once: true },
    )
    video.addEventListener('playing', () => recorder.start(), { once: true })
    video.play().catch(reject)
  })
}

get('export').onclick = async () => {
  if (!localUrl) {
    statusLine.textContent =
      'Vyberte ridge.mp4 tlačítkem Otevřít video, nebo použijte lokální server, aby šlo ukázku nahrát.'
    return
  }
  if (!window.MediaRecorder || !canvas.captureStream) {
    statusLine.textContent = 'Tento prohlížeč neumí nahrávat klipy. Zkuste aktuální Chrome.'
    return
  }
  video.pause()
  get('open').disabled = true
  setBusy(true)
  get('save').hidden = true
  statusLine.textContent =
    'Nahrává se v reálném čase. Nechte tuto kartu zobrazenou, dokud nezačne stahování.'
  let stream
  try {
    if (!audio) {
      audio = new AudioContext()
      const source = audio.createMediaElementSource(video)
      audioOut = audio.createMediaStreamDestination()
      source.connect(audioOut)
      source.connect(audio.destination)
    }
    await audio.resume()
    await new Promise((resolve) => {
      video.addEventListener('seeked', resolve, { once: true })
      video.currentTime = start.value
    })
    stream = canvas.captureStream(30)
    stream.addTrack(audioOut.stream.getAudioTracks()[0].clone())
    const blob = await record(stream)
    if (!blob.size || video.currentTime < end.value - 0.1) throw Error('Incomplete recording')
    const link = get('save')
    if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    downloadUrl = URL.createObjectURL(blob)
    link.href = downloadUrl
    link.download = 'slicelight.' + (blob.type.includes('mp4') ? 'mp4' : 'webm')
    link.hidden = false
    link.click()
    statusLine.textContent = 'Klip je hotový.'
  } catch {
    statusLine.textContent =
      'Nahrávání se nezdařilo. Zkuste kratší klip nebo editor otevřít na localhostu v Chrome.'
  } finally {
    stream?.getTracks().forEach((track) => track.stop())
    get('open').disabled = false
    setBusy(false)
  }
}

// Installable app: Chrome shows its install prompt through beforeinstallprompt.
const installBtn = get('install')
const installHint = get('installHint')
let installPrompt
const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone
if (standalone) {
  installHint.textContent = 'Aplikace je nainstalovaná a funguje offline.'
} else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
  installHint.textContent =
    'Instalace na iPhone nebo iPad: v menu prohlížeče zvolte Sdílet → Přidat na plochu.'
}
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  installPrompt = event
  installBtn.hidden = false
  installHint.textContent = 'Nainstalujte aplikaci do zařízení a používejte ji i offline.'
})
installBtn.onclick = async () => {
  if (!installPrompt) return
  installBtn.disabled = true
  await installPrompt.prompt()
  await installPrompt.userChoice
  installPrompt = null
  installBtn.disabled = false
  installBtn.hidden = true
}
window.addEventListener('appinstalled', () => {
  installPrompt = null
  installBtn.hidden = true
  installHint.textContent = 'Aplikace je nainstalovaná a funguje offline.'
})

// Service worker caches the app so it opens without a connection.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}))
}
