# Décisions de la mission 2

## Validées par le propriétaire

1. **Période datée :** lundi proposé de la première semaine présente, avec confirmation obligatoire ; lignes hors des 7 ou 14 jours bloquées.
2. **Données absentes et identité :** réponse « Non, durées complètes et matricules obligatoires ». Aucun champ vide ou jour absent n’est assimilé à zéro. Les noms seuls sont refusés, même en présence d’une attestation. Deux homonymes sont distincts grâce aux matricules source ; aucun matricule n’est inventé.

## En attente : passage du curseur sur une simulation

Deux alternatives ont été présentées :

- conserver la valeur simulée, toujours marquée SIM, sans la convertir en réalisé ;
- bloquer le curseur avant une journée modifiée.

Aucune des deux n’est activée sans réponse du propriétaire. L’ancien comportement reste explicitement décrit dans l’interface ; la modification demeure dans `tactical` et n’est jamais effacée. La fonction partagée `scenarioSchedule` évite une divergence entre fiche, filtre, tri et export.

L’option de conservation est couverte au niveau du noyau pour vérifier sa faisabilité, sans activation dans l’interface. La constante `PRODUCT_DECISIONS.preserveSimulations` reste `false`. La réponse devra déclencher une modification ciblée de ce comportement et de ses textes, puis la réexécution des tests.

## Périmètre technique retenu

CSV de consultation non réimportable, pour préserver l’export sans ajouter une fonction de sauvegarde. Les en-têtes d’export sont reconnus et leur réimport refusé. Les calculs conventionnels sont extraits tels quels, sans modification de formule, seuil ou coefficient. Le radar reste celui de l’import et porte ce libellé ; le tri utilise le scénario affiché.
