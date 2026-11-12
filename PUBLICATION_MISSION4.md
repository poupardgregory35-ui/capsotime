# Mission 4 — publication GitHub pour examen

12 novembre 2026. Publication autorisée par le porteur du projet sur `fix/fiabilisation-capsotime`, sans fusion ni déploiement. **Aucune mission 5 engagée et aucun changement du code applicatif pendant cette publication.**

## Accès rapide

- [Prototype autonome à télécharger](https://github.com/poupardgregory35-ui/capsotime/raw/refs/heads/fix/fiabilisation-capsotime/prototype/CapsoTime_Prototype.html) : un seul fichier HTML, avec la démonstration et le collage Excel/CSV. L’enregistrer sur le poste puis l’ouvrir dans un navigateur. GitHub affiche le code ou propose un téléchargement ; il n’héberge pas ici l’application en exécution.
- [Aperçu de la comparaison avant/après](prototype/avant-apres.png).
- [Compte rendu de mission 4](COMPTE_RENDU_MISSION4.md), [résultats techniques](verification/mission4-results.json) et [règles soumises à validation](VALIDATION_METIER_REGLES.md).

La version complète du dépôt conserve l’import PDF. Pour l’exécuter, récupérer cette branche puis suivre le lancement HTTP local du [README](README.md). Aucune archive ni installation de dépendance JavaScript n’est nécessaire au chargement de l’application complète ; le lancement décrit nécessite Python.

## Essai de régulation, sans nouvel audit

1. **VOIR :** dans la démo 14 jours, retrouver Petit Thomas en premier. Sa fiche distingue le volume hebdomadaire >48h et les HS50. Vérifier les deux filtres et leur vocabulaire.
2. **ANTICIPER :** choisir le régime entreprise **7 jours**, puis **Semaine 2**. Sur Dupont Marie, cliquer le samedi PRÉV., puis saisir `02:15` ou utiliser ±2h. Lire l’aperçu de volume, HS25, HS50 et coût avant toute application.
3. **DÉCIDER :** annuler, puis essayer une autre durée et appliquer la simulation. Déplacer le curseur dans les deux sens ; vérifier que la cellule reste SIM, que la période est claire et que le coût suit le scénario.

Pour le retour utilisateur, relever les secondes nécessaires, les hésitations et les décisions que l’écran permet ou empêche. Aucun temps de décision humain n’est encore annoncé comme mesuré. Un essai avec des données réelles devra vérifier leur pertinence sans attribuer au prototype une disponibilité opérationnelle ou une marge qu’il ne connaît pas.

## État des validations

| Volet | État |
|---|---|
| Développement | Mission 4 livrée ; version mise à disposition sur la branche dédiée |
| Vérification technique Codex | 73 tests réussis dans chacun des fuseaux Europe/Paris et UTC ; 28 parcours de la version complète ; 5 contrôles de la copie autonome en HTTP local. Détails et limites dans le compte rendu |
| Vérification par le porteur | À effectuer ; distincte des résultats Codex |
| Conventionnel | Décisions du porteur encore attendues ; aucune formule modifiée |
| Utilisateur | Essai de régulation à effectuer ; aucun pilote terrain déclaré validé |
| Déploiement | Non demandé ; déploiement automatique désactivé pour cette branche |

Le monofichier signale sa limite PDF ; la version complète conserve le PDF et ses protections. Le navigateur de contrôle bloque `file://` : la copie autonome a été vérifiée en HTTP local, sans autre ressource réseau, et son ouverture directe sur le poste du porteur reste à vérifier. Les données et simulations restent en mémoire seulement. L’actualisation reste manuelle.

## Protection de la publication

`vercel.json` utilise `git.deploymentEnabled` pour désactiver les déploiements automatiques de la seule branche `fix/fiabilisation-capsotime`. Aucune modification du projet Vercel, de la branche `main` ou des domaines n’est demandée. Source : [configuration Git officielle de Vercel](https://vercel.com/docs/project-configuration/git-configuration).

L’historique local des missions précédentes (`4f753a2`, `b78cc19`) est conservé. Le moteur, les paramètres et les protections PDF ne changent pas. Les mentions « sans commit/push » des rapports antérieurs décrivent l’état de leur livraison initiale ; l’autorisation de publication est postérieure et n’emporte ni fusion ni déploiement.
