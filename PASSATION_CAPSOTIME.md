# Passation fonctionnelle et technique de CAPSOTIME

**État au 1er décembre 2026.** La version de référence pour l’essai est le prototype de la mission 5, publié le 12 novembre sur `fix/fiabilisation-capsotime` au commit `ef0ba2b`. La branche `main` pointe sur la version antérieure du 21 mars (`1bf769f`). Cette passation documente un prototype local vérifié techniquement. Les règles applicables à l’entreprise, l’essai en conditions réelles et la validation commerciale restent ouverts. [Version de référence](https://github.com/poupardgregory35-ui/capsotime/commit/ef0ba2b162564bfdfae8833466a5fb323d5acae3) · [Comparaison avec main](https://github.com/poupardgregory35-ui/capsotime/compare/1bf769fc423a6e247e190788417164d4912d4101...ef0ba2b162564bfdfae8833466a5fb323d5acae3)

## Périmètre fonctionnel livré

| Parcours | Comportement livré |
| --- | --- |
| Régulation | Tableau des durées et des heures supplémentaires (HS), recherche par nom ou matricule, filtres et alertes calculés sur le scénario affiché. Le tri privilégie le dépassement de 48 h dans une semaine, puis les HS à 50 % et la flexibilité à 25 %. Les montants financiers sont masqués dans cette vue. |
| Simulation | Saisie d’une durée par salarié et par jour avec aperçu avant application. Chaque modification reste marquée **SIM**, y compris à zéro ou à valeur identique à l’import. La navigation entre salariés et semaines préserve les SIM. Le bouton **Reset simulations** les efface toutes et conserve les durées importées. |
| Direction | Accès de démonstration dans la même application. **Pilotage économique** affiche l’import, le scénario courant et leurs écarts, au total et par salarié. La consolidation prend tous les salariés de la période, indépendamment des filtres de Régulation. |
| Actualisation | Import manuel par collage Excel/CSV et, dans la version complète, par PDF texte structuré. Un import valide remplace la référence, efface les SIM et affiche l’heure de mise à jour à Paris. Un refus ou une annulation conserve l’état précédent. |
| Période et export | Une source de 14 jours permet le régime 14 jours ou le calcul hebdomadaire sur S1/S2. Une source de 7 jours limite le calcul à cette semaine. Le CSV de consultation contient les durées et totaux, pour les fiches filtrées en Régulation ou l’ensemble des salariés depuis l’onglet économique. |

L’import exige un matricule par salarié et des durées complètes, avec des zéros explicites pour les jours sans durée. Un fichier daté exige la confirmation du lundi de départ. Le repère classe les valeurs importées en **RÉAL.** ou **PRÉV.** pour la lecture. Le format source contient des durées journalières et ne fournit aucun statut de validation ERP. [Contrat d’import](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/README.md#contrat-dimport) · [Guide d’essai sur PC](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/GUIDE_ESSAI_MISSION5.md)

## Architecture et reprise technique

L’application s’exécute dans le navigateur. Les imports, les simulations et la session Direction sont en mémoire et disparaissent au rechargement. Le CSV est un export de consultation dont le réimport est bloqué. La version complète utilise des ressources versionnées localement. L’exécution est autonome côté navigateur, sans service applicatif, base de données ou connecteur ERP. [Architecture et exécution](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/README.md)

| Élément | Rôle |
| --- | --- |
| [index.html](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/index.html) | Interface React avec Babel et Tailwind exécutés dans le navigateur. |
| [lib/core.js](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/lib/core.js) | Contrat d’import, calcul 7 ou 14 jours, gestion individuelle des simulations et export CSV. |
| [lib/pilotage.js](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/lib/pilotage.js) | Fenêtre de calcul, alertes, comparaison entre l’import et le scénario, réinitialisation. |
| [lib/pdf-import.js](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/lib/pdf-import.js) | Extraction locale avec PDF.js. Entrées limitées à 10 Mio et 25 pages. L’import exige une couche texte structurée sur chaque page et un contrôle de l’extraction. |
| [lib/access.js](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/lib/access.js) | Adaptateur asynchrone remplaçable. Le code public de démonstration commande la visibilité de l’interface. Une mise en service avec des coûts confidentiels exige une autorisation côté serveur et une restriction des données transmises aux utilisateurs. |

Pour reprendre la version complète et l’essayer avec le PDF, lancer les commandes suivantes puis ouvrir `http://127.0.0.1:8000` sur PC.

```sh
git clone https://github.com/poupardgregory35-ui/capsotime.git
cd capsotime
git checkout --detach ef0ba2b162564bfdfae8833466a5fb323d5acae3
python3 -m http.server 8000 --bind 127.0.0.1
```

Le fichier HTML autonome permet d’essayer la démo et le collage Excel/CSV. Il a été vérifié en HTTP local. Son ouverture directe sur le poste cible reste à vérifier. Le guide décrit le parcours de simulation, de consolidation Direction et d’actualisation. [Prototype autonome](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/prototype/CapsoTime_Prototype.html) · [Guide d’essai sur PC](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/GUIDE_ESSAI_MISSION5.md)

Le 12 novembre, la mission 5 a consigné **79 tests unitaires réussis dans chacun des deux fuseaux** Europe/Paris et UTC, **41 parcours Chromium réussis**, **7 contrôles réussis du fichier autonome** et **13 empreintes de dépendances locales vérifiées**. Le noyau se vérifie avec Node 20 ou plus récent et `npm test`. La procédure Chromium et les prérequis sont dans le README. La publication de la version de référence porte sur les sources, avec déploiement automatique Vercel désactivé sur cette branche. [Résultats d’essai](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/verification/mission5-results.json) · [Commandes de vérification](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/README.md#tests-sans-installation) · [Configuration Vercel](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/vercel.json)

## Comparaison économique

CAPSOTIME estime **le coût chargé des heures supplémentaires** à partir de leurs durées, de leurs majorations et des paramètres du moteur. La formule actuelle est `(HS25 × 1,25 + HS50 × 1,50) × 12,79 €/h × 1,42`. Elle couvre la rémunération des HS avec majorations et charges estimées. Une lecture en économie réelle doit s’appuyer sur les règles confirmées, les paramètres de l’entreprise et les décisions effectivement appliquées. La paie complète, le chiffre d’affaires et la marge sont hors du périmètre de calcul. [Moteur de calcul](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/lib/core.js) · [Hypothèses et exemples](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/VALIDATION_METIER_REGLES.md)

| Point à confirmer | Incidence sur la comparaison |
| --- | --- |
| Régime d’entreprise et nature du compteur source | Confirmer les populations éligibles, le régime 7 ou 14 jours, l’accord applicable et les durées effectivement transmises par le système source. |
| Règles des HS | Confirmer la base de 35 h et les tranches hebdomadaires pour le profil retenu. En 14 jours, valider la base actuelle de 78 h, les 7 h à 25 % puis le passage à 50 %, ainsi que le retour au calcul hebdomadaire dès qu’une semaine dépasse strictement 48 h. |
| Paramètres de coût | Vérifier le taux de 12,79 €/h et le coefficient de 1,42 pour le périmètre retenu. Rapprocher les résultats de quelques relevés de paie ou contrôles internes avant tout chiffrage réel. |
| Charge d’usage | Mesurer le temps d’export, de retraitement, d’import et de décision sur des périodes représentatives. La mission 5 n’a mesuré aucun gain de temps en exploitation. |
| Coût de reprise et d’exploitation | Relever la préparation des données, la recette, la formation et la maintenance. Pour un usage partagé, chiffrer les besoins retenus d’hébergement, de gestion des accès et de conservation des données. Relever séparément les coûts ponctuels et récurrents. |
| Alternatives comparées | Relever les mêmes postes sur le processus actuel et les autres solutions, dont licences, intégration et support selon le cas. Utiliser les mêmes périodes, salariés, règles et hypothèses de coût. |

Exemple de sensibilité du moteur sur 14 jours avec les paramètres actuels. Deux semaines à **48 h et 30 h** donnent **0 €** de coût HS. Une répartition à **49 h et 29 h** donne **345,07 €** pour le même total de **78 h**, car le moteur repasse au calcul hebdomadaire. Ce cas permet de tester l’effet du seuil avant de comparer des scénarios réels. [Cas de validation R6](https://github.com/poupardgregory35-ui/capsotime/blob/ef0ba2b162564bfdfae8833466a5fb323d5acae3/VALIDATION_METIER_REGLES.md#exemples-chiffrés-reproductibles)

La comparaison chiffrée reste à compléter avec les règles métier confirmées, un jeu de données représentatif, les mesures d’usage et les montants des options comparées. Le « OK » confirme la disponibilité. La validation commerciale reste à donner.
