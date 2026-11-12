# CapsoTime — mission 5 : Régulation et Direction

12 novembre 2026. Branche : `fix/fiabilisation-capsotime`. Base conservée : mission 4, commit `c350e27fe344141bdc897e54692fc072517b04df`. Le PC au clavier et à la souris est la référence de conception et de validation, conformément à la précision du porteur sur les usages.

## Résultat

Une seule application, construite sur le prototype existant : **VOIR → ANTICIPER → DÉCIDER**. Aucun module de paie, ERP, planning, congés ou pauses ajouté. Aucune formule conventionnelle modifiée, aucune dépense engagée.

- **Régulation :** heures et risques, sans montants financiers dans les fiches, la consolidation, les fenêtres de simulation ou le pied de page. La recherche par nom ou matricule facilite le passage entre salariés. Les comparaisons horaires restent immédiates.
- **Direction :** bouton d’accès, contrôle de démonstration et même interface enrichie des coûts estimés et variations. L’onglet **Pilotage économique** consolide tous les salariés de la période, indépendamment des filtres de Régulation. Un clic sur un salarié retrouve sa fiche et ses simulations. Le CSV de cet onglet contient toutes les durées du scénario consolidé ; en Régulation, il reste limité aux fiches filtrées.
- **Simulations :** plusieurs journées et salariés, toujours individuels et SIM. Aucun transfert automatique d’heures. **Reset simulations** annule tout en un clic, y compris hors filtre ou dans l’autre semaine, sans effacer les imports.
- **Actualisation :** bouton **Actualiser les données**, nouvel import manuel, remplacement atomique des données valides, effacement des SIM, recalcul et heure de dernière actualisation affichée à Paris. Un refus ou une annulation conserve données, SIM et horodatage. Aucun connecteur ERP automatique annoncé.
- **Période :** un import de 14 jours conserve le régime entreprise choisi ; une source de 7 jours active le calcul 7 jours et ne permet pas de fabriquer la semaine manquante. Le calcul S1/S2, les alertes et l’export suivent la même fenêtre que l’écran.
- **Éphémère :** aucun historique ni stockage de scénario. Un rechargement revient à la démo, sans restaurer les imports, les SIM ou l’accès Direction.

## Protection et architecture

Le code public **CAPSO-DEMO** permet de tester l’entrée en Direction. L’interface annonce explicitement qu’un contrôle dans le navigateur **n’est pas une sécurité réelle et ne protège pas les données**. Le masquage financier est une fonction d’interface, pas une autorisation opposable à une personne inspectant le code ou la mémoire du navigateur.

`lib/access.js` isole un fournisseur d’accès asynchrone : `getSession()`, `signIn(credentials)`, `signOut()`. `App({accessProvider})` permet de lui substituer un fournisseur serveur. Une future authentification sécurisée devra vérifier identité, session et droits sur les données côté serveur ; les coûts confidentiels ne devront pas simplement être masqués après leur livraison à un navigateur non autorisé. Aucun compte, backend, jeton ou mécanisme de sécurité réelle n’est livré ici. La session démo reste seulement dans la mémoire du fournisseur courant.

Le composant de comparaison et les fiches reçoivent le même indicateur de mode Direction. L’onglet économique utilise le même état des salariés et le même moteur que la Régulation. Les montants et écarts sont calculés à pleine précision puis arrondis séparément au centime : les écarts d’arrondi visibles ne constituent pas une formule nouvelle.

## Référence des heures et limites de données

`schedule` reste la référence importée ; les SIM modifient uniquement la copie du scénario. Reset ne modifie pas cette référence. Les cellules classées RÉAL. selon le repère restent protégées dans cette lecture. Une actualisation remplace la référence par les nouvelles durées acceptées.

**Le format actuel fournit des durées, sans statut de validation ERP certifié.** Les contrôles prouvent que CapsoTime conserve la référence et ne la valide pas lui-même ; ils ne certifient pas qu’un logiciel ERP l’a réellement validée. Le curseur reste un repère de lecture, sans pouvoir de validation ni conversion d’une SIM en réalisé. Cette limite reste visible, sans développer un gestionnaire de pointage ou de validation.

