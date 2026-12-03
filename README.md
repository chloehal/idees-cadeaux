# Mes idées cadeaux

Modifie `cadeaux.js` pour ajouter des cadeaux. Donne à chaque cadeau un identifiant
`id` unique et stable, avec des minuscules, des chiffres et des tirets.

## Réservations partagées

1. Dans un projet Supabase, exécute `reservations.sql` dans le SQL Editor.
2. Dans `configuration.js`, renseigne l’URL du projet et sa clé *publishable*
   (`sb_publishable_…`).
3. Publie le dossier sur GitHub Pages.

Quand quelqu’un clique sur « Offrir ce cadeau », le cadeau reste dans la liste
mais s’affiche avec la mention « Quelqu’un s’en occupe ». La personne qui l’a
réservé peut annuler depuis le même navigateur.

En mode essai, la réservation n’est visible que dans ce navigateur.
En mode partagé, tous les visiteurs voient la mention à l’ouverture de la page
ou quand ils reviennent dessus.
