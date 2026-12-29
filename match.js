// Metres, seconds. z runs from the player's end to the computer's end.
const LENGTH = 2.74
const HALF = 0.7625
const NET = 0.1525
const GRAVITY = 5.6 // Slow-motion arcade timing
const BOUNCE = 0.84
const STEP = 1 / 120
const limit = (x, max) => Math.max(-max, Math.min(max, x))

class Match {
  constructor(sound = () => {}, random = Math.random) {
    this.sound = sound
    this.random = random
    this.score = [0, 0]
    this.ready()
  }

  get server() {
    const total = this.score[0] + this.score[1]
    return total < 20 ? Math.floor(total / 2) % 2 : total % 2
  }

  ready() {
    this.phase = 'ready'
    this.player = this.server ? 0 : 0.22
    this.cpu = -0.12
    this.ball = { x: this.server ? this.cpu : 0, y: 0.18, z: this.server * LENGTH }
    this.swing = this.cpuSwing = this.rally = 0
    this.timer = 1.25
    this.reaction = 0
  }

  action() {
    if (this.phase === 'over') {
      this.score = [0, 0]
      this.ready()
    } else if (this.phase === 'ready' && !this.server) this.toss()
    else if (this.phase === 'play' && this.swing <= 0) this.swing = 0.46
  }

  toss() {
    this.phase = 'toss'
    this.timer = 0.3
    this.ball.vy = 1.5
  }

  hit(side, serve = false) {
    const b = this.ball
    const fast = !side && !serve && this.swing > 0.17
    const duration = serve ? 1.18 : fast ? 0.81 : Math.max(0.94, 1.14 - this.rally * 0.018)
    this.phase = 'play'
    this.striker = side
    this.serving = serve
    this.bounces = 0
    this.rally++
    if (side) this.cpuSwing = 0.28
    else this.swing = 0.16

    // Aim across the table. Off-centre contact steers the return.
    const target = side ? (this.random() * 2 - 1) * 0.68
      : serve ? -b.x * 0.8 : limit(-b.x * 0.65 + (b.x - this.player) * 4, 0.71)
    b.vx = (target - b.x) / duration
    b.vz = (side ? -1 : 1) * LENGTH / duration
    b.z = side * LENGTH
    if (serve) {
      // Solve for two bounces, at 24% and 78% of the flight.
      const first = duration * 0.24
      const impact = GRAVITY * duration * 0.54 / (2 * BOUNCE)
      b.vy = GRAVITY * first - impact
      b.y = impact * first - GRAVITY * first * first / 2
    } else {
      const time = duration * 0.68
      b.vy = GRAVITY * time / 2 - b.y / time
    }
    if (!side) {
      this.reaction = 0.22 + this.random() * 0.13
      const error = 0.1 + Math.min(this.rally * 0.012, 0.13) + (fast ? 0.07 : 0)
      this.goal = limit(target + (this.random() * 2 - 1) * error, HALF + 0.06)
    }
    this.sound(fast ? 'smash' : 'hit')
  }

  point(winner) {
    this.winner = winner
    const points = ++this.score[winner]
    this.phase = points >= 11 && points - this.score[1 - winner] >= 2 ? 'over' : 'point'
    this.timer = 1.15
    this.sound('point')
  }

  step(dt, move) {
    if (this.phase === 'over') return
    this.timer -= dt
    if (this.phase === 'point') {
      if (this.timer <= 0) this.ready()
      return
    }
    if (this.phase === 'toss') {
      this.ball.y += (this.ball.vy - GRAVITY * dt / 2) * dt
      this.ball.vy -= GRAVITY * dt
      if (!this.server) this.player += limit(this.ball.x - this.player, dt)
      if (this.timer <= 0) this.hit(this.server, true)
      return
    }
    this.player = limit(this.player + limit(move - this.player, dt * 3.8), HALF + 0.06)
    if (this.phase === 'ready') {
      if (this.server && this.timer <= 0) this.toss()
      if (!this.server) this.ball.x = limit(this.player - 0.22, 0.67)
      return
    }
    this.swing = Math.max(0, this.swing - dt)
    this.cpuSwing = Math.max(0, this.cpuSwing - dt)
    this.reaction -= dt
    if (!this.striker && this.reaction <= 0) {
      this.cpu += limit(this.goal - this.cpu, dt * Math.max(0.82, 1.23 - this.rally * 0.039))
    } else if (this.striker) {
      this.cpu += limit(-this.cpu, dt * 0.56)
    }

    const b = this.ball
    const oldZ = b.z
    b.x += b.vx * dt
    b.z += b.vz * dt
    b.y += (b.vy - GRAVITY * dt / 2) * dt
    b.vy -= GRAVITY * dt
    const receiver = 1 - this.striker
    if ((oldZ < LENGTH / 2) !== (b.z < LENGTH / 2) && b.y < NET) {
      return this.point(receiver)
    }
    const required = this.serving ? 2 : 1
    if (b.y <= 0) {
      if (this.bounces === required) return this.point(this.striker)
      const half = b.z < LENGTH / 2 ? 0 : 1
      const expected = this.serving && !this.bounces ? this.striker : receiver
      if (half !== expected || Math.abs(b.x) > HALF || b.z < 0 || b.z > LENGTH) {
        return this.point(receiver)
      }
      this.bounces++
      b.y = -b.y * BOUNCE
      b.vy *= -BOUNCE
      this.sound('bounce')
    }
    if (b.z >= LENGTH || b.z <= 0) {
      if (this.bounces !== required) return this.point(receiver)
      const distance = Math.abs(b.x - (receiver ? this.cpu : this.player))
      if (distance > (receiver ? 0.15 : 0.18)) return this.point(this.striker)
      this.hit(receiver)
    }
  }
}

if (typeof module !== 'undefined') module.exports = { Match, STEP, LENGTH, HALF, NET }
