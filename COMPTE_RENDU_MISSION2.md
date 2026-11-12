# Mission 2 — compte rendu de fiabilisation

## 1. Référence et branche

Base : `1bf769fc423a6e247e190788417164d4912d4101`, identique à `main` distant lors de la reprise. Branche de travail : `fix/fiabilisation-capsotime`. Les fichiers n’ont été modifiés qu’après création de cette branche. La référence locale `main` reste sur la base. Le commit livré est le HEAD de cette branche (`git rev-parse HEAD`).

## 2. Anomalies corrigées et preuves

| Problème initial | Correction | Preuve |
|---|---|---|
| `7,5` éclaté en 7 et 5 | Détection du séparateur et parsing numérique strict | Test de 7h30, parcours navigateur avec matricule |
| Cellules vides supprimées | Position conservée, valeur manquante distincte de zéro et bloquante | Tests d’un vide intérieur et d’une dernière cellule tabulée vide |
| Texte, négatif, infini ou heure invalide accepté | Validation complète, sans `parseFloat` permissif ni remplacement par zéro | Dix cas invalides, import atomique dans le navigateur |
| En-tête « Nom » créé comme collaborateur | En-têtes des formats documentés reconnus ; répétitions signalées | Tests d’en-tête simple/répété et parcours réel |
| Premier jour forcé lundi, DST et dates inexistantes | Jour calendaire UTC, lundi proposé et confirmé, contrôle des limites de période | Mercredi aligné, été/hiver Europe/Paris, 7/14 jours, date invalide |
| Homonymes fusionnés | Matricules source obligatoires ; noms seuls refusés ; conflits signalés | Homonymes avec deux matricules séparés, ambiguïtés bloquées |
| `7h60` et valeurs invalides affichées | Arrondi sur le total des minutes, tiret pour valeur invalide | `7.999 → 8h00`, négatifs/NaN/infini testés |
| Radar et tri mal interprétés | Radar explicitement importé ; tri sur le scénario affiché, même fonction que fiches/filtres/export | Radar 24h importées et scénario 25h ; ordre B=12h avant A=8h |
| Simulation masquée par le curseur | Statut SIM explicite, persistant à tout curseur, même à zéro ou identique à l’import ; source intacte | 14 positions dans les deux sens, coûts/HS/tri/filtre et exports stables ; vues 7/14 |
| « Surcoût » ambigu | « Coût chargé des HS » et explication des éléments inclus | Affichage testé ; formule d’origine inchangée |
| CSV corrompu ou interprété comme formule | Échappement, apostrophe de protection, heures décimales cohérentes | Téléchargement réel avec nom contenant formule, séparateur et guillemets |
| Réimport d’export altéré | Export explicitement de consultation et réimport refusé | Refus expliqué sans modification des données précédentes |
| PDF.js 3.11.174 affecté | PDF.js 6.5.438 local avec worker exact et options restrictives | PDF valide extrait à 15h45 et version vérifiée dans Chromium |
| PDF invalide/partiel ou trop lourd | Signature, taille, pages, texte et erreurs contrôlés ; une page sans texte bloque tout le fichier | PDF invalide, corrompu, sans texte, partiellement sans texte, 26 pages et >10 Mio |
| Ressources CDN flottantes | Scripts, worker et police locaux, versions et empreintes consignées | 13 ressources SHA-256 vérifiées ; aucune requête externe pendant les tests |

La règle des données absentes et matricules est celle choisie par le propriétaire : **durées complètes et matricules obligatoires**, sans exception par simple attestation. Une période de 7 jours ne crée pas une seconde semaine réputée à zéro : la vue 14 jours est désactivée pour cet import.

## 3. Fichiers concernés

- `index.html` : interface conservée, branchement du noyau, validation des imports, libellés, états d’erreur et contrôles accessibles.
- `lib/core.js` : fonctions conventionnelles inchangées, parseur strict, calendrier, formatage, scénario partagé et CSV.
- `lib/pdf-import.js` : extraction locale et limites PDF.
- `vendor/` : dépendances exactes, police, licences et manifeste de provenance/empreintes.
- `tests/core.test.cjs` : tests du noyau et caractérisation.
- `tests/fixtures/baseline-core.cjs` : copie des blocs d’origine servant de référence, jamais chargée par l’application.
- `tests/browser.cjs`, `tests/fixtures.cjs` : parcours et PDF fictifs générés sans paquet additionnel.
- `scripts/verify-vendor.cjs`, `package.json`, `.gitignore` : commandes de vérification et exclusion des résultats temporaires.
- `README.md`, `DECISIONS.md`, `verification/results.json`, ce compte rendu : contrat d’usage, décisions et preuves.

`capsotime.png` est inchangé. Aucun backend, stockage, compte, paiement, connecteur ou agent n’a été ajouté.

