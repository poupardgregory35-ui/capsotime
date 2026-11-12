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
