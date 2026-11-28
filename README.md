# Mes idées cadeaux

Modifie `cadeaux.js` pour ajouter des cadeaux. Donne à chaque cadeau un identifiant
`id` unique et stable, avec des minuscules, des chiffres et des tirets.

## Réservations partagées

1. Dans un projet Supabase, exécute `reservations.sql` dans le SQL Editor.
2. Dans `configuration.js`, renseigne l’URL du projet et sa clé *publishable*
   (`sb_publishable_…`).
3. Publie le dossier sur GitHub Pages.

En mode essai, les réservations restent dans le navigateur. En mode partagé, les
visiteurs voient les cadeaux réservés. La personne qui réserve peut annuler depuis
le même navigateur tant que ses données de site sont conservées.
