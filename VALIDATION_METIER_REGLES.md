# CapsoTime — validation des règles de calcul existantes

Recherche : 12 novembre 2026. Branche : `fix/fiabilisation-capsotime`. Moteur de référence : `b78cc19cb3703fcc866fd0566e20ee523ce92e69`.

**Le porteur du projet est le référent métier et le décisionnaire final. Aucune formule conventionnelle n’a été modifiée. Les tests techniques ne valent pas validation conventionnelle.** Ce document accompagne le prototype, dont les calculs sont signalés provisoires.

Le périmètre reste le pilotage opérationnel et économique des HS à partir des durées journalières du système source. Les limites des données ne donnent lieu à aucun module de paie, d’absences, de pauses ou de repos.

## Tableau soumis à validation explicite

**VALIDER** confirme une règle pour le profil retenu. **CORRIGER** autorise une correction déterminée, avec ses résultats attendus. **À APPROFONDIR** laisse la formule inchangée en attendant sa justification. L’orientation proposée ci-dessous n’est jamais une décision reçue.

| ID / priorité | Règle et source | Implémentation actuelle | Écart, condition et exemple | Modification éventuellement proposée | Orientation proposée | Décision du porteur |
|---|---|---|---|---|---|---|
| R1 / P1 | Base 35 h à temps complet [S1] ; semaine lundi-dimanche par défaut [S2] | `lib/core.js:19–25`, dates alignées sur le lundi | 39 h → 4 HS. Concordance pour ce profil, sous réserve du régime applicable | Conserver pour le régime 7 jours confirmé ; aucune correction appliquée | **VALIDER** sous ces conditions | **Non reçue** |
| R2 / P1 | Premières 8 HS à 25 %, suivantes à 50 %, avec réserve concernant les accords d’entreprise [S3, S4] | `lib/core.js:21–25` : tranche 35–43 h puis au-delà | 44 h → 8 h à 25 % + 1 h à 50 %. Aucun accord d’entreprise fourni | Conserver si cette grille s’applique à l’entreprise ; soumettre toute autre grille avec sa source | **VALIDER** sous ces conditions | **Non reçue** |
| R3 / P0 | Décompte sur deux semaines consécutives possible pour le personnel roulant, sous conditions [S5] | `lib/core.js:48` ne contrôle que `w1 <= 48 && w2 <= 48` | Le texte prévoit aussi au moins trois jours de repos. Les seules durées ne certifient pas l’éligibilité du régime | Confirmer son applicabilité hors du prototype ; sélection explicite du régime entreprise et statut provisoire. Aucun gestionnaire de repos proposé | **À APPROFONDIR** | **Non reçue** |
| R4 / P0 | Déclenchement des HS en 14 jours [S1, S5] | `lib/core.js:51–52` : heures au-delà de **78 h** | 39/39 → zéro HS en 14 jours, contre 4 + 4 h à 25 % en deux calculs hebdomadaires. Les sources lues ne justifient pas 78 h comme seuil universel | Préciser si 78 h est un seuil économique additionnel à une base déjà rémunérée ou le décompte de toutes les HS. La base 70 h = 2 × 35 h est une piste arithmétique à examiner, **pas une correction validée** | **À APPROFONDIR** | **Non reçue** |
| R5 / P0 | Ventilation 25/50 % en 14 jours [S3, S5] | `lib/core.js:53–54` : **7 h** à 25 % au-delà de 78 h, puis 50 % au-delà de 85 h | 43/42 → 7 h à 25 %, zéro à 50 %. Les textes lus ne justifient pas directement cette tranche de 7 h | Soumettre base et ventilation ensemble. Ne remplacer automatiquement ni 78 par 70, ni 7 par 8 ou 16 | **À APPROFONDIR** | **Non reçue** |
| R6 / P0 | Limites hebdomadaires et conditions du décompte sur deux semaines [S5, S6] | `lib/core.js:48–62` : si une semaine **dépasse** 48 h, somme de deux calculs hebdomadaires | 48/30 → 0 € ; 49/29 → 345,07 €, pour un même total de 78 h. Le comparateur est strictement `> 48` | Confirmer la règle de repli et ses frontières. Aucun changement du comparateur ou du calcul appliqué | **À APPROFONDIR** | **Non reçue** |
| R7 / P1 | Nature du compteur source [S6] | `lib/core.js:38–46` additionne les durées fournies, sans conversion | 40 h importées sont traitées comme 40 h pour le calcul ; le prototype ne vérifie pas leur construction | Confirmer que le compteur fourni convient au régime choisi, sans ajouter de gestion détaillée du temps | **VALIDER** le contrat d’entrée après vérification de la source | **Non reçue** |
| E1 / P1 | Hypothèse économique, distincte d’une règle conventionnelle | `lib/core.js:8–9,25,55` : 12,79 €/h et coefficient 1,42 ; rémunération des HS avec leur majoration | À 44 h en 7 jours : 208,86 € de coût chargé des HS, dont seulement 45,40 € de majorations. Ni masse salariale complète ni marge | Conserver la formule et son libellé explicite ; confirmer les paramètres avant interprétation économique réelle. Le taux n’est pas présenté comme minimum conventionnel validé | **VALIDER**, ou **CORRIGER** explicitement les paramètres économiques | **Non reçue** |

