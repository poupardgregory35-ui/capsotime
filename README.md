# CapsoTime — prototype fiabilisé

**Mission 6.** La [passation](PASSATION_CAPSOTIME.md), les [règles métier](VALIDATION_METIER_REGLES.md) et le [rapport de vérification](RAPPORT_VERIFICATION_MISSION6.md) accompagnent la version d’essai. Le [prototype HTML autonome](https://github.com/poupardgregory35-ui/capsotime/raw/refs/heads/fix/capsotime-mission-6/prototype/CapsoTime_Prototype.html) permet la démo et le collage Excel/CSV. La version complète utilise l’import PDF en HTTP local.

![Régulation sur PC : heures et risques, sans finance](prototype/regulation.png)

Application locale dans le navigateur, sans backend, compte, base de données ou appel d’IA. Les données, simulations et paramètres économiques restent en mémoire. Un rechargement rétablit la démo avec les paramètres initiaux. Le CSV est un export de consultation dont le réimport est bloqué.

## Régulation et Direction

L’usage PC au clavier et à la souris est la référence de conception et de validation. La Régulation masque les montants financiers. **Direction**, code public **`CAPSO-DEMO`**, ajoute les estimations et l’onglet économique dans la même application. Ce contrôle dans le navigateur n’est pas une sécurité réelle et ne protège pas les données. Le fournisseur d’accès asynchrone de `lib/access.js` est remplaçable via `App({accessProvider})` ; une future authentification sécurisée devra vérifier identité, session et autorisation des données côté serveur. Aucun backend d’authentification n’est fourni par ce prototype.

**Reset simulations** annule toutes les modifications sans effacer la référence importée. **Actualiser les données** est un nouvel import manuel : seules des données valides remplacent la référence et effacent les SIM. L’heure de dernière actualisation s’affiche en heure de Paris. Un import de 14 jours conserve le régime choisi ; une source limitée à 7 jours ne permet que le calcul 7 jours. Aucun connecteur ERP opérationnel n’est annoncé. Le format source actuel ne transmet pas de statut de validation ERP ; le repère de lecture ne le remplace pas.

Dans **Direction → Pilotage économique**, saisir le taux horaire brut, le coefficient de charges patronales et la date d’effet, puis cliquer **Appliquer les paramètres**. Le taux de simulation commence à 12,79 €/h et le coefficient à 1,42. La date d’effet déclarée identifie le barème utilisé pour toute la comparaison courante. L’actualisation des données et le reset des SIM gardent les paramètres en mémoire pendant la session.

## Exécution locale

Depuis ce dossier, avec Python déjà disponible :

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Ouvrir `http://127.0.0.1:8000`. Utiliser HTTP local plutôt que `file://`, notamment pour les modules et le worker PDF. Aucune installation n’est nécessaire pour charger l’application : scripts, police et worker sont versionnés dans `vendor/`. Aucun déploiement n’est nécessaire.

## Contrat d’import

L’import est **atomique** : une erreur, une durée absente ou une confirmation de période manquante bloque le remplacement de toutes les données. Les lignes hors période sont signalées et bloquées, jamais supprimées pour calculer un résultat partiel.

Décisions validées par le propriétaire pendant la mission :

- pour une liste datée, proposer le lundi de la semaine de la première date valide et exiger sa confirmation ;
- exiger un **matricule pour chaque collaborateur et toutes les durées de la période** ; aucun zéro déduit d’un champ vide ou d’une journée absente.

### Format horizontal

Choisir 7 jours dans la fenêtre d’import pour cet exemple :

```text
Matricule;Nom;LUN;MAR;MER;JEU;VEN;SAM;DIM
A001;Collaborateur fictif;7,5;8;8;8;7:30;0;0
```

Pour 14 jours, utiliser l’en-tête `Matricule;Nom;L1;M1;M1;J1;V1;S1;D1;L2;M2;M2;J2;V2;S2;D2` et renseigner les 14 durées. Les deux `M1` et `M2` reprennent les libellés historiques mardi/mercredi. Les noms et matricules sont du texte, pas des nombres à convertir ; les zéros initiaux des matricules sont conservés.

Tabulations et points-virgules sont recommandés. Le séparateur virgule exige un en-tête et les règles CSV de quoting ; une décimale française doit alors être entre guillemets. Les virgules ne sont jamais devinées à la fois comme séparateurs et décimales. Les guillemets doubles dans un champ quoted s’écrivent `""`.

### Format daté

Exemple complet sur 7 jours, à confirmer du lundi 02/03/2026 :

```text
Matricule;Nom;Date;Durée
A001;Collaborateur fictif;02/03/2026;08:30
A001;Collaborateur fictif;03/03/2026;07:15
A001;Collaborateur fictif;04/03/2026;08:00
A001;Collaborateur fictif;05/03/2026;08:00
A001;Collaborateur fictif;06/03/2026;07:00
A001;Collaborateur fictif;07/03/2026;00:00
A001;Collaborateur fictif;08/03/2026;00:00
```

Les dates `JJ/MM/AAAA` et `AAAA-MM-JJ` sont vérifiées calendriquement. L’index de journée se calcule en jours calendaires UTC : le fuseau et les changements d’heure ne déplacent pas les journées.

Deux matricules distincts peuvent partager un nom. Un même matricule associé à des noms différents est refusé. Plusieurs durées datées d’un même matricule au même jour s’additionnent, comme dans le comportement d’origine ; le fichier source doit donc éviter les doublons de pointage. Sans matricule, les noms seuls sont refusés : aucun identifiant métier n’est inventé.

Les listes historiques `Nom Date Durée` sans matricule sont reconnues pour expliquer leur refus. Elles ne sont plus importables selon la décision du propriétaire. Les en-têtes reconnus, y compris répétés dans un PDF, ne deviennent jamais des collaborateurs.

### Durées et limites

Formats : `7,5`, `7.5`, `07:30`. Sont refusés notamment le texte, les suffixes ignorés par `parseFloat`, les négatifs, l’infini et les minutes supérieures à 59. Une cellule vide est distincte du zéro et reste invalide.

Limites techniques : 2 000 000 caractères de texte, 10 000 lignes, 500 collaborateurs, 10 000 heures par cellule ou total quotidien agrégé ; PDF de 10 Mio et 25 pages maximum. La borne informatique des durées ne constitue pas une validation des contraintes de travail. La conformité des durées n’est pas ajoutée au moteur.

Les PDF doivent contenir du texte et le même format structuré complet avec matricules. Une page sans texte bloque l’ensemble du PDF, même si d’autres pages sont exploitables, pour éviter une omission silencieuse. Aucun OCR, lecture de PDF chiffré ou reconnaissance universelle de tableaux n’est fourni. Une mise en page complexe peut nécessiter un export structuré du logiciel source. Le texte extrait et le nombre de collaborateurs doivent être vérifiés avant validation : l’extraction ne certifie pas la fidélité visuelle de tout tableau PDF.

## Calculs et scénarios

La règle métier validée pour le profil retenu utilise 35 h et 43 h en régime hebdomadaire, puis 70 h et 86 h en régime 14 jours. Les fractions d’heure sont calculées sans découpage par heure entière. Le décompte revient provisoirement à deux calculs hebdomadaires si une semaine dépasse strictement 48 h. Le régime applicable et les conditions dont les repos sont à confirmer pour l’entreprise. [Règles métier et sources officielles](VALIDATION_METIER_REGLES.md)

Le **Coût chargé estimé des HS**, visible en Direction, inclut la rémunération complète des HS, leurs majorations et les charges estimées. La ligne **Dont majorations chargées** affiche la part du supplément seul. Les comparaisons utilisent le même barème et présentent les montants arrondis au centime.

Le radar d’import a été retiré du parcours principal en mission 4 : les alertes nommées, filtres et tri suivent le scénario affiché. Le volume hebdomadaire >48h et les HS à 50 % sont deux signaux distincts ; les HS à 25 % constituent une zone de flexibilité. Le tri place les volumes >48h en premier, puis les HS50, puis les HS25. Les fiches et export partagent la même fonction de scénario. Les indicateurs globaux portent sur tous les collaborateurs ; le CSV porte sur les fiches filtrées.

**Décision du propriétaire appliquée :** les simulations restent visibles et marquées **SIM** sur toute la période, quel que soit le curseur. Celui-ci reste libre ; il n’efface aucune modification et ne transforme jamais une simulation en réalisé. Les simulations conservent leur statut même à zéro ou à une valeur identique à l’import initial, grâce à un marquage explicite indépendant de l’écart numérique.

Les cellules distinguent **RÉAL.** (import considéré réalisé selon le repère), **PRÉV.** (import prévu après le repère) et **SIM** (simulation, en ambre). Le repère ne constitue pas une validation de réalisation. Une cellule SIM reste modifiable même lorsque le repère l’a dépassée ; sa valeur importée reste intacte et est indiquée dans l’infobulle. Le clic ouvre une saisie précise (HH:MM ou heures décimales), avec raccourcis ±2h, aperçu immédiat avant/après, application explicite et annulation sans effet. Zéro et une valeur égale à l’import restent des simulations explicites. Changer de vue 7/14 jours conserve aussi les simulations hors de la vue courante.

Une seule fonction de scénario fournit les valeurs aux totaux, HS, coûts, filtres, tri et CSV. Le curseur ne change pas ces montants à vue et scénario constants. Le régime entreprise 7/14 jours est explicite. En 7 jours, sélectionner Semaine 1 ou Semaine 2 choisit les sept bonnes durées pour les compteurs, coûts, alertes et CSV. Le curseur peut parcourir les quatorze jours et sélectionne la semaine correspondante ; il ne supprime aucune SIM. La comparaison globale Import → Scénario concerne tous les collaborateurs, même sous filtre ; celle de la fenêtre de simulation compare le scénario actuel à la proposition avant application.

Une période importée de 7 jours ne permet pas d’activer la vue 14 jours : une seconde semaine inconnue ne doit pas être assimilée à zéro. Une période importée de 14 jours conserve les vues 7/14 existantes.

## Export CSV

`CapsoTime_Consultation_7J.csv` ou `14J.csv` contient le scénario filtré, en heures décimales françaises, avec BOM UTF-8 et lignes CRLF. Les champs texte sont échappés et les noms pouvant être interprétés comme formules sont préfixés par une apostrophe.

L’export est **volontairement non réimportable** : la présence de l’en-tête et de la colonne Total provoque un refus expliqué, ce qui évite les corruptions constatées par l’audit. Une sauvegarde réimportable n’a pas été ajoutée.

## Tests, sans installation

Noyau : Node 20+. La mission 6 utilise Node 24.22.3.

```sh
TZ=Europe/Paris npm test
TZ=UTC npm test
node scripts/verify-vendor.cjs
```

Le dernier contrôle vérifie les empreintes SHA-256 de toutes les ressources locales. Les sources, versions et intégrités des archives npm sont documentées dans `vendor/manifest.json`. Les licences sont livrées avec les ressources. Le moteur se teste avec le module `node:test`, sans paquet supplémentaire.

Les parcours utilisent Playwright **déjà disponible** dans l’environnement de mission (1.62.1) et Chromium. Ne pas installer de dépendance ni désactiver une protection pour les exécuter sans autorisation.

```sh
node tests/browser.cjs
node tests/standalone.cjs
```

Ce script démarre et arrête son propre serveur local. Il exige le sandbox Chromium actif (`chromiumSandbox:true`), bloque les requêtes externes et ne contourne pas TLS. Si le confinement de commande empêche le sandbox du navigateur, utiliser un environnement autorisé compatible ; ne pas ajouter `--no-sandbox` ou désactiver la sécurité Web. Dans l’environnement de mission, l’exécution hors du confinement de commande, autorisée, a permis de garder le sandbox Chromium actif.

Les résultats et captures sont écrits dans `work/test-results/` (ignoré par Git), ou dans `CAPSOTIME_TEST_OUTPUT`. Le chemin de Chromium peut être fourni avec `CAPSOTIME_CHROMIUM`. Les PDF sont générés par `tests/fixtures.cjs` avec les seuls modules Node, sans donnée réelle.

## Limites conservées

Pas de persistance ou sauvegarde automatique ; pas de paie complète, de CA ou de marge ; pas d’authentification ni isolation serveur ; pas de certification conventionnelle. Le support testé est Chromium moderne, pas une validation de tous les navigateurs ou logiciels tableurs.

React, Babel et le compilateur Tailwind historiques sont conservés pour éviter une migration. Leurs versions sont locales et fixes ; Babel/Tailwind compilent encore dans le navigateur et émettent leurs avertissements habituels. Cela reste une dette de préparation pour un futur produit de production, pas une dépendance à un CDN au chargement.

L’extraction PDF.js 6.5.438 utilise `isEvalSupported:false`, XFA désactivé et des ressources locales. Les tests ne sont pas un audit de sécurité exhaustif ni une garantie d’absence de toute vulnérabilité future. Les bibliothèques devront rester suivies.

Aucun déploiement de production, PR ou fusion n’est réalisé par cette mission.

## Livraison de la mission 4

`COMPTE_RENDU_MISSION4.md` décrit les changements et les parcours de cette livraison. `AUDIT_METIER_CAPSOTIME.md` conserve l’audit d’origine. La [documentation métier actuelle](VALIDATION_METIER_REGLES.md) reprend les décisions et limites de la mission 6.

## Résultats de mission 5

Voir `COMPTE_RENDU_MISSION5.md`, `GUIDE_ESSAI_MISSION5.md` et `verification/mission5-results.json`. Les rapports et résultats des missions antérieures restent conservés comme documents historiques. Aucun historique de scénarios, stockage persistant, connexion ERP automatique ou formule conventionnelle nouvelle n’est ajouté.
