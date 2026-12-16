import { element, svgElement } from '../utils/dom'

// Logo Auto-Check : une flèche d'entrée vers un état final (double cercle) validé, surmonté d'une boucle.
export function creerLogoSvg(taille = 40): SVGSVGElement {
  const svg = svgElement('svg', {
    viewBox: '0 0 64 64', width: String(taille), height: String(taille), class: 'logo-svg', 'aria-hidden': 'true', focusable: 'false',
  })
  const defs = svgElement('defs')
  const degrade = svgElement('linearGradient', { id: 'logo-degrade', x1: '0', y1: '0', x2: '1', y2: '1' })
  degrade.append(
    svgElement('stop', { offset: '0', 'stop-color': '#2F6FD0' }),
    svgElement('stop', { offset: '1', 'stop-color': '#14376A' }),
  )
  defs.append(degrade)
  svg.append(
    defs,
    svgElement('rect', { width: '64', height: '64', rx: '16', fill: 'url(#logo-degrade)' }),
    svgElement('path', { d: 'M8 37 H17', stroke: '#FFFFFF', 'stroke-width': '3.4', 'stroke-linecap': 'round', fill: 'none' }),
    svgElement('path', { d: 'M16 32.2 L22 37 L16 41.8 Z', fill: '#FFFFFF' }),
    svgElement('path', {
      d: 'M33.5 22.6 C 29 10.5, 47 10.5, 42.5 22.6', stroke: '#FFFFFF', 'stroke-width': '3', fill: 'none', 'stroke-linecap': 'round', opacity: '0.85',
    }),
    svgElement('path', { d: 'M39.6 21.4 L43.4 24.2 L44.6 19.6 Z', fill: '#FFFFFF', opacity: '0.85' }),
    svgElement('circle', { cx: '38', cy: '37', r: '14', stroke: '#FFFFFF', 'stroke-width': '3.4', fill: 'none' }),
    svgElement('circle', { cx: '38', cy: '37', r: '9', fill: '#FFFFFF', 'fill-opacity': '0.16', stroke: '#FFFFFF', 'stroke-width': '2' }),
    svgElement('path', {
      d: 'M33.6 37.4 L36.8 40.6 L42.8 33.8', stroke: '#FBBF24', 'stroke-width': '3.4', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }),
  )
  return svg
}

export function creerMarque(): HTMLElement {
  const marque = element('div', { classe: 'marque' })
  const textes = element('span', { classe: 'marque-textes' })
  textes.append(
    element('span', { classe: 'marque-nom', texte: 'Auto-Check' }),
    element('span', { classe: 'marque-sous-titre', texte: 'Langages réguliers & automates' }),
  )
  marque.append(creerLogoSvg(40), textes)
  return marque
}
