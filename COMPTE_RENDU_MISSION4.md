# CapsoTime — prototype de pilotage, mission 4

Branche : `fix/fiabilisation-capsotime`. Travail local sans commit ; HEAD conservé : `b78cc19cb3703fcc866fd0566e20ee523ce92e69`. Aucun push, fusion ou déploiement.

## Résultat livré

Le prototype conserve le cap **VOIR → ANTICIPER → DÉCIDER**, avec les durées journalières du système source. Aucun module de paie, ERP, congés, pauses ou absences ajouté. L’actualisation est un import manuel horodaté, sans connexion temps réel ajoutée.

- **Alertes lisibles :** volume hebdomadaire >48h et présence d’HS50 sont deux signaux indépendants. Le cas 49/0, auparavant vert en 14 jours, apparaît dans les deux filtres. Le tri donne priorité au volume >48h, puis aux HS50, puis aux HS25. Les HS25 sont décrites comme zone de flexibilité ; aucune couleur ne démontre une perte de marge. Le radar d’import et les filtres de couleur ont été retirés du parcours principal.
- **Bonne période :** choix explicite du régime entreprise 7/14 jours. En régime 7 jours sur un import de 14 jours, Semaine 1 et Semaine 2 disposent de leurs sept durées, calculs et exports. Le curseur parcourt toute la période et sélectionne la semaine correspondante ; il ne supprime ni ne requalifie les SIM.
- **Simulation précise :** un clic sur une cellule prévue ou SIM ouvre une saisie HH:MM ou décimale ; boutons ±2h, validation de la saisie, annulation sans effet. Une valeur nulle ou égale à l’import reste SIM après application. Les cellules importées classées réalisées restent protégées, conformément au comportement précédent.
- **Avant/après immédiat :** l’aperçu compare le scénario courant à la proposition, avant application. Les fiches et la consolidation comparent l’import au scénario appliqué. Volume, HS25, HS50 et coût chargé des HS sont détaillés au centime, avec leurs écarts. Le changement de branche 14 jours vers calcul hebdomadaire est signalé dans l’aperçu.
- **Lecture cohérente :** les filtres portent sur le scénario affiché. La consolidation conserve tous les collaborateurs, même sous filtre ; le CSV correspond aux fiches filtrées et à la bonne semaine. Sur téléphone, les 14 jours se lisent en deux lignes de sept cellules.

## Essai concret

La livraison contient `CapsoTime_Prototype.html`, fichier autonome avec démo et collage Excel/CSV, ainsi que l’archive du dossier complet pour l’import PDF. Les bibliothèques et leurs licences sont locales ; aucun service distant n’est nécessaire au fonctionnement.

Pour la version complète, décompresser l’archive, puis depuis son dossier exécuter :

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Ouvrir `http://127.0.0.1:8000`. Le serveur de travail de la mission est également démarré sur cette adresse dans l’environnement Codex. Ce n’est pas une URL publique.

Parcours conseillés :

1. Observer les deux alertes sur Petit Thomas dans la démo 14 jours, puis utiliser les filtres.
2. Choisir le régime 7 jours, puis Semaine 2 : les journées et les compteurs changent ensemble.
3. Cliquer une cellule PRÉV., saisir `02:15` ou ajuster ±2h : lire l’aperçu avant de l’appliquer ou de l’annuler.
4. Après application, déplacer le curseur dans les deux sens : la cellule reste SIM, les montants restent ceux du scénario à période constante.

Le rechargement perd les données et simulations en mémoire. Un import valide remplace le jeu précédent ; un import invalide laisse les données et SIM intactes. Le CSV est un export de consultation non réimportable.

## Vérifications

| Contrôle | Résultat |
|---|---|
| Noyau et présentation, Europe/Paris | **73/73** tests réussis : 61 conservés et 12 nouveaux |
| Même suite, UTC | **73/73** tests réussis |
| Comparaison au moteur initial | 1 000 comparaisons déterministes par exécution, dans les tests conservés |
| Parcours Chromium de l’application complète | **28/28**, sandbox Chromium actif, aucune erreur JavaScript non interceptée ni requête extérieure observée |
| Copie autonome | **5/5** contrôles : chargement monofichier en HTTP, saisie et aperçu, application/SIM, import CSV, absence de ressource réseau supplémentaire |
| Ressources locales | **13/13** empreintes vendor vérifiées |
| Protection des missions précédentes | `lib/core.js`, `lib/pdf-import.js`, tests du noyau et fixture de référence, rapport de mission 3 inchangés par empreinte SHA-256 |

Les nouveaux tests couvrent notamment 49/0, 44/40, la frontière 85h, le repli strictement après 48h, S2 et son CSV, une simulation de 2h15, zéro/valeur identique, les coûts consolidés et le classement indépendant des risques. Les parcours de PDF valides, incomplets, corrompus et hors limites restent vérifiés.

Les résultats synthétiques sont dans `verification/mission4-results.json`. Les traces, CSV et captures de travail sont dans `/workspace/work/mission4-evidence/`. Le générateur du monofichier est `scripts/package-prototype.cjs`.

## Règles et limites de vérification

**Aucune formule, seuil de calcul ou coefficient conventionnel modifié.** `lib/pilotage.js` sélectionne la fenêtre et présente les résultats du noyau conservé. L’ancien statut interne de couleur reste dans le noyau pour préserver son intégrité ; l’interface utilise les volumes et les HS réellement renvoyés, sans reprendre ce statut trompeur.

`VALIDATION_METIER_REGLES.md` rassemble les sources IDCC 0016 sanitaires et complémentaires, huit lignes de décisions limitées aux règles existantes et les exemples chiffrés. Le porteur reste le décisionnaire final. Les orientations proposées n’ont pas été validées. Le prototype affiche le statut provisoire des calculs ; les tests ne valent pas validation conventionnelle.

Le navigateur de contrôle interdit les URL `file://` (`ERR_BLOCKED_BY_ADMINISTRATOR`). Aucune protection n’a été désactivée : le monofichier a été vérifié en HTTP local en bloquant toute requête supplémentaire. Son ouverture directe sur le poste du porteur n’a donc pas été vérifiée ici. L’import PDF reste disponible dans la version complète servie en HTTP ; le monofichier l’explique et conserve le collage Excel/CSV. Aucune observation en exploitation réelle ni connexion temps réel ; aucune donnée de CA ou marge inventée.

## Synthèse dirigeant

Le prototype permet de lire les risques, tester un ajustement précis et comparer son coût immédiatement.
Les alertes ne masquent plus les HS50 derrière un total de quinzaine faible.
La seconde semaine se calcule et s’exporte explicitement en régime 7 jours.
Les simulations restent SIM pendant la navigation et les compteurs suivent le scénario affiché.
73 tests par fuseau, 28 parcours de l’application et 5 contrôles du monofichier sont réussis.
Les formules restent inchangées et provisoires, sous validation explicite du porteur.
L’actualisation reste manuelle et les données sont conservées en mémoire seulement.
Aucun commit, push, fusion ou déploiement.
