import type { Theme } from '../../state/appState'
import { bouton, svgElement } from '../utils/dom'

function icone(theme: Theme): SVGSVGElement {
  const svg = svgElement('svg', { viewBox: '0 0 24 24', width: '20', height: '20', 'aria-hidden': 'true', focusable: 'false' })
  const attributs = { fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }
  if (theme === 'dark') {
    svg.append(svgElement('circle', { cx: '12', cy: '12', r: '4.2', ...attributs }))
    svg.append(svgElement('path', {
      d: 'M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6', ...attributs,
    }))
  } else {
    svg.append(svgElement('path', { d: 'M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z', ...attributs }))
  }
  return svg
}

export function creerThemeToggle(theme: Theme, basculer: () => void): HTMLButtonElement {
  const resultat = bouton('', 'bouton-icone theme-toggle', basculer)
  const libelle = theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre'
  resultat.setAttribute('aria-label', libelle)
  resultat.title = libelle
  resultat.append(icone(theme))
  return resultat
}
