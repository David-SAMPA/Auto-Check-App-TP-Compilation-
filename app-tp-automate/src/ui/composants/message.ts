import { element } from '../utils/dom'

export type TypeMessage = 'succes' | 'erreur' | 'attention' | 'info'

const icones: Record<TypeMessage, string> = {
  succes: '✓',
  erreur: '!',
  attention: '!',
  info: 'i',
}

// Boîte de message : icône + texte (jamais la couleur seule), conseil facultatif.
export function creerMessage(type: TypeMessage, texte: string, conseil?: string, titre?: string): HTMLDivElement {
  const message = element('div', {
    classe: `message message-${type}`,
    attributs: { role: type === 'erreur' ? 'alert' : 'status' },
  })
  const icone = element('span', { classe: 'message-icone', texte: icones[type], attributs: { 'aria-hidden': 'true' } })
  const contenu = element('div', { classe: 'message-contenu' })
  if (titre) contenu.append(element('strong', { classe: 'message-titre', texte: titre }))
  contenu.append(element('p', { classe: 'message-texte', texte }))
  if (conseil) {
    const ligne = element('p', { classe: 'message-conseil' })
    ligne.append(element('span', { classe: 'message-conseil-libelle', texte: 'Comment corriger : ' }), document.createTextNode(conseil))
    contenu.append(ligne)
  }
  message.append(icone, contenu)
  return message
}
