const el = id => document.getElementById(id)
const scene = el('scene')
const court = el('court')
const action = el('action')
const keys = new Set()
let paused = false
let soundOn = true
let audio

function enableAudio() {
  if (!soundOn) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}

function playSound(kind) {
  if (!soundOn || !audio) return
  const tone = audio.createOscillator()
  const gain = audio.createGain()
  const start = audio.currentTime
  const end = start + (kind === 'point' ? 0.25 : 0.08)
  tone.frequency.value = { hit: 470, smash: 340, bounce: 840, point: 660 }[kind]
  tone.frequency.exponentialRampToValueAtTime(kind === 'point' ? 880 : 155, end)
  gain.gain.setValueAtTime(0.12, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  tone.connect(gain).connect(audio.destination)
  tone.start()
  tone.stop(end)
}

let game = new Match(playSound)
let target = game.player

function updateHUD() {
  const { phase, winner, server, score } = game
  el('home').textContent = score[0]
  el('away').textContent = score[1]
  el('you').classList.toggle('serve', !server && phase !== 'over')
  el('bot').classList.toggle('serve', !!server && phase !== 'over')
  court.classList.toggle('playing', !paused && (phase === 'play' || phase === 'toss'))
  el('pause').setAttribute('aria-pressed', paused)
  el('pause').disabled = phase === 'over'
  const label = paused ? 'Tiếp tục' : 'Tạm dừng'
  el('pause').title = label + ' (Esc)'
  el('pause').setAttribute('aria-label', label)
  const message = paused ? 'Tạm dừng'
    : phase === 'over' ? (winner ? 'Máy thắng' : 'Bạn thắng!')
    : phase === 'point' ? (winner ? 'Máy +1' : 'Bạn +1')
    : phase === 'ready' && server ? 'Máy giao bóng' : ''
  el('message').textContent = message
  el('prompt').classList.toggle('notice', !!message)
  action.hidden = !(paused || phase === 'over' || (phase === 'ready' && !server))
  action.querySelector('span').textContent = paused ? 'Tiếp tục' : phase === 'over' ? 'Trận mới' : 'Giao bóng'
}

function togglePause() {
  if (game.phase === 'over') return
  paused = !paused
  keys.clear()
  updateHUD()
}

function act() {
  enableAudio()
  if (paused) return togglePause()
  game.action()
  if (game.phase === 'ready') target = game.player
  updateHUD()
}

// A mouse click on the toolbar should leave Space available for the next shot.
document.querySelector('nav').addEventListener('mousedown', event => event.preventDefault())
el('audio').onclick = () => {
  soundOn = !soundOn
  el('audio').setAttribute('aria-pressed', soundOn)
  enableAudio()
}
el('pause').onclick = togglePause
el('reset').onclick = () => {
  game = new Match(playSound)
  target = game.player
  paused = false
  keys.clear()
  updateHUD()
}
action.onclick = act

court.addEventListener('pointermove', event => {
  if (paused || !['ready', 'play'].includes(game.phase)) return
  const box = scene.getBoundingClientRect()
  target = ((event.clientX - box.left) * 1440 / box.width - 720) / 660
})
court.addEventListener('pointerdown', event => {
  if (event.button === 0 && !event.target.closest('button') && !paused) act()
})
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  if (event.code === 'Space') {
    if (event.target.closest('nav button') && event.target.matches(':focus-visible')) return
    event.preventDefault()
    if (!event.repeat) act()
  } else if (event.code === 'Escape' && !event.repeat) togglePause()
  else if (!paused) keys.add(event.code)
})
window.addEventListener('keyup', event => keys.delete(event.code))
window.addEventListener('blur', () => {
  keys.clear()
  if (!paused && (game.phase !== 'ready' || game.server)) togglePause()
})

function move(id, x, y, scale = 1, angle = 0) {
  el(id).setAttribute('transform', `translate(${x} ${y}) scale(${scale}) rotate(${angle})`)
}

// Sleeve sprites run down the local Y axis, with joints 100 units apart.
function sleeve(id, fromX, fromY, toX, toY) {
  const dx = toX - fromX
  const dy = toY - fromY
  const angle = Math.atan2(-dx, dy) * 180 / Math.PI
  el(id).setAttribute('transform', `translate(${fromX} ${fromY}) rotate(${angle}) scale(1 ${Math.hypot(dx, dy) / 100})`)
}

// Two equal arm segments meet at the elbow, with the hand anchored to the grip.
function arm(id, shoulder, x, y) {
  const dx = x - shoulder
  const distance = Math.max(1, Math.hypot(dx, y))
  const bend = Math.sqrt(Math.max(0, 103 ** 2 - distance ** 2 / 4)) / distance * (shoulder > 0 ? 1 : limit(dx / 90, 1))
  const ex = shoulder + dx / 2 - y * bend
  const ey = y / 2 + dx * bend
  if (id.startsWith('cpu')) {
    sleeve(id + 'Upper', shoulder, 0, ex, ey)
    sleeve(id + 'Lower', ex, ey, x, y)
    return
  }
  el(id).setAttribute('d', `M${shoulder} 0L${ex} ${ey}L${x} ${y}`)
  el(id + 'Sleeve').setAttribute('d', `M${shoulder} 0L${(shoulder + ex) / 2} ${ey / 2}`)
  el(id + 'Band').setAttribute('d', `M${x} ${y}l${(ex - x) * 0.32} ${(ey - y) * 0.32}`)
}

