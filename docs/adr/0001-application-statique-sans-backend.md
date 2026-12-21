# Application statique, calculs dans le navigateur

L'application est une PWA statique : tous les calculs tournent sur l'appareil, aucune saisie ne quitte le navigateur. Les saisies sont conservées localement et partageables par un lien qui les encode dans le fragment `#` de l'URL, jamais transmis au serveur. Un backend léger reste possible plus tard (comptes, données de marché), mais rien ne doit en dépendre aujourd'hui : la confidentialité des données financières vaut plus que la synchronisation entre appareils.
