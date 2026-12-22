export const milestones = [
  { pull: 11, label: 'Impact page', color: 'var(--signal)', x: 176, y: 145 },
  { pull: 19, label: 'Brand kit and mobile carousels', color: 'var(--violet)', x: 425, y: 103 },
  { pull: 22, label: 'Giveth donation link', color: 'var(--warm)', x: 722, y: 148 },
];

const traces = [
  'M0 145 H176',
  'M176 145 H284 L326 103 H425',
  'M425 103 H526 L571 148 H722',
  'M722 148 H839 L886 103 H920',
];

export function circuit(reduced = false) {
  const wire = traces.map(path => `<path d="${path}" pathLength="1"/>`).join('');
  const live = traces.map((path, i) => `<path class="trace trace-${i}" d="${path}" pathLength="1"
    stroke="${milestones[Math.min(i, 2)].color}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="920" height="245" viewBox="0 0 920 245" role="img" aria-labelledby="title description">
<title id="title">Tech &amp; Sun release circuit</title>
<desc id="description">Three merged website contributions: the Impact page, the brand kit and mobile carousels, and the Giveth donation link.</desc>
<style>
  svg { --paper:#f7ecd5; --ink:#242037; --grid:#dcd0ba; --signal:#3a20ac; --violet:#6539ba; --warm:#ab3522; }
  @media (prefers-color-scheme: dark) {
    svg { --paper:#191729; --ink:#f6ead1; --grid:#34304a; --signal:#deee76; --violet:#c4a3ff; --warm:#ff9173; }
  }
  .trace { stroke-dasharray:1; stroke-dashoffset:0; }
  ${reduced ? '' : `
  @media (prefers-reduced-motion: no-preference) {
    .trace { animation: transmit 5.2s cubic-bezier(.3,0,.24,1) 2; animation-delay:var(--delay,0s); }
    .trace-1 { --delay:.55s; }
    .trace-2 { --delay:1.24s; }
    .trace-3 { --delay:1.94s; }
    .node { transform-box:fill-box;transform-origin:center; animation: connect 5.2s ease-out 2; animation-delay:var(--delay); }
    .trace,.node { animation-fill-mode: backwards; }
  }
  @keyframes transmit {
    0% {stroke-dashoffset:1}
    16%, 89% {stroke-dashoffset:0}
    100% {stroke-dashoffset:0}
  }
  @keyframes connect {
    0%,8% { opacity:0; transform:scale(.62) }
    19% { opacity:1; transform:scale(1.11) }
    26%,100% { opacity:1; transform:scale(1) }
  }`}
</style>
<defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="var(--grid)"/></pattern></defs>
<path d="M0 0H920V245H0Z" fill="var(--paper)"/>
<path d="M0 0H920V245H0Z" fill="url(#grid)"/>
<path d="M0 9H920" stroke="var(--ink)" stroke-width="18"/>
<text x="34" y="65" fill="var(--ink)" font-size="41" font-weight="800" letter-spacing="-1.7" font-family="system-ui,sans-serif">Tech &amp; Sun / Release circuit</text>
<g fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke="var(--grid)">${wire}</g>
<g fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${live}</g>
${milestones.map(({ x, y, color, pull }, i) => `<g>
  <path d="M${x} ${y + 22} V${y + 39}" stroke="${color}" stroke-width="2"/>
  <rect x="${x - 20}" y="${y - 20}" width="40" height="40" rx="1" fill="var(--paper)" stroke="${color}" stroke-width="3" transform="rotate(45 ${x} ${y})"/>
  <rect class="node" style="--delay:${[.37, .98, 1.65][i]}s" x="${x - 11}" y="${y - 11}" width="22" height="22" fill="${color}"/>
  <text x="${x}" y="${y + 72}" text-anchor="middle" fill="var(--ink)" font-size="31" font-weight="700" font-family="ui-monospace,monospace">#${pull}</text>
</g>`).join('')}
</svg>\n`;
}
