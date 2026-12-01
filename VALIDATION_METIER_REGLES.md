# Règles de calcul des heures supplémentaires dans CAPSOTIME

Mission 6 du 1er décembre 2026. La mission fixe les règles de simulation pour le profil retenu. L’application du régime à des salariés réels dépend des règles de l’entreprise, de la nature des durées importées et des repos constatés.

## Barèmes validés par le porteur

| Régime de simulation | Heures normales | Heures supplémentaires à 25 % | Heures supplémentaires à 50 % |
| --- | ---: | --- | --- |
| Hebdomadaire | Jusqu’à 35 h | Au-delà de 35 h et jusqu’à 43 h | Au-delà de 43 h |
| Quatorzaine | Jusqu’à 70 h | Au-delà de 70 h et jusqu’à 86 h | Au-delà de 86 h |

Le moteur calcule les fractions d’heure dans la tranche correspondante. Le décompte se fait sur la semaine ou la quatorzaine sélectionnée, sans mensualisation dans CAPSOTIME. La règle provisoire de repli s’applique si S1 ou S2 dépasse **strictement 48 h**. Le résultat correspond alors à la somme des deux calculs hebdomadaires. À 48 h exactement, le barème de la quatorzaine reste actif dans le modèle.

| Vérification officielle | Conséquence pour CAPSOTIME |
| --- | --- |
| Le Code du travail fixe 35 h de travail effectif par semaine à temps complet, avec un décompte hebdomadaire des HS par principe. À défaut d’accord, les huit premières HS sont majorées à 25 % et les suivantes à 50 %. L’article 8 de l’accord sanitaire reprend ces taux avec une réserve à l’extension pour les accords d’entreprise ou d’établissement. [Code du travail, L3121-27 à L3121-31](https://www.legifrance.gouv.fr/codes/id/LEGIARTI000006902468) · [L3121-33](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000038610166) · [L3121-36](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033020341) · [Accord sanitaire, art. 8](https://www.legifrance.gouv.fr/conv_coll/article/KALIARTI000033415275) | Les seuils 35 h et 43 h correspondent au profil hebdomadaire retenu. Un accord applicable peut imposer une autre lecture. |
| Le Code des transports permet un calcul de durée hebdomadaire moyenne sur deux semaines consécutives pour le personnel roulant, avec au moins trois jours de repos sur la période et le respect des limites des articles L3121-20 et L3121-21 chaque semaine. [Code des transports, D3312-7](https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000023086525/LEGISCTA000033450231/#LEGIARTI000033450235) | Pour le profil retenu, 70 h découlent de deux semaines à 35 h. Le seuil de 86 h applique deux tranches hebdomadaires de huit heures dans le modèle validé. Les textes consultés ne fixent pas expressément un seuil de 86 h applicable à toutes les quatorzaines. Faire confirmer cette ventilation pour l’entreprise. |
| Le Code du travail et l’accord sanitaire posent un plafond hebdomadaire ordinaire de 48 h. Le Code du travail prévoit un régime d’autorisation administrative en circonstances exceptionnelles. [Code du travail, L3121-20 et L3121-21](https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006072050/LEGISCTA000006198586/) · [Accord sanitaire, art. 4](https://www.legifrance.gouv.fr/conv_coll/article/KALIARTI000033415266) | Le seuil de l’alerte a un fondement réglementaire. Le repli logiciel systématique dès le dépassement est un choix de simulation provisoire qui ne couvre ni les autorisations exceptionnelles ni l’ensemble des conditions d’emploi du régime. Un repli de calcul ne régularise pas le dépassement. |
| Les repos quotidiens et hebdomadaires relèvent aussi de l’accord sanitaire. La durée importée doit être rapprochée du compteur de travail effectif applicable. [Accord sanitaire, art. 4](https://www.legifrance.gouv.fr/conv_coll/article/KALIARTI000033415266) · [Art. 7](https://www.legifrance.gouv.fr/conv_coll/article/KALIARTI000033415274) | Un zéro importé indique une durée nulle. Il ne prouve ni la nature du jour ni le respect des repos. Les durées sans horaires de début et de fin ne permettent pas de contrôler ces repos ni de certifier la conformité de la période. |

La cour d’appel d’Aix-en-Provence a rappelé les conditions des trois jours de repos et de la limite de 48 h dans un litige de transport sanitaire. L’arrêt illustre aussi la nécessité d’établir l’existence d’un décompte par quatorzaine dans l’entreprise. [CA Aix-en-Provence, 4 octobre 2024, RG 21/17852](https://www.courdecassation.fr/decision/6700d6c8836fac7141b7e7ca)

## Paramètres de simulation en Direction

Ouvrir **Direction**, puis **Pilotage économique**. Le taux brut et le coefficient sont des nombres strictement positifs. Les valeurs initiales sont **12,79 €/h** et **1,42**, avec une date d’effet non renseignée. Les avenants salariaux du transport sanitaire fournissent des minima selon la classification et la date applicable. La mise à jour des paramètres de CAPSOTIME est manuelle. [Rémunérations conventionnelles des personnels ambulanciers, avenant n° 8 du 6 mai 2025](https://www.legifrance.gouv.fr/conv_coll/id/KALITEXT000052051824/)

Le clic sur **Appliquer les paramètres** valorise l’import et le scénario visible avec le même barème, dans les fiches, l’aperçu et la consolidation. La date d’effet est une référence déclarée pour le taux et le coefficient, y compris pour un import horizontal non daté. Un barème unique est utilisé pour toute la période, sans proratisation ni historique automatique. L’actualisation, la réinitialisation des SIM et la sortie de Direction préservent les paramètres tant que la page reste ouverte. Le rechargement rétablit les valeurs initiales.

- Coût chargé complet des HS = `(HS25 × 1,25 + HS50 × 1,50) × taux brut × coefficient`.
- Dont majorations chargées = `(HS25 × 0,25 + HS50 × 0,50) × taux brut × coefficient`.

Les deux montants et leurs écarts sont calculés avant arrondi, puis affichés au centime. La consolidation additionne les calculs individuels à pleine précision. Ces montants portent sur les HS du modèle. La paie complète et les économies effectivement réalisées sont hors du périmètre du calcul.

## Vérification en entreprise

Faire confirmer le profil temps complet, le régime et l’accord applicables, les deux semaines consécutives, les repos constatés et le compteur de travail effectif. Faire valider par la personne chargée de la paie les paramètres applicables à la période et quelques cas de référence, dont les seuils et un dépassement de 48 h. Les cas reproductibles et les écarts entre versions figurent dans le [rapport de vérification](RAPPORT_VERIFICATION_MISSION6.md).
