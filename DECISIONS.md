# Décisions de la mission 2

## Validées par le propriétaire

1. **Période datée :** lundi proposé de la première semaine présente, avec confirmation obligatoire ; lignes hors des 7 ou 14 jours bloquées.
2. **Données absentes et identité :** réponse « Non, durées complètes et matricules obligatoires ». Aucun champ vide ou jour absent n’est assimilé à zéro. Les noms seuls sont refusés, même en présence d’une attestation. Deux homonymes sont distincts grâce aux matricules source ; aucun matricule n’est inventé.

## Validée : conservation explicite des simulations

Le propriétaire a choisi l’option 1 : conserver les valeurs simulées avec un marquage **SIM**, sans les convertir automatiquement en heures réalisées. Le curseur navigue librement dans la période et ne change ni leur valeur ni leur statut.

La simulation est identifiée explicitement, y compris si sa valeur est zéro ou égale à l’import. Les cellules non simulées distinguent le réalisé et le prévu selon le repère de lecture existant ; les SIM ont priorité sur cette classification. Aucune validation ou consolidation du réalisé n’est effectuée. Les données importées restent intactes. Totaux, coûts, filtres, tri et export utilisent le même scénario affiché.

Les tests couvrent tous les curseurs dans les deux sens, le zéro simulé, une simulation égale à l’import, les vues 7/14 et la cohérence financière. Aucune décision produit de la mission 2 ne reste en attente.

## Périmètre technique retenu

CSV de consultation non réimportable, pour préserver l’export sans ajouter une fonction de sauvegarde. Les en-têtes d’export sont reconnus et leur réimport refusé. Les calculs conventionnels sont extraits tels quels, sans modification de formule, seuil ou coefficient. Le radar reste celui de l’import et porte ce libellé ; le tri utilise le scénario affiché.

## Gouvernance conventionnelle et mission 4

Le porteur du projet est le référent métier et décisionnaire final pour les règles conventionnelles. Codex recherche les sources IDCC 0016 et complémentaires, compare au code et soumet toute correction à sa validation explicite. Aucun test technique ne vaut validation conventionnelle. Aucune formule ne change avant cet accord. Le tableau limité aux règles existantes est dans `VALIDATION_METIER_REGLES.md` ; ses orientations ne sont pas des décisions reçues.

Le recadrage est conservé : VOIR → ANTICIPER → DÉCIDER, avec les durées journalières du système source ; aucune extension vers paie, ERP, congés, pauses ou absences. Le message retiré par le porteur n’est pas traité comme une instruction de calcul.

Les évolutions de présentation de la mission 4 remplacent le radar et les filtres de couleur par des risques explicitement nommés issus du scénario courant. La priorité est le volume hebdomadaire >48h, puis les HS à 50 %, puis la flexibilité à 25 %. La saisie précise remplace le cycle de durées ; les SIM précédentes restent conservées et ne sont jamais promues en réalisé. En régime 7 jours, la semaine 1 ou 2 est explicitement calculée et exportée. Les fonctions et paramètres conventionnels restent inchangés.

## Publication GitHub autorisée après livraison

Le porteur demande de publier les fichiers de la mission 4 sur la branche dédiée pour les examiner et tester le prototype, sans fusion ni déploiement. Cette autorisation permet le commit et la publication des travaux des missions précédentes et de la mission 4 ; elle ne lance pas de mission 5 et ne valide aucune règle conventionnelle. `PUBLICATION_MISSION4.md` décrit l’accès et l’essai. La configuration Vercel ajoutée empêche le déploiement automatique de cette branche.