P0 bloque une présentation comme calcul conventionnellement validé ; le prototype provisoire reste testable. P1 sécurise l’interprétation. Les choix SIM déjà approuvés restent approuvés.

## Exemples chiffrés reproductibles

Exemples fictifs avec les paramètres actuels, coûts arrondis après calcul. Appeler `CapsoCore.analyze(durées, régime, CapsoCore.DEFAULT_CONFIG)` ; répartir chaque total sur ses sept journées, sans changer sa semaine.

| Entrée | Sortie actuelle | Décision ou comportement à vérifier |
|---|---|---|
| 7J : 35 → 39 h | 0 → 4 h à 25 % ; 0 → 90,81 € | R1–R2 |
| 7J : 43 → 45 h | 8 h à 25 % inchangées ; +2 h à 50 % ; 181,62 → 236,10 € ; écart 54,49 € | Ventilation et coût complet des HS |
| 14J : 39/39 | 78 h ; zéro HS, zéro coût HS | R4 ; si le régime retenu déclenche à 35 h de moyenne, l’écart serait de 8 h sur la période. Ventilation et correction à décider |
| 14J : 43/42 | 85 h ; 7 h à 25 %, zéro à 50 % ; 158,92 € | R4–R5 à valider ensemble |
| 14J : 48/30 → 49/29 | Total inchangé à 78 h ; 0 → 345,07 € ; 6 h à 50 % après | Effet de répartition et de repli R6 |
| 14J : 48/30 → 50/30 | Ajout de 2 h ; 0 → 372,32 € ; 7 h à 50 % après | L’aperçu annonce le recalcul intégral, pas un simple tarif de deux heures |
| 14J : 49/0 | 8 h à 25 %, 6 h à 50 %, 345,07 € ; ancien statut interne `GREEN` | Interface corrigée : alertes de volume et de HS50 indépendantes, moteur identique |

Une décision sur R4–R6 doit préciser les résultats attendus pour ces cas. Un accord de principe ne sera pas transformé en formule arbitraire.

## Sources officielles consultées

- **S1** — [Code du travail, L3121-27, restitution officielle du Code du travail numérique](https://code.travail.gouv.fr/code-du-travail/l3121-27) : durée légale hebdomadaire à temps complet.
- **S2** — [Code du travail, L3121-35](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033020345) : définition supplétive de la semaine, sous réserve des stipulations prévues par le code.
- **S3** — [Accord du 16 juin 2016 spécifique au transport sanitaire, article 8](https://www.legifrance.gouv.fr/conv_coll/article/KALIARTI000033415275), IDCC 0016, étendu et en vigueur depuis le 1er août 2018 : majorations et réserve d’extension concernant l’accord d’entreprise.
- **S4** — [Code du travail, L3121-33](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000038610166/) : rôle de l’accord d’entreprise dans les majorations et plancher légal de 10 %. Ce plancher n’est pas un taux automatiquement applicable à CapsoTime.
- **S5** — [Code des transports, D3312-7](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033450235), version annoncée en vigueur depuis le 1er janvier 2017 : principe hebdomadaire et conditions du décompte sur deux semaines pour le personnel roulant. Corps de l’article directement consulté.
- **S6** — [Accord sanitaire du 16 juin 2016, article 4](https://www.legifrance.gouv.fr/conv_coll/article/KALIARTI000033415266) : temps de travail effectif, limites et conditions. Ses dispositions transitoires nécessitent de vérifier le contexte applicable ; aucune conversion ajoutée au prototype.
- **Cadre** — [Accord sanitaire du 16 juin 2016 et mentions d’extension](https://www.legifrance.gouv.fr/conv_coll/id/KALITEXT000033415253). L’IDCC couvre plusieurs activités : les textes propres aux voyageurs ne justifient pas une règle sanitaire. Son article 14 modifie le socle antérieur ; un ancien texte exige une vérification de son maintien et de son champ.

Limites : aucun accord d’entreprise, contrat, justificatif du compteur source ou dossier de validation conventionnelle fourni. Les pages officielles consultées annoncent des versions entre le 9 et le 12 novembre 2026. Cette recherche ne constitue pas une revue exhaustive de la paie ou des situations individuelles. Les distinctions hors périmètre ne créent aucun chantier supplémentaire. L’accès direct à D3312-7 a abouti ici et complète la limite de consultation signalée dans le rapport historique de mission 3, laissé intact.

## Validation avant modification

Réponse possible : `R1 VALIDER pour [profil/régime]`, `R4 À APPROFONDIR`, ou `R6 CORRIGER : [règle exacte, source, date d’effet, résultats attendus]`. Une demande de correction sans résultat déterminé donnera lieu à une proposition précise avant modification. Après validation explicite seulement : correction limitée aux règles autorisées, tests des exemples validés et conservation de la décision. Une validation logicielle ne modifie pas les textes applicables.
