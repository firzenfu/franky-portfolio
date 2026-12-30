// All distances are measured in thousandths of the viewport. The water
// advances with scroll alone so reversing mid-wave retraces the same edge.
export const submerged = .8

function ease(from: number, to: number, progress: number) {
  const t = Math.max(0, Math.min(1, (progress - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export const assembly = (progress: number) => ease(.17, .875, progress)

export function waterline(progress: number) {
  if (progress <= .05) return { clip: 'inset(100% 0 0 0)', crest: '', wake: '', offset: '100%' }
  if (progress >= submerged) return { clip: 'none', crest: '', wake: '', offset: '0%' }
  const height = 1115 - 1290 * ease(.04, .89, progress)
  const phase = progress * Math.PI
  const mask = [], crest = [], wake = []
  for (let i = 0; i <= 80; i++) {
    const x = i / 80
    const y = height + 140 * (.5 - x) + 21 * Math.sin(9 * x + phase * 2)
      + 9 * Math.sin(19 * x - phase * 3) + 3 * Math.sin(61 * x + phase * 5)
    const line = Math.round(y * 10) / 10
    const drift = 6 + 9 * Math.sin(17 * x + phase * 3) + 3 * Math.sin(57 * x - phase)
    mask.push(`${i * 1.25}% ${(line / 10).toFixed(2)}%`)
    crest.push(`${i * 12.5} ${line}`)
    wake.push(`${i * 12.5} ${(line + drift).toFixed(1)}`)
  }
  return {
    clip: `polygon(${mask.join(',')},100% 100%,0 100%)`,
    crest: 'M' + crest.join(' '),
    wake: 'M' + wake.join(' '),
    offset: Math.min(1000, Math.max(0, height - 97)) / 10 + '%',
  }
}
