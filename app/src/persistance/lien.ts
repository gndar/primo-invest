import type { Saisie } from '../saisie/saisie';
import { lire, serialiser, TAILLE_MAX, TROP_VOLUMINEUX, type Lecture, type Refus } from './format';

const PREFIXE = '#simulation=';
const ABIME: Refus = { refus: 'Lien incomplet ou abîmé' };
const NAVIGATEUR: Refus = { refus: 'Navigateur trop ancien pour les liens de partage' };

const enTexte = (octets: Uint8Array) => {
  let binaire = '';
  for (const o of octets) binaire += String.fromCharCode(o);
  return btoa(binaire).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
};

const enOctets = (texte: string) => Uint8Array.from(atob(texte.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

async function decompresser(octets: Uint8Array<ArrayBuffer>): Promise<string | null> {
  const lecteur = new Blob([octets]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const utf8 = new TextDecoder('utf-8', { fatal: true });
  let texte = '';
  let taille = 0;
  for (let bloc = await lecteur.read(); !bloc.done; bloc = await lecteur.read()) {
    taille += bloc.value.length;
    if (taille > TAILLE_MAX) {
      await lecteur.cancel();
      return null;
    }
    texte += utf8.decode(bloc.value, { stream: true });
  }
  return texte + utf8.decode();
}

export async function creerLien(saisie: Saisie, origine: string): Promise<{ readonly lien: string } | Refus> {
  if (!('CompressionStream' in globalThis)) return NAVIGATEUR;
  const contenu = serialiser(saisie);
  if ('refus' in contenu) return contenu;
  const flux = new Blob([contenu.texte]).stream().pipeThrough(new CompressionStream('gzip'));
  return { lien: `${origine}/${PREFIXE}${enTexte(new Uint8Array(await new Response(flux).arrayBuffer()))}` };
}

export async function lireLien(fragment: string): Promise<Lecture> {
  if (!('DecompressionStream' in globalThis)) return NAVIGATEUR;
  const code = fragment.slice(PREFIXE.length);
  if (!fragment.startsWith(PREFIXE) || !/^[\w-]+$/.test(code)) return ABIME;
  if (code.length > 2 * TAILLE_MAX) return { refus: TROP_VOLUMINEUX };
  try {
    const texte = await decompresser(enOctets(code));
    return texte === null ? { refus: TROP_VOLUMINEUX } : lire(texte);
  } catch {
    return ABIME;
  }
}
