# CapsoTime — audit métier et simplification

**Date : 12 novembre 2026.**
**Branche examinée :** `fix/fiabilisation-capsotime`.
**Version :** `b78cc19cb3703fcc866fd0566e20ee523ce92e69`.
**Cible :** régulateur, plusieurs décisions par jour ; paramètres et lecture consolidée sous la responsabilité de la direction.

**Conclusion :** CapsoTime est une base fiable pour lire et modifier un scénario horaire, avec un coût d’HS calculé selon un modèle déterministe. Il ne permet pas encore de décider seul d’une affectation ni de garantir le bon décompte conventionnel de chaque entreprise. Deux P0 concernent le référentiel du calcul et les alertes, avant un usage opérationnel autonome.

## Périmètre et limites de vérification

Audit en lecture seule : aucun fichier applicatif, test ou document préexistant modifié ; aucun commit, push, fusion ou déploiement. Ce rapport est le seul ajout au dépôt. Les références de lignes désignent la version ci-dessus, non une version distante supposée publiée.

Méthode : lecture du noyau, de l’interface, des décisions et des preuves précédentes ; réexécution des **61 tests du noyau en Europe/Paris**, tous réussis ; calculs indépendants de scénarios à partir des fonctions réellement chargées ; **11 observations métier dans Chromium**, avec données fictives, sandbox actif et requêtes externes bloquées. Aucune erreur JavaScript non interceptée ou requête externe observée lors de ces parcours. Les outils temporaires d’audit et traces détaillées sont séparés du dépôt, dans le répertoire de travail de mission 3.

Ces vérifications établissent des comportements du programme. Les tests de caractérisation ne constituent pas une validation juridique. Aucun accord d’entreprise, contrat de salarié, dossier conventionnel déjà vérifié, bulletin de paie ou paramétrage économique réel n’a été fourni pour cette mission. Aucun régulateur n’a été observé en situation réelle : les nombres de clics sont constatés, mais aucun gain de temps humain n’est annoncé comme mesuré.

Les textes officiels ont été consultés pour situer les règles et leurs conditions, sans mener une étude exhaustive des régimes, dérogations, absences, équivalences ou aménagements du temps de travail. L’ouverture directe de D3312-7 à la date du 12/11/2026 a échoué ; son contenu indexé sur Légifrance, version annoncée en vigueur depuis 2017, a été lu et croisé avec la fiche administrative de 2019 citée plus bas. L’état applicable à une entreprise doit être confirmé avant toute validation juridique.

**Priorités :** P0 bloquant pour une décision opérationnelle présentée comme fiable ; P1 nécessaire au parcours quotidien ; P2 amélioration ultérieure. Un P0 métier ne signifie pas qu’une réécriture technique est nécessaire.

# A. Diagnostic

## A1. VOIR, ANTICIPER, DÉCIDER : capacité réelle

| Fonction attendue | Ce qui fonctionne | Ce qui manque ou présente un risque |
|---|---|---|
| **VOIR** | Totaux de scénario, HS consolidées, coût chargé des HS, cellules RÉAL./PRÉV./SIM et filtres | Semaine opérationnelle non sélectionnable en seconde semaine ; détail individuel des HS absent ; actualité et nature du compteur source non établies |
| **ANTICIPER** | Conséquence d’une modification horaire manuelle, sans perdre les SIM au déplacement du curseur | Pas d’extrapolation automatique ; pas d’heures restantes avant tranche ; pas de comparaison avant/après ; certains ajustements horaires impossibles |
| **DÉCIDER** | Comparaison horaire possible si le profil de calcul et les entrées sont adaptés | Disponibilités, qualifications, missions, repos et contraintes d’affectation absents ; couleurs insuffisantes pour prioriser tous les risques |

**Une marge sous un seuil économique n’est ni une disponibilité réelle ni une autorisation de travail.** Le logiciel peut fournir un compteur pour éclairer l’arbitrage, pas certifier l’affectation.

## A2. Corrections précédentes à préserver

- Les imports invalides sont bloqués et ne remplacent pas partiellement les données.
- Les matricules et toutes les durées restent obligatoires ; un vide n’est pas un zéro.
- Les dates, décimales et changements d’heure sont traités explicitement.
- Une simulation reste SIM, y compris à zéro ou à la valeur initiale, pendant toute navigation.
- Les entrées importées ne sont pas modifiées par la simulation.
- Fiches, totaux, filtres, tri et export utilisent le même scénario.
- « Coût chargé des HS » décrit mieux le montant que l’ancien libellé « Surcoût ».
- Le CSV reste un export de consultation, clairement distinct d’une sauvegarde.