function athlete(id, batX, batY, swing, serve, time, reach) {
  const front = id === 'cpu'
  const scale = front ? 0.57 : 1
  const facing = front ? -1 : 1
  const bodyX = front ? batX + 225 * scale : Math.max(0.38 * batX, batX - 288)
  const lean = swing * 7 + (front ? game.cpu : game.player) * 9 * facing
  const bodyY = (front ? 269 : 626) + scale * (Math.sin(time * 0.004 + facing) * 3 - swing * 13)
  el(id + 'Body').setAttribute('transform', `translate(${bodyX} ${bodyY}) scale(${scale * facing} ${scale})`)
  move(id + 'Torso', 0, 0, 1, -lean)
  move(id + 'Head', 0, 0, 1, limit((game.ball.x - (front ? game.cpu : game.player)) * 10, 9))
  // Let the wrist reach off-centre hits while the body follows the controls.
  const offset = (game.ball.x - (front ? game.cpu : game.player)) * facing
  const contact = reach * Math.max(0, 1 - Math.max(0, Math.abs(offset) - 0.18) * 16)
  const x = (batX - bodyX) * facing / scale + offset * contact * 310 - 35 * swing * (1 - reach)
  const y = (batY - bodyY) / scale
  const angle = limit((x - 154) * 0.48, 49) - swing * 21
  const radians = angle * Math.PI / 180
  const size = 0.77
  move(id, x, y, size, angle)
  arm(id + 'Arm', 70, x - Math.sin(radians) * 140 * size, y + Math.cos(radians) * 140 * size)

  const rest = -185 + 25 * swing
  const hold = front ? 97 : (720 + game.ball.x * 660 - bodyX)
  const handX = rest + (hold - rest) * serve
  const handY = (25 - swing * 65) * (1 - serve) + (front ? 29 : -9) * serve
  if (front) {
    el('serveHand').setAttribute('opacity', serve)
    el('balanceHand').setAttribute('opacity', 1 - serve)
  }
  const wrist = front ? handX + 15 - 51 * serve : handX
  arm(id + 'Free', -70, wrist, handY)
  move(id + 'Palm', handX, handY, 1, front ? 0 : (serve - 1) * 124)
}

function draw(time) {
  const b = game.ball
  const t = b.z / LENGTH
  const scale = 1 / (1 + 1.08 * t)
  const x = 720 + b.x * 660 * scale
  const floor = 710 - 790 * t * scale
  const height = b.y * 590 + 21
  const waiting = game.phase === 'ready'
  const bounce = waiting ? Math.sin(time * 0.004) * 7 : 0
  move('shadow', x, floor - 4, scale)
  move('ball', x, floor - (height + bounce) * scale, scale)
  const near = t < 0.5
  if (near && el('ball').nextElementSibling) scene.append(el('ball'))
  if (!near && el('ball').nextElementSibling !== el('net')) scene.insertBefore(el('ball'), el('net'))

  // Track height automatically near contact. The player controls lateral aim.
  const playerX = 720 + game.player * 660
  const cpuX = 720 + game.cpu * 660 / 2.08
  const reach = waiting ? 0 : Math.max(0, 1 - t * 4)
  const farReach = waiting ? 0 : Math.max(0, 1 - (1 - t) * 4)
  const swing = Math.sin(Math.PI * game.swing / 0.46)
  const serve = waiting ? 1 : game.phase === 'toss' ? game.timer / 0.3 : 0
  const playerServe = game.server ? 0 : serve
  const serveX = playerServe ? x + 145 * playerServe : playerX
  athlete('player', serveX, 582 - reach * (height - 128) - swing * 12, swing,
    playerServe, time, reach * (1 - playerServe))
  const cpuServe = game.server ? serve : 0
  athlete('cpu', cpuX - 73 * cpuServe, 255 - farReach * (height / 2.08 - 75),
    game.cpuSwing / 0.28, cpuServe, time, farReach * (1 - cpuServe))
}

let last = performance.now()
let elapsed = 0
function frame(now) {
  if (!paused) {
    elapsed += Math.min(0.1, (now - last) / 1000)
    while (elapsed >= STEP) {
      const direction = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
      if (direction) target = game.player + direction * STEP * 2.1
      const previous = game.phase
      game.step(STEP, target)
      if (previous !== game.phase) {
        if (game.phase === 'ready') target = game.player
        updateHUD()
      }
      elapsed -= STEP
    }
    draw(now)
  }
  last = now
  requestAnimationFrame(frame)
}
updateHUD()
draw(last)
requestAnimationFrame(frame)
