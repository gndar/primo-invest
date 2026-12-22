import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingHttpHeaders, type OutgoingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { controlerSiteServi } from '../tooling/site-servi';

const PUBLIEE = '<!doctype html>\n<html>\n  <body>\n    <div id="root"></div>\n  </body>\n</html>\n';
const MODIFIEE = PUBLIEE.replace('  </body>', '    <script src="/cdn-cgi/challenge-platform/main.js"></script>\n  </body>');

type Reponse = { page?: string; statut?: number; entetes?: OutgoingHttpHeaders };

describe('contrôle du site servi', () => {
  let dossier: string;
  let index: string;
  let serveur: Server;
  let reponses: Reponse[];
  let requetes: IncomingHttpHeaders[];

  beforeEach(async () => {
    dossier = mkdtempSync(join(tmpdir(), 'site-servi-'));
    index = join(dossier, 'index.html');
    writeFileSync(index, PUBLIEE);
    requetes = [];
    serveur = createServer((requete, reponse) => {
      const { page = PUBLIEE, statut = 200, entetes = {} } = reponses[Math.min(requetes.length, reponses.length - 1)] ?? {};
      requetes.push(requete.headers);
      reponse.writeHead(statut, { 'content-type': 'text/html; charset=utf-8', ...entetes }).end(page);
    });
    await new Promise<void>((pret) => serveur.listen(0, '127.0.0.1', pret));
  });

  afterEach(async () => {
    serveur.closeAllConnections();
    await new Promise((ferme) => serveur.close(ferme));
    rmSync(dossier, { recursive: true });
  });

  const controler = (...suite: Reponse[]) => {
    reponses = suite;
    const url = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}/`;
    return controlerSiteServi(index, url, { attenteMaxMs: 200, intervalleMs: 20 });
  };

  it('accepte la page publiée, demandée comme par un navigateur', async () => {
    await controler({});
    expect(requetes).toHaveLength(1);
    expect(requetes[0]).toMatchObject({ accept: 'text/html', 'user-agent': expect.stringMatching(/^Mozilla\/5\.0 .*Chrome\//) });
  });

  it('refuse une page modifiée et affiche la ligne ajoutée', async () => {
    await expect(controler({ page: MODIFIEE })).rejects.toThrow(/^\+ {4}<script src="\/cdn-cgi\/challenge-platform\/main\.js"><\/script>$/m);
  });

  it('refuse un ajout invisible en début de page', async () => {
    await expect(controler({ page: `\uFEFF${PUBLIEE}` })).rejects.toThrow(/diffère/);
  });

  it('attend la propagation du déploiement', async () => {
    await controler({ page: MODIFIEE }, { statut: 503 }, {});
    expect(requetes).toHaveLength(3);
  });

  it.each([
    ['une erreur', { statut: 500 }, /500/],
    ['une redirection', { statut: 302, entetes: { location: '/' } }, /302/],
  ])('refuse %s qui dure', async (_, reponse, message) => {
    await expect(controler(reponse)).rejects.toThrow(message);
  });

  it('refuse un cookie sans attendre ni en afficher la valeur', async () => {
    const erreur = await controler({ entetes: { 'set-cookie': ['__cf_bm=valeur-secrete; path=/'] } }, {}).catch((e: Error) => e.message);
    expect(erreur).toContain('__cf_bm');
    expect(erreur).not.toContain('valeur-secrete');
    expect(requetes).toHaveLength(1);
  });

  it('refuse un site injoignable', async () => {
    await expect(controlerSiteServi(index, 'http://127.0.0.1:1/', { attenteMaxMs: 50, intervalleMs: 20 })).rejects.toThrow(/injoignable/);
  });
});