Les limites constatées ci-dessous ne justifient pas d’annuler ces corrections. Elles concernent le contrat métier, la portée des indicateurs et le parcours d’utilisation.

## A3. Heures réalisées, prévues, simulées et projetées

Sources : `lib/core.js:284–304`, `index.html:172–190` et `index.html:370–380`.

Le fichier source fournit des durées journalières, sans statut de réalisation certifié. Pour une cellule non simulée, RÉAL. signifie « import situé avant ou au repère » ; PRÉV. signifie « import après le repère ». Déplacer ce dernier change cette lecture, sans nouvelle donnée de pointage. L’interface l’explique : c’est un repère, pas une validation de réalisation.

SIM est un statut explicite prioritaire. Le curseur ne l’efface pas et ne le convertit pas en réalisé. Le total projeté est la somme des imports non remplacés et des valeurs simulées qui les remplacent. **Il n’y a ni double comptage de la simulation ni prédiction automatique des journées futures.**

Exemple fictif vérifié avec le noyau : import de semaine `[8,8,4,10,10,0,0]`, repère mercredi, jeudi simulé à 12h. Le scénario contient **20h RÉAL. selon le repère + 10h PRÉV. + 12h SIM = 42h projetées**. Le volume visible est 42h ; cette décomposition n’est pas récapitulée à l’écran. Selon le modèle hebdomadaire actuel, la marge jusqu’à 43h projetées est 1h ; calculer 43−20 donnerait 23h et ignorerait le travail déjà prévu. Le terme « heures restantes » doit donc préciser sa base.

Une entrée zéro est une donnée explicite : elle ne démontre ni un repos juridiquement qualifié, ni une disponibilité pour une mission. Une prévision manquante ne doit pas être saisie à zéro pour contourner la validation.

## A4. Règles codées, paramètres d’entreprise et hypothèses économiques

| Élément | Implémentation actuelle | Nature à distinguer |
|---|---|---|
| Calcul 7 jours | Au-delà de 35h, 8 premières HS à 25 %, puis 50 % | Règle à rattacher au régime applicable ; pas un contrat universel pour tout salarié |
| Calcul 14 jours, deux semaines ≤48h | HS au-delà de 78h ; 7 premières à 25 %, puis 50 % au-delà de 85h | Origine et portée non justifiées par le dépôt ; ne pas assimiler automatiquement à une règle conventionnelle validée |
| Une semaine >48h | Abandon de la branche précédente, addition de deux calculs hebdomadaires | Règle existante de repli, non explicitée au régulateur |
| Couleurs | 7J : orange dès 39h, rouge au-delà de 43h ; 14J : orange dès 78h, rouge au-delà de 85h | Seuils de pilotage à qualifier ; pas une validation des limites de travail |
| Radar | Trois premiers jours importés : orange >24h, rouge >27h ; visible seulement pour un repère 0 à 2 | Heuristique organisationnelle historique, pas une règle réglementaire |
| Taux et charges | 12,79 €/h et coefficient 1,42 identiques pour tous | Hypothèses économiques fixes ; leur validité réelle n’est pas établie |
| Identification du temps | Tableau d’heures, sans définition de compteur | Le sens doit être établi : temps de travail effectif, amplitude, temps de service, temps rémunéré… |
| Bornes d’import | Jusqu’à 10 000h par cellule, entre autres plafonds techniques | Protection informatique ; aucune validation de durée de travail autorisée |

Sources : `lib/core.js:7–12`, `lib/core.js:19–66`, `lib/core.js:71–90`, `index.html:127–130`, `index.html:207`.

Les constantes ne sont pas administrables dans l’interface. Le régulateur dispose d’un seul profil implicite. La direction ne peut pas y déclarer le régime applicable, les taux individuels ou ses seuils organisationnels. Rendre une constante configurable ne suffirait cependant pas à transformer une hypothèse non justifiée en règle correcte.

### Repères officiels et limite de conclusion

