import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Saisie } from '../src/formulaire/Saisie';
import type { Signalements } from '../src/saisie/cibles';
import { OuvrirSynthese } from '../src/ui/ouvrirSynthese';
import { SAISIE_ESSENTIELLE } from './exemples';

const rendre = (signalements: Signalements) =>
  renderToStaticMarkup(
    createElement(OuvrirSynthese, { value: () => undefined }, createElement(Saisie, { saisie: SAISIE_ESSENTIELLE, erreurs: [], signalements, anneeDepart: 2027, ongletInitial: 'logement', cibleInitiale: null, onSaisie: () => undefined, onParcours: () => undefined })),
  );

describe('chiffre signalé dans les paramètres avancés', () => {
  it('déplie la section qui le contient, et elle seule', () => {
    expect(rendre(new Map())).not.toContain('aria-expanded="true"');
    const html = rendre(new Map([['logementAAcquerir.dureePret', ['Durée du prêt trop longue']]]));
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(html.match(/Hypothèse non valide/g)).toHaveLength(1);
    expect(html).toContain('Durée du prêt trop longue');
  });
});
