# Déficit à la retraite pris sur l'épargne, puis scénario écarté

Le simulateur acceptait un reste à vivre négatif sans le financer : le scénario restait classé et son patrimoine ne baissait pas. Désormais, le manque de l'année est pris sur les placements, puis sur les livrets, épargne de précaution comprise. S'ils ne suffisent pas, le scénario est écarté avec la raison `deficit-retraite-non-finance` et l'année concernée.

- Le prélèvement a lieu en une fois, le 1er janvier, comme le retrait annuel. L'impôt du retrait supplémentaire est lui aussi pris sur les placements.
- Les années suivantes partent du capital restant : la rente est recalculée, le capital préservé est le capital réduit.
- Le reste à vivre d'une année de déficit vaut zéro, et le prélèvement est affiché à part. Le manque est ainsi compté une seule fois, dans le patrimoine.
- Les livrets servent même si le ménage n'a pas choisi de pouvoir utiliser son épargne de précaution pour un achat (ADR 0030) : se loger n'est pas un choix.

Dans le code, l'oracle et les cas, ses noms contiennent toujours « retraite » (`deficitRetraite`, `prelevementDeficitRetraite`) : « déficit » seul désigne le déficit foncier ou celui d'une location meublée.

Règles complètes : `docs/research/retraite.md` B.19.

## Options écartées

- **Avertir sans prélever** : le patrimoine affiché resterait faux et le classement aussi.
- **Écarter dès le premier déficit** : refuserait un ménage qui a largement de quoi finir de payer son prêt.
- **Garder un reste à vivre négatif et baisser le patrimoine** : compterait le manque deux fois dans le choix du régime fiscal (ADR 0016).
- **Garder la rente prévue après un déficit** : épuiserait le capital avant la fin de la retraite.
- **Prendre les livrets d'abord** : éviterait un impôt, mais viderait l'épargne de précaution au premier manque.