L’[article L3121-36 du Code du travail](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033020341) donne les majorations supplétives à défaut d’accord. L’[article 8 de l’accord du 16 juin 2016 relatif au transport sanitaire](https://www.legifrance.gouv.fr/conv_coll/article/KALIARTI000033415275) mentionne les huit premières HS à 25 %, puis 50 %, avec une réserve concernant les accords d’entreprise. Cela appelle une justification spécifique du plafond de **7h** utilisé dans la branche 14J ; cela ne permet pas, sans identifier le régime et ses conditions, d’ordonner ici son remplacement par une autre valeur.

L’[article D3312-7 du Code des transports](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033450235) conditionne le recours à une moyenne sur deux semaines pour le personnel roulant notamment à trois jours de repos et au respect des limites hebdomadaires qu’il vise. Le code ne vérifie que deux totaux ≤48h pour choisir sa branche : il ne dispose pas de la qualification du personnel ni des données nécessaires à la vérification des repos. La [fiche Ambulanciers de la DIRECCTE Bretagne, mars 2019](https://bretagne.dreets.gouv.fr/sites/bretagne.dreets.gouv.fr/IMG/pdf/les_heures_supplementaires-3.pdf) fournit un repère administratif historique concordant, pas une validation actuelle de chaque situation d’entreprise.

**Conclusion indépendante :** l’applicabilité du modèle 14J, la base 78h, la tranche de 7h, les conditions du repli et la nature des heures importées doivent être documentées ensemble. Aucun seuil n’est modifié par cet audit. Le travail conventionnel antérieur doit être récupéré et confronté aux cas décrits, plutôt que remplacé par une nouvelle règle supposée.

## A5. Ce que signifie le coût

Formule réellement exécutée :

```text
Coût chargé des HS = (HS25 × 1,25 + HS50 × 1,50) × 12,79 × 1,42
```

Le montant comprend la rémunération complète des heures classées supplémentaires et leur majoration, chargées selon le coefficient du modèle. Il exclut le salaire de base et ne représente pas la masse salariale totale. Les primes, taux propres aux salariés, absences, remboursements et autres effets de paie ne sont pas modélisés.

Pour **44h en 7J**, le code retourne 8 HS25 et 1 HS50 :

| Quantité calculée à partir des constantes du logiciel | Montant non arrondi |
|---|---:|
| Coût chargé des HS affichées par le moteur | 208,8607 € |
| Seules majorations de ces mêmes HS, avec le même coefficient | 45,4045 € |
| Base théorique de 35h au même taux et coefficient | 635,6630 € |
| Base théorique précédente + HS | 844,5237 € |

Les deux dernières lignes sont une illustration arithmétique, pas un salaire réel ni un coût employeur complet. Le libellé actuel doit être conservé dans son périmètre. Une heure à 50 % n’est pas automatiquement déficitaire : le code ne contient ni revenu de mission, ni contribution, ni coûts complets d’exploitation permettant cette conclusion.

# B. Anomalies et risques traçables

Les constats de calcul ou d’interface sont de confiance élevée lorsqu’ils sont reproduits. Une absence de justification réglementaire n’est pas une preuve de violation : le risque porte sur une utilisation présentée comme validée sans dossier permettant de l’établir.

## M01 — P0 bloquant : profil métier non établi et mode d’affichage lié au régime de calcul

**Sources :** `lib/core.js:7–12`, `lib/core.js:19–64`, `index.html:207`, `index.html:331–334`.

**Reproduction :** deux semaines de 39h donnent 4 HS25 et 90,809 € pour la première semaine en mode 7J ; deux calculs 7J donnent 181,618 €. Le même ensemble de 78h donne zéro HS et zéro coût en mode 14J. À 85h avec deux semaines ≤48h, la branche 14J retourne 7 HS25. Aucune fiche de régime n’explique la différence, la base 78h ou le plafond 7h.

**Risque :** le bouton 7/14 jours change une règle de calcul, pas seulement le zoom d’affichage. Il ne faut pas que le régulateur choisisse implicitement le régime de rémunération en naviguant. Le contrat du compteur, le périmètre des salariés et les conditions de quatorzaine ne sont pas vérifiés. Un tableau de 14 durées égales à 5h est accepté et traité sans aucun examen de repos ; cela ne démontre ni le respect ni le non-respect de ces repos, faute d’horaires et de qualification.

**À décider/documenter :** profil validé par la direction, sources et cas de référence ; distinction régime de calcul/étendue affichée ; éléments économiques réellement couverts. Aucun remplacement automatique par une nouvelle base ou tranche n’est recommandé sans cette validation.

## M02 — P0 bloquant : vert et filtre rouge ne reflètent pas tous les risques à 50 %

**Sources :** `lib/core.js:29–34`, `lib/core.js:44–64`, `index.html:142–149`, `index.html:313–321`.

**Reproduction observée dans le navigateur :** semaine 1 `[10,10,10,10,9,0,0]`, semaine 2 à zéro. Le moteur compte **49h, 8 HS25, 6 HS50 et 345,0742 €**, mais la fiche 14J est **verte**. Le filtre ROUGE la cache, tandis que le compteur global HS50 affiche bien 6h.

Avec une seconde fiche à 84h réparties 44/40, cette dernière est placée avant celle de 49h, puisque le tri utilise le total décroissant. Ce tri est cohérent avec son implémentation, mais ne classe ni l’urgence des HS50 ni la capacité résiduelle.

**Risque :** fausse tranquillité et risque prioritaire non retrouvé par le filtre attendu. Le seuil hebdomadaire de 48h utilisé par le programme est également dépassé sans alerte distincte. Cela ne tranche pas la légalité d’une situation dérogatoire éventuelle ; cela démontre l’absence de contrôle correspondant.

**Recommandation :** distinguer HS50 présentes, proximité de tranche et état des contrôles réglementaires, avec « non évalué » si les données manquent. Ne pas assimiler le rouge économique à une perte de marge certaine, ni le vert à une autorisation de programmation.

## M03 — P1 nécessaire : la semaine opérationnelle et « demain » ne sont pas identifiés sans ambiguïté

**Sources :** `lib/core.js:39`, `lib/core.js:73`, `index.html:210`, `index.html:250`, `index.html:324–334`, `index.html:370–385`.

**Reproduction navigateur :** importer 35h en semaine 1 et 45h en semaine 2 ; placer le repère au vendredi de semaine 2, puis cliquer 7 JOURS. L’écran revient aux **35h de semaine 1** et le repère est ramené à l’indice 6. La vue 7J ne sélectionne jamais les indices 7 à 13.

Les imports horizontaux ne portent pas de date de début. Les labels M1/M1 et M2/M2 ne distinguent pas mardi et mercredi. Le repère initial est fixé à l’indice 4, indépendamment de la date réelle.

**Risque :** répondre sur la mauvaise semaine ou journée, notamment pour « demain ». Ce défaut de parcours n’est pas une régression de la conservation des SIM.

**Recommandation :** semaine 1/2 et dates explicites ; différencier le choix de semaine du régime de calcul ; afficher la période et l’actualité de la source. Aucun régime ne doit être changé pour résoudre un problème de calendrier.

## M04 — P1 nécessaire : bascule de calcul à 48h non expliquée au moment de la décision

**Sources :** `lib/core.js:48–62`, `index.html:198–199`, `index.html:371`.

**Reproduction :** semaine 1 `[10,10,10,10,8,0,0]` et semaine 2 `[6,6,6,6,6,0,0]` : total 78h et coût nul en 14J. Ajouter 2h au vendredi de semaine 1 donne 50/30 : **80h, 8 HS25, 7 HS50 et 372,3169 €**. La fiche reste orange. À total identique de 78h, 48/30 donne 0 €, mais 49/29 donne 345,0742 €.

**Risque :** une variation importante provient du changement de branche et pas uniquement du prix des deux heures ajoutées. Le régulateur ne reçoit pas cette explication. Afficher simplement `85 − total` comme « heures restantes avant 50 % » serait également trompeur dans ce cas.

**Recommandation :** justifier d’abord la règle avec M01, puis exposer la branche effective et les conséquences d’une modification. Ne pas « lisser » artificiellement cette discontinuité ni modifier la formule dans une opération de simplification.

## M05 — P1 nécessaire : ajout/retrait exact de deux heures incomplet ou trop coûteux en actions

**Source :** `index.html:252–259`.

**Reproduction navigateur :** le clic parcourt `[0,5,6,7,8,9,10,11,12]`. Depuis 8h, atteindre 6h nécessite **7 clics**, via 9,10,11,12,0 et 5. Depuis 7h30, le premier clic donne 0h ; **9h30 n’appartient jamais aux valeurs proposées**. Depuis 0h, une prévision exacte de 2h est impossible.

**Risque :** mauvais ajustement, allers-retours et abandon d’une simulation pertinente. Il s’agit d’une limite d’interaction, pas du moteur conventionnel.

**Recommandation :** saisie précise en heures/minutes et ajustement direct ±2h, conservant les contrôles et le statut SIM explicite. Le coût doit être recalculé à partir de cette valeur exacte.

## M06 — P1 nécessaire : impact marginal absent et hypothèses économiques non individualisées

**Sources :** `lib/core.js:7–9`, `lib/core.js:25`, `index.html:198–199`, `index.html:303–311`, `index.html:360–374`.

**Reproduction navigateur :** en 7J, passer de 41h à 43h affiche successivement **136 € puis 182 €** de coût chargé des HS. Il n’existe aucun affichage de l’écart. Le calcul non arrondi donne un écart de **45,4045 €**, pas 46 €. Passer de 43h à 45h produit un écart de **54,4854 €**, selon le même modèle.

**Risque :** calcul mental sur des montants arrondis ; confusion entre le stock d’HS, le coût de la décision et la seule majoration. Le taux commun 12,79 et le coefficient commun 1,42 ne permettent pas de garantir l’écart économique réel de deux salariés différents.

**Recommandation :** comparaison avant/après de l’action avec écarts d’heures par tranche et coût chargé au centime, profil économique identifié. Ne pas afficher une économie nette ou une perte de marge sans les données nécessaires. Le libellé actuel « Coût chargé des HS » reste pertinent.

## M07 — P1 nécessaire : capacité affectable et réalisé réel non démontrables

**Sources :** `lib/core.js:269–272`, `lib/core.js:287–290`, `index.html:176–177`, `index.html:370–380`.

**Reproduction :** deux collaborateurs avec les mêmes durées et des disponibilités différentes ont le même résultat, car disponibilité, qualification et mission ne font pas partie des entrées. Déplacer le repère du lundi au mardi change une cellule importée de PRÉV. à RÉAL., sans nouveau pointage ; la cellule SIM, elle, reste correctement SIM.

**Risque :** lire « reste des heures » comme « disponible et qualifié demain » ou lire RÉAL. comme une donnée validée indépendamment du repère. L’interface précise déjà le sens du repère : conserver cette transparence et la liberté de navigation, sans annoncer une preuve que la source ne fournit pas.

**Recommandation :** nommer la marge horaire projetée selon le profil, rendre la provenance et la fraîcheur visibles et distinguer les vérifications d’affectation restant à réaliser. Ne pas créer un faux moteur de conformité ou un statut de disponibilité à partir d’un zéro.

## M08 — P1 nécessaire : continuité fragile pour plusieurs actualisations par jour

**Sources :** `index.html:207–210`, `index.html:263–273`, `index.html:374`, `lib/core.js:272`, `lib/core.js:311–321`.

**Reproduction navigateur :** après une simulation de mardi de 8h à 10h, réimporter la même source valide avec le même matricule remplace la table et supprime la SIM. Un rechargement revient à la démonstration, conformément au comportement documenté et aux tests existants. Le CSV de consultation ne permet pas de restaurer cette session.

**Risque :** perdre le contexte d’un arbitrage en actualisant le réalisé, ou devoir reconstituer les simulations plusieurs fois par jour. Le remplacement valide est le fonctionnement actuel de l’import ; ce n’est pas une régression du correctif de navigation, qui ne promet pas une fusion d’imports.

**Recommandation :** décider explicitement du protocole de remplacement et de conservation avant un usage quotidien : au minimum avertir sur les simulations actives et les conséquences. Ne pas fusionner automatiquement des versions ni transformer une SIM en réalisé. Ne pas présenter le CSV comme une sauvegarde et ne pas déduire de ce besoin qu’un backend SaaS est indispensable.

## M09 — P2 : radar historique et couleurs concurrentes

**Sources :** `index.html:127–164`.

**Reproduction navigateur :** trois premiers jours importés de 8h : radar vert à 24h. Passer le mardi simulé de 8h à 12h peut porter le total hebdomadaire à 44h : fiche rouge, radar toujours vert à 24h, explicitement étiqueté « Import LMM ». Après mercredi le badge est figé ; il ne propose pas un nouveau LMM pour la seconde semaine.

Le libellé rend la différence correcte et les calculs ne divergent pas. Le risque est un signal historique trop saillant pour une décision actuelle. Le placer dans un détail « import de référence » peut simplifier davantage que changer sa source de calcul. La priorité d’une alerte ne doit pas dépendre de la position d’un curseur de consultation.

## M10 — P2 : total des montants arrondis différent de l’arrondi consolidé

**Sources :** `index.html:199`, `index.html:303–311`, `index.html:363`.

**Reproduction navigateur :** deux collaborateurs à 36h en 7J coûtent chacun 22,70225 € dans le modèle. Chaque fiche affiche 23 €, soit 46 € si on les additionne ; l’en-tête affiche 45 €, arrondi de 45,4045 €.

Le total consolidé est arithmétiquement correct avant arrondi. Ce n’est pas une erreur de formule. Une note d’arrondi ou un détail en centimes suffit ; ne pas faire de cette différence mineure une priorité supérieure aux P0.

## Reproduction compacte des principaux calculs

Depuis le dossier du dépôt, cette commande lit le noyau sans modifier de fichier :

```sh
node - <<'JS'
const c = require('./lib/core.js');
const seven = values => [...values, ...Array(7 - values.length).fill(0)];
const schedule = (a,b=[]) => [...seven(a), ...seven(b)];
const cases = {
  '39/39': schedule([8,8,8,8,7],[8,8,8,8,7]),
  '49/0': schedule([10,10,10,10,9]),
  '48/30': schedule([10,10,10,10,8],[6,6,6,6,6]),
  '49/29': schedule([10,10,10,10,9],[6,6,6,6,5]),
  '50/30': schedule([10,10,10,10,10],[6,6,6,6,6]),
  '35/45': schedule([7,7,7,7,7],[9,9,9,9,9])
};
for (const [name, hours] of Object.entries(cases)) {
  console.log(name, {
    week1:c.analyze(hours,'7J',c.DEFAULT_CONFIG),
    fortnight:c.analyze(hours,'14J',c.DEFAULT_CONFIG)
  });
}
JS
```

Pour M02 dans l’interface, choisir un import de 14 jours et coller cette source fictive complète :

```text
Matricule;Nom;L1;M1;M1;J1;V1;S1;D1;L2;M2;M2;J2;V2;S2;D2
X;Risque49;10;10;10;10;9;0;0;0;0;0;0;0;0;0
Y;Total84;9;9;9;9;8;0;0;8;8;8;8;8;0;0
```

Le tri place Total84 devant Risque49 ; le filtre rouge ne retrouve pas Risque49, malgré les 6 HS50 comptées globalement. Ces exemples sont des scénarios de vérification, pas des plannings déclarés conformes.

# C. Parcours du régulateur

| Question | Ce qu’il peut faire aujourd’hui | Ce qu’il ne peut pas démontrer | Priorité |
|---|---|---|---|
| **1. Qui a encore de la capacité cette semaine ?** | Lire les totaux et filtrer les couleurs | Bonne semaine en semaine 2, marge après travail prévu, disponibilité et qualification | P0 pour l’interprétation des alertes ; P1 calendrier et marge projetée |
| **2. Qui risque d’atteindre la tranche à 50 % ?** | Déduire un risque de certains totaux si le régime est connu | Liste fiable de tous les risques en 14J, durée restante, conditions de bascule de régime | P0 alertes ; P1 anticipation explicite |
| **3. Quel salarié programmer demain ?** | Comparer des scénarios horaires une fois les candidats vérifiés ailleurs | Date sans ambiguïté en tout contexte, repos, disponibilités, qualifications, couverture de mission | P1 parcours ; aucune affectation certifiée sur le seul compteur |
| **4. Que se passe-t-il si j’ajoute ou retire 2h ?** | Voir des scénarios avec certaines valeurs et conserver les SIM | Saisir systématiquement exactement ±2h ; ajustement simple des fractions d’heure | P1 saisie exacte |
| **5. Quel impact économique ?** | Voir le coût chargé des HS selon le modèle commun | Delta direct, coût employeur complet, coût individualisé, CA ou marge de la mission | P0 profil ; P1 comparaison avant/après |
| **6. Quels risques prioritaires ?** | Voir des couleurs et un tri décroissant des volumes | Ordre de traitement par proximité de tranche ou contrainte ; séparation nette risque économique/réglementaire | P0 alertes ; P1 ordre opérationnel |

### Parcours réaliste à viser sans transformer CapsoTime en ERP

1. Le régulateur confirme la date/période, l’actualité des données et le profil défini par la direction.
2. Il repère un compteur à examiner, avec marge projetée et alertes qualifiées, sans confondre celles-ci avec une disponibilité.
3. Il vérifie les conditions d’affectation dans ses sources opérationnelles, ajuste une durée exacte, lit l’écart et garde la décision explicitement simulée tant qu’elle n’est pas réalisée.

Aujourd’hui, les étapes de calcul et de conservation des SIM existent. Le choix de semaine, la saisie, la lecture d’écart et la priorisation imposent encore du calcul mental ou des contournements. La vérification réelle de l’affectation reste extérieure à l’application.

# D. Les cinq simplifications à plus fort impact

## 1. P0 — Un profil de référence défini par la direction, visible sans être manipulé au quotidien

Formaliser la nature des heures, le régime, ses conditions, les taux et le périmètre du coût. Afficher un résumé du profil actif, sa période et sa provenance ; placer le détail dans une section direction. Un choix 7/14 de consultation ne doit pas être confondu avec un choix de régime de paie.

**Effet attendu :** savoir sur quelle base décider, sans demander au régulateur de réinterpréter les règles à chaque écran. **Vérification future :** chaque résultat porte un profil approuvé et des cas attendus, ou reste explicitement indicatif si la validation manque.

## 2. P0 — Une liste de priorités qui sépare flexibilité, risque économique et contrôle réglementaire

Afficher par collaborateur les HS50 présentes et la marge projetée avant changement de tranche, en tenant compte des conditions de bascule du modèle. Le tri doit répondre au besoin choisi — risque ou marge horaire — plutôt qu’imposer le plus gros volume en premier.

Les HS25 ne doivent pas être présentées comme une faute : elles peuvent relever d’une flexibilité productive choisie. Les HS50 sont un coût à examiner, pas une preuve de déficit. Une limite réglementaire doit avoir un signal distinct, avec un état « non évalué » quand les entrées ne permettent pas de conclure. Les couleurs économiques ne donnent jamais un visa de conformité.

**Vérification future :** Risque49 reste identifiable malgré son faible total de quatorzaine ; un filtre visant les HS50 ne l’exclut pas ; aucun manque de données de repos n’est présenté comme un contrôle réussi.

## 3. P1 — Dates, bonne semaine et qualité du réalisé au premier regard

Afficher les jours datés et permettre de consulter semaine 1 ou 2 sans changer implicitement le régime validé. Clarifier la date d’actualisation et le caractère déclaré du réalisé. Garder SIM prioritaire et la navigation libre, conformément à la décision déjà validée.

**Effet attendu :** répondre à « cette semaine » et « demain » sans reconstruire le calendrier ni supposer la fraîcheur d’un import. **Vérification future :** dans le cas 35/45, consulter la seconde semaine présente ses 45h, tout en conservant le cadre de calcul validé ; aucun déplacement de repère ne transforme une SIM en réalisé.

## 4. P1 — Un ajustement exact et son impact avant/après sur le même écran

Permettre une durée précise en heures/minutes et un ajustement ±2h. Montrer immédiatement le changement d’heures par tranche et le delta de coût chargé du modèle, à côté du total projeté. Indiquer une bascule de régime si la règle validée en prévoit une.

**Effet attendu :** retirer les cycles de clics et le calcul mental sur des montants arrondis. **Vérification future :** 7h30→9h30 et 8h→6h sont réalisables directement ; les écarts 41→43 et 43→45 correspondent aux cas approuvés ; aucune marge ou économie nette n’est inventée.

## 5. P1 — Une vue de travail stable pour le régulateur, avec le détail direction au second niveau

Garder au premier niveau : période/fraîcheur, profil résumé, risques, valeurs de la journée, total projeté, ajustement et impact. Conserver visibles les états de données et l’absence de sauvegarde. Réserver au détail : formule complète, coefficient de charges, explications longues, radar d’import historique, provenance des bibliothèques et consolidation direction approfondie.

Prévoir explicitement le devenir d’une session lorsque le régulateur actualise sa source : avertissement sur les SIM actives et protocole validé de remplacement/conservation. Le sujet est la continuité du travail, pas l’ajout automatique d’un serveur ou d’une fusion de données.

**Vérification future :** le régulateur n’a pas besoin de relire les paragraphes techniques pour ajuster une journée ; un réimport ou rechargement ne lui laisse pas croire que ses simulations seront récupérables par le CSV. Un essai avec des régulateurs doit mesurer les interactions et erreurs avant de revendiquer un gain de temps.

**P2 à traiter ensuite :** détail des arrondis, choix d’affichage du radar historique et confort mobile. Ne pas lancer de refonte esthétique, d’agent IA, de solveur d’équipages ou de moteur de paie complet pour résoudre ces cinq besoins.

# E. Plan d’exécution proposé — trois étapes maximum

Les étapes ci-dessous sont proposées pour une mission ultérieure autorisée. Aucune n’est implémentée pendant cet audit.

## Étape 1 — P0 : sécuriser le contrat métier et la signification des alertes

Récupérer les vérifications conventionnelles existantes, identifier les profils effectivement visés et faire approuver leurs cas de référence par la direction avec la compétence paie/conventionnelle nécessaire. Séparer règle applicable, paramètre d’entreprise et hypothèse de coût. Définir les états économiques et réglementaires sans promesse de conformité à partir de données absentes.

**Critères de réussite :**

- Chaque constante 35/43, 78/85, 7h à 25 %, 48h, taux et charges a une justification ou un statut d’hypothèse clairement affiché.
- Les cas 39/39, 48/30, 49/29, 49/0 et 50/30 ont des résultats attendus approuvés, ou sont explicitement hors profil ; aucun résultat juridique n’est déduit des seuls tests actuels.
- Une présence d’HS50 ne peut pas disparaître d’un filtre destiné à la retrouver.
- Les contraintes non vérifiables restent « non évaluées » ; vert et rouge économiques ne signifient ni autorisation ni infraction établie.
- Aucune règle existante n’est changée sans validation et justification ; les protections d’import et de SIM sont conservées.

## Étape 2 — P1 : rendre les six décisions de régulation directement lisibles

Réaliser les ajustements ciblés de calendrier, liste de priorités, durée exacte et comparaison de coût. Rendre le profil direction consultable sans le mélanger à l’action quotidienne. Éviter un nouveau catalogue d’indicateurs.

**Critères de réussite :**

- Le cas 35/45 se consulte sur la bonne semaine et « demain » correspond à une date non ambiguë.
- 7h30→9h30, 8h→6h et un passage près d’une tranche se simulent sans cycle de sept clics.
- Le total, les tranches et le delta affichés correspondent aux calculs du profil approuvé et aux durées exactes ; une note ou un détail explique les arrondis.
- Les 14 positions du curseur et les vues 7/14 conservent les SIM, y compris zéro et valeur égale à l’import ; aucune consolidation automatique.
- Les 61 tests existants restent réussis, complétés par les scénarios métier approuvés ; les contrôles de source et les limites techniques restent actifs.

## Étape 3 — P1, puis P2 : vérifier la journée complète avec régulation et direction

Tester les six questions de la section C avec des régulateurs et une direction, sur des scénarios préparés sans données réelles non autorisées. Inclure début de semaine, seconde semaine, modification en cours de journée, HS50, nouveau fichier source et retour après interruption. Décider du protocole de continuité, sans traiter le CSV de consultation comme une sauvegarde.

**Critères de réussite :**

- Pour chaque question, l’utilisateur retrouve la période, le profil, la réponse calculable et les vérifications externes encore nécessaires.
- Il distingue sans aide HS25 productives possibles, HS50 à arbitrer et contrôle réglementaire non effectué ; aucun test ne suppose un CA ou une marge fictive.
- Un import actualisé ou un rechargement suit un protocole compris ; les pertes de SIM et conflits éventuels ne sont pas masqués et ne déclenchent aucune fusion automatique non décidée.
- Les nombres d’actions, erreurs d’interprétation et temps de décision sont mesurés sur le pilote ; les objectifs sont définis avant l’essai, pas présentés comme déjà atteints.
- Les P2 sont engagés uniquement si leur bénéfice est observé. La suite ne requiert pas, par défaut, de reconstruire l’application.

## Synthèse dirigeant — huit lignes

1. CapsoTime lit et simule correctement un scénario horaire ; les corrections techniques sont à conserver.
2. Son coût concerne les HS chargées, pas la masse salariale complète ni la marge.
3. Le profil conventionnel et les règles 14 jours restent à justifier avant usage autonome.
4. Une fiche verte peut contenir des HS à 50 % : les alertes sont un P0.
5. La semaine 2 et les ajustements exacts de deux heures freinent le régulateur.
6. Priorités : référentiel, alertes, calendrier, ajustement et impact lisibles.
7. La continuité des simulations doit être décidée pour les actualisations quotidiennes.
8. Cet audit ajoute uniquement ce rapport, sans modifier le code ni effectuer de commit ou de publication.