## Vérifications exécutées

| Contrôle | Résultat |
|---|---|
| Suite unitaire en Europe/Paris | **79/79** réussis |
| Même suite en UTC | **79/79** réussis |
| Par rapport à la mission 4 | 73 tests unitaires conservés, 6 ajouts ciblés : Reset et session démo |
| Moteur initial | 1 000 comparaisons déterministes par exécution dans les tests existants ; formules et paramètres inchangés |
| Application complète dans Chromium | **41/41** parcours réussis, dont les 28 parcours de mission 4 adaptés au mode Direction pour leurs assertions financières |
| Fichier HTML autonome | **7/7** contrôles réussis en HTTP local, sans ressource auxiliaire |
| Dépendances locales | **13/13** empreintes vendor vérifiées |
| Réseau et JavaScript | Aucune requête extérieure ni erreur JavaScript non interceptée observée dans les parcours |
| Persistance | localStorage, sessionStorage, bases IndexedDB, caches, service workers et cookies absents dans le contexte testé ; rechargement sans restauration |

Les parcours vérifient explicitement : **8 h → 6 h** sur un salarié, modifications successives, aller-retour entre salariés, conservation des autres salariés et des durées source, Reset général et Reset depuis l’économie, import invalide conservant les SIM et l’horodatage, import valide les effaçant, maintien du régime 7 jours, S2 et régime 14 jours, finances absentes en Régulation, refus d’un mauvais code, entrée/sortie Direction, consolidation économique complète et retour à une fiche. Le parcours PC vérifie Entrée, Échap et le retour du focus.

Les contrôles antérieurs de décimales, matricules, dates, CSV, imports atomiques, navigation aller-retour, SIM zéro/identique et PDF restent exécutés. Le cas 49/0 continue de montrer les HS50 et le signal de volume séparément. Le contrôle mobile est une vérification ponctuelle de compatibilité ; il ne remplace pas la référence PC.

Résultats détaillés : `verification/mission5-results.json`. Traces et captures de travail : `/workspace/work/mission5-evidence/`. Les captures PC livrées sont dans `prototype/`.

## Livraison et essai

- [Prototype autonome à télécharger](https://github.com/poupardgregory35-ui/capsotime/raw/refs/heads/fix/fiabilisation-capsotime/prototype/CapsoTime_Prototype.html) : un seul fichier, démo et collage Excel/CSV, Régulation et Direction.
- [Guide d’essai PC](GUIDE_ESSAI_MISSION5.md) : 8 h → 6 h, changement de salarié, comparaison Direction, Reset et actualisation.
- Application complète : lancement HTTP local expliqué dans le [README](README.md), avec import PDF conservé.

L’ouverture directe `file://` est bloquée par la politique du navigateur de mission ; le monofichier a donc été vérifié en HTTP local, sans chargement de ressources supplémentaires. Son ouverture directe sur le poste du porteur reste à vérifier. Les tests portent sur Chromium moderne, pas sur tous les navigateurs ou environnements bureautiques. Aucun régulateur observé en exploitation réelle et aucun gain de temps humain annoncé comme mesuré.

Les rapports et résultats des missions précédentes restent des documents historiques. La publication est effectuée sur la branche dédiée ; `main` n’est pas fusionnée. La désactivation des déploiements automatiques Vercel de cette branche reste inchangée ; aucun déploiement de la mission n’est demandé.

## Points restant à validation métier

1. Régime 7/14 jours applicable à l’entreprise et pertinence du compteur de durées fourni par la source.
2. Règles 14 jours déjà identifiées : base 78 h, tranche de 7 h à 25 % et repli strictement après 48 h ; aucune correction appliquée sans décision explicite.
3. Paramètres économiques du coût estimé : taux de 12,79 €/h et coefficient de 1,42, à confirmer pour l’entreprise ; aucune valeur de paie, CA ou marge inventée.

Le [tableau métier existant](VALIDATION_METIER_REGLES.md) conserve sources, exemples et décisions attendues. Les choix SIM déjà validés ne sont pas remis en cause. Les tests techniques ne constituent pas une validation conventionnelle ; le porteur reste le décisionnaire final.
