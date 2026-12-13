export function soundtrack(player) {
  const sources = [player.src, 'assets/chase-2.mp3']
  let track = 0,
    active = false
  player.volume = 0.24
  function play() {
    active = true
    player.play().catch((error) => {
      if (error.name !== 'AbortError')
        console.warn('Hudba se nespustila', error)
    })
  }
  player.onended = () => {
    track = (track + 1) % sources.length
    player.src = sources[track]
    if (active) play()
  }
  return {
    play,
    pause() {
      active = false
      player.pause()
    },
    restart() {
      track = 0
      player.src = sources[track]
    },
  }
}