## 4. Tests exécutés

- **61/61 tests du noyau en Europe/Paris** ; aucun échec ou test ignoré.
- **61/61 tests en UTC** ; mêmes conditions.
- **1 000 comparaisons au moteur d’origine par exécution**, plus égalité des fonctions et paramètres.
- **26/26 contrôles navigateur** avec Chromium, Playwright 1.62.1 et sandbox actif ; aucun contournement TLS ou de sécurité Web.
- **13/13 ressources locales** vérifiées par SHA-256.
- Aucune erreur JavaScript non interceptée ni requête externe observée sur ces parcours.

Les tests de référence caractérisent les calculs existants : ils ne valident pas à nouveau la réglementation. Aucun dossier conventionnel complémentaire n’a été fourni. Les vérifications peuvent être rejouées selon le README, sans installer de dépendance pour les tests du noyau.

Avant correction, la première suite de 45 tests reproduisait 33 échecs ; elle a ensuite été étendue et adaptée aux décisions du propriétaire. Ce nombre ne représente pas 33 anomalies distinctes. La fixture historique conserve les comportements d’origine pour comparaison.

## 5. Vérifications fonctionnelles

Chargement et jeu de démonstration ; vues 7/14 ; clics de simulation et curseur ; import de décimales avec matricules ; refus atomique des valeurs invalides ; cellules vides ; homonymes ; radar ; tri ; filtres multiples ; export réellement téléchargé ; refus du réimport ; extraction et erreurs PDF ; limites de taille/pages ; rechargement et effacement ; captures ordinateur/mobile.

Les PDF et collaborateurs sont fictifs. Le test d’export protège une formule simple mais n’exécute aucun tableur. Les versions et contrôles sont consignés dans `verification/results.json`. Les captures et logs détaillés se trouvent dans le dossier de résultats local ignoré par Git, ou le chemin `CAPSOTIME_TEST_OUTPUT` utilisé à l’exécution.

## 6. Résultat de la correction du curseur

L’option 1 validée est implémentée : les simulations restent visibles et marquées SIM pendant toute navigation, sans conversion automatique en réalisé. Les statuts RÉAL./PRÉV. des données importées restent distincts, selon le repère de lecture. Le zéro simulé et une valeur simulée identique à l’import restent SIM. Les valeurs importées ne sont jamais modifiées par le curseur ou les simulations.

Un cas fictif passe de 85h importées à **90h simulées**, avec **7 HS25, 5 HS50 et 295,12925 €** de coût chargé pour ce collaborateur en 14 jours. Le navigateur vérifie la fiche à 90h / 295 € et le total de deux collaborateurs à **178h / 536 €**, sur chacun des 14 curseurs dans les deux sens. L’export conserve les mêmes valeurs. Les mêmes règles historiques donnent 48h / 317,8315 € en vue 7 jours pour ce collaborateur ; aucun régime n’a été harmonisé ou modifié.

Les six nouveaux contrôles du noyau destinés à cette correction échouaient avant implémentation. Les 61 contrôles passent après correction, dans les deux fuseaux.

## 7. Décisions métier

Toutes les décisions demandées sont validées et appliquées : lundi proposé avec confirmation ; matricules et toutes les durées obligatoires ; conservation visible des simulations avec SIM, sans consolidation. Voir `DECISIONS.md`. Aucun seuil, taux ou coefficient conventionnel n’a été réinterprété.

## 8. Risques résiduels

Mémoire uniquement, perte au rechargement ; pas de sauvegarde ; import strict demandant des sources complètes ; fidélité de tous les tableaux PDF non garantie ; traitement des doublons de pointage de même matricule à contrôler dans le fichier source ; compilation Babel/Tailwind dans le navigateur conservée ; mobile 14 jours encore dense et débordement historique possible ; compatibilité complète des autres navigateurs/tableurs non vérifiée ; sécurité des dépendances à suivre dans le temps.

## 9. Conditions avant démonstration commerciale

Utiliser un jeu fictif complet avec matricules, dans les formats documentés ; confirmer la période ; vérifier le texte PDF et le nombre de collaborateurs ; vérifier les limites de l’indicateur financier ; rappeler l’absence de sauvegarde ; montrer la distinction RÉAL./PRÉV./SIM et le scénario utilisé pour les coûts. Ne pas présenter les tests comme une certification conventionnelle, une promesse d’économie ou une validation du marché.

## 10. Recommandation

**Prêt pour examen technique et démonstration encadrée des imports, simulations et calculs**, dans les conditions du paragraphe 9. Aucune décision du curseur ne reste en attente. Aucun déploiement de production, PR ou fusion n’a été effectué ; aucune donnée salariale réelle ou dépense engagée.
