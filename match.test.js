const test = require('node:test')
const assert = require('node:assert/strict')
const { Match, STEP, LENGTH, HALF, NET } = require('./match')

function advance(game, until, move = 0) {
  for (let i = 0; i < 600; i++) {
    if (until()) return
    game.step(STEP, move)
  }
  assert.fail('Expected event did not happen within five seconds')
}

for (const server of [0, 1]) {
  test(`server ${server} bounces on both halves and receives a legal return`, () => {
    const game = new Match(undefined, () => 0.5)
    if (server) game.score = [1, 1]
    game.ready()
    game.action()
    advance(game, () => game.phase === 'play')
    assert.equal(game.striker, server)
    advance(game, () => game.bounces === 1)
    assert.equal(game.ball.z < LENGTH / 2, !server)
    advance(game, () => game.bounces === 2)
    assert.equal(game.ball.z < LENGTH / 2, !!server)
    advance(game, () => game.rally === 2)
    assert.equal(game.striker, 1 - server)
    advance(game, () => game.bounces === 1)
    assert.equal(game.ball.z < LENGTH / 2, !server)
    advance(game, () => game.rally === 3)
  })
}

test('a missed return gives exactly one point and resets the rally', () => {
  const game = new Match(undefined, () => 0.5)
  game.action()
  advance(game, () => game.phase === 'point', HALF)
  assert.deepEqual(game.score, [0, 1])
  advance(game, () => game.phase === 'ready')
  assert.deepEqual(game.score, [0, 1])
  assert.equal(game.rally, 0)
})

test('net and wide serves both cost the striker a point', () => {
  for (const fault of [{ z: LENGTH / 2 - 0.001, y: NET / 2 }, { x: HALF + 0.2 }]) {
    const game = new Match(undefined, () => 0.5)
    game.action()
    advance(game, () => game.phase === 'play')
    Object.assign(game.ball, fault)
    advance(game, () => game.phase === 'point')
    assert.deepEqual(game.score, [0, 1])
  }
})

test('a timed smash goes faster and can beat the computer', () => {
  function rally(smash) {
    const game = new Match(undefined, () => 0.97)
    game.score = [1, 1]
    game.ready()
    advance(game, () => game.phase === 'play' && game.ball.z < 0.4, 0.74)
    if (smash) game.action()
    advance(game, () => game.rally === 2, 0.74)
    return game
  }
  const quick = rally(true)
  assert.ok(quick.ball.vz > rally(false).ball.vz)
  advance(quick, () => quick.phase === 'point')
  assert.equal(quick.winner, 0)
})

test('service rotates every two points, then every point at deuce, win by two', () => {
  const game = new Match()
  for (let i = 0; i < 20; i++) {
    assert.equal(game.server, Math.floor(i / 2) % 2)
    game.point(i % 2)
  }
  assert.equal(game.server, 0)
  game.point(1)
  assert.equal(game.phase, 'point')
  assert.equal(game.server, 1)
  game.point(1)
  assert.equal(game.phase, 'over')
  assert.deepEqual(game.score, [10, 12])
  game.action()
  assert.equal(game.phase, 'ready')
  assert.deepEqual(game.score, [0, 0])
})
