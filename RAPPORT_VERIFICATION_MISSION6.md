# Vérification du moteur de calcul de CAPSOTIME

Mission 6 du 1er décembre 2026. La comparaison exécute le moteur de la mission 5 au commit `ef0ba2b` et le moteur livré sur `fix/capsotime-mission-6` avec les mêmes durées et les mêmes paramètres de départ, 12,79 €/h et 1,42. Les durées de test sont fictives.

## Résultats avant et après

Les colonnes HS sont des durées en **h:mm**. Les montants sont le coût chargé complet des heures supplémentaires, arrondi à l’affichage. La dernière colonne donne la part des majorations chargées dans le coût de la mission 6.

| S1 + S2 | Total | Avant HS25 / HS50 | Avant coût | Après HS25 / HS50 | Après coût | Dont majorations |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 35 h + 35 h | 70 h | 0:00 / 0:00 | 0,00 € | 0:00 / 0:00 | 0,00 € | 0,00 € |
| 35 h + 35 h 15 | 70 h 15 | 0:00 / 0:00 | 0,00 € | 0:15 / 0:00 | 5,68 € | 1,14 € |
| 37 h + 37 h | 74 h | 0:00 / 0:00 | 0,00 € | 4:00 / 0:00 | 90,81 € | 18,16 € |
| 39 h + 39 h | 78 h | 0:00 / 0:00 | 0,00 € | 8:00 / 0:00 | 181,62 € | 36,32 € |
| 43 h + 42 h | 85 h | 7:00 / 0:00 | 158,92 € | 15:00 / 0:00 | 340,53 € | 68,11 € |
| 43 h + 43 h | 86 h | 7:00 / 1:00 | 186,16 € | 16:00 / 0:00 | 363,24 € | 72,65 € |
| 43 h + 43 h 15 | 86 h 15 | 7:00 / 1:15 | 192,97 € | 16:00 / 0:15 | 370,05 € | 74,92 € |
| 45 h + 45 h | 90 h | 7:00 / 5:00 | 295,13 € | 16:00 / 4:00 | 472,21 € | 108,97 € |
| 48 h + 48 h | 96 h | 7:00 / 11:00 | 458,59 € | 16:00 / 10:00 | 635,66 € | 163,46 € |
| 48 h + 30 h | 78 h | 0:00 / 0:00 | 0,00 € | 8:00 / 0:00 | 181,62 € | 36,32 € |
| 48 h 15 + 30 h, repli | 78 h 15 | 8:00 / 5:15 | 324,64 € | 8:00 / 5:15 | 324,64 € | 84,00 € |
| 49 h + 29 h, repli | 78 h | 8:00 / 6:00 | 345,07 € | 8:00 / 6:00 | 345,07 € | 90,81 € |
| 50 h + 30 h, repli | 80 h | 8:00 / 7:00 | 372,32 € | 8:00 / 7:00 | 372,32 € | 99,89 € |

Les cas hebdomadaires requis ont donné les mêmes résultats dans les deux versions. Les couples HS25 / HS50 mesurés sont **0:00 / 0:00** à 35 h, **0:15 / 0:00** à 35 h 15, **4:00 / 0:00** à 39 h, **8:00 / 0:00** à 43 h, **8:00 / 0:15** à 43 h 15, **8:00 / 5:00** à 48 h et **8:00 / 6:00** à 49 h. La bascule à la quatorzaine est aussi couverte lorsque la seconde semaine dépasse 48 h et lorsqu’une somme décimale atteint exactement 48 h.

Avec un taux de test de **16 €/h** et un coefficient de **1,25**, une quatorzaine de 86 h 15 donne **407,50 €** de coût complet, dont **82,50 €** de majorations chargées. Le navigateur a vérifié la fiche, l’aperçu de simulation et une consolidation à deux salariés. Le passage hebdomadaire de 43 h à 45 h vérifie aussi l’arrondi de l’écart calculé à pleine précision. Les deux montants affichés sont 181,62 € et 236,10 €, et l’écart affiché est 54,49 €.

## Exécution des vérifications

| Contrôle | Résultat |
| --- | --- |
| Tests Node 24.22.3 en Europe/Paris et UTC | 93 réussis par fuseau, dont tous les seuils et paramètres demandés. Le test différentiel passe sur 1 000 comparaisons par exécution. |
| Application complète dans Chromium 156 et Playwright 1.62.1 | 44 parcours réussis avec sandbox Chromium actif. Tous les parcours de la mission 5 sont conservés, avec les attentes de calcul mises à jour. |
| Prototype autonome en HTTP local | 8 contrôles réussis, avec collage CSV et réglages Direction. L’ouverture directe en `file://` a été bloquée par la politique de Chromium dans l’environnement de vérification. |
| Ressources versionnées | 13 empreintes SHA-256 vérifiées. Aucune requête extérieure ou erreur JavaScript non interceptée relevée dans les parcours. |

Les parcours couvrent les comparaisons avant/après, le reset, la confidentialité d’interface, le rechargement, les imports valides et refusés, les exports CSV, le PDF avec texte et les erreurs PDF. Le HTML autonome intègre les ressources nécessaires à son parcours. Pour le reconstruire et rejouer les contrôles avec Playwright et Chromium disponibles, utiliser les commandes suivantes.

```sh
TZ=Europe/Paris npm test
TZ=UTC npm test
npm run test:vendor
node scripts/package-prototype.cjs prototype/CapsoTime_Prototype.html
npm run test:browser
npm run test:prototype
```

## Validations restantes avant un essai d’entreprise

Le seuil 70/86 et le repli provisoire sont des règles de simulation validées par le porteur. Les articles officiels confirment les conditions générales du calcul sur deux semaines et de repos. La ventilation à 86 h, le régime effectivement adopté par l’entreprise et le compteur de travail effectif demandent une validation pour le profil concerné. Le logiciel déclenche le repli à plus de 48 h avec les durées disponibles, sans attester la conformité d’une période. Les paramètres initiaux sont des hypothèses de simulation. Le pilote nécessite des données représentatives anonymisées, une comparaison avec les relevés de paie et les règles de confidentialité de l’entreprise. [Règles et sources](VALIDATION_METIER_REGLES.md) · [Passation](PASSATION_CAPSOTIME.md)
