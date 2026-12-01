# Passation fonctionnelle et technique de CAPSOTIME

**État au 1er décembre 2026.** La version d’essai de la mission 6 se trouve sur la branche `fix/capsotime-mission-6`. La référence fonctionnelle précédente est `ef0ba2b` du 12 novembre 2026. Le dernier commit de la branche de départ, `11192e2`, a ajouté la passation de la mission 5. [Rapport de vérification de la mission 6](RAPPORT_VERIFICATION_MISSION6.md)

## Parcours fonctionnels

| Parcours | Comportement |
| --- | --- |
| Régulation | Tableau des heures, recherche par nom ou matricule, filtres et alertes de dépassement. Le tri privilégie le volume hebdomadaire supérieur à 48 h, puis les HS à 50 % et la flexibilité à 25 %. |
| Simulation | Saisie d’une durée par salarié et par jour avec aperçu avant validation. Les modifications restent marquées SIM en naviguant et même à zéro ou à valeur identique à l’import. **Reset simulations** efface toutes les SIM et garde la référence. |
| Direction | **Pilotage économique** compare l’import et le scénario pour tous les salariés de la période. Les fiches, l’aperçu et la consolidation distinguent le coût chargé complet des HS et la part de majorations chargées. Le tableau permet de revenir à une fiche. |
| Paramètres économiques | Régler le taux horaire brut, le coefficient de charges et la date d’effet dans l’onglet économique. Le bouton applique le barème unique à toute la comparaison courante. La date est déclarative. Les valeurs initiales de simulation sont 12,79 €/h et 1,42. |
| Actualisation et export | Un nouvel import valide remplace la référence, efface les SIM et horodate l’actualisation en heure de Paris. Un refus ou une annulation conserve l’état précédent. Le CSV de consultation contient les durées et leurs totaux, pour les fiches filtrées ou l’ensemble de la consolidation. |

L’import exige le matricule, toutes les durées et des zéros explicites pour les jours sans durée. Un fichier daté exige la confirmation du lundi de départ. Avec 14 jours importés, choisir le régime 14 jours ou la semaine S1/S2 en régime hebdomadaire. Avec 7 jours importés, le calcul est limité à cette semaine. Le repère RÉAL./PRÉV. sert à la lecture des données et ne constitue pas un statut ERP. [Contrat d’import](README.md#contrat-dimport)

## Calculs et reprise technique

Le modèle hebdomadaire utilise **35 h / 43 h**. À la quatorzaine, la règle validée pour le profil retenu utilise **70 h / 86 h**. Les fractions comptent dans leur tranche. Le modèle revient provisoirement à deux calculs hebdomadaires si une semaine dépasse strictement 48 h. Les conditions légales et les points à valider pour l’entreprise figurent dans la documentation métier. [Règles et sources](VALIDATION_METIER_REGLES.md)

| Élément | Rôle |
| --- | --- |
| [index.html](index.html) | Interface React avec Babel et Tailwind locaux. Les réglages Direction, l’import et les SIM résident en mémoire. Un rechargement rétablit les données de démo, les paramètres initiaux et le mode Régulation. |
| [lib/core.js](lib/core.js) · [lib/pilotage.js](lib/pilotage.js) | Import et export, ventilation des heures et coûts, fenêtres 7/14 jours, comparaison des scénarios, alertes et réinitialisation. |
| [lib/pdf-import.js](lib/pdf-import.js) | Extraction locale PDF.js de texte structuré. La version complète accepte jusqu’à 10 Mio et 25 pages. |
| [lib/access.js](lib/access.js) | Adaptateur asynchrone d’accès de démonstration. La gestion de visibilité côté navigateur est destinée à l’essai sur données fictives ou anonymisées. |
| [prototype/CapsoTime_Prototype.html](prototype/CapsoTime_Prototype.html) | Fichier autonome généré avec les ressources intégrées. Il couvre la démo et le collage Excel/CSV. Pour le PDF, utiliser le dossier complet servi en HTTP local. |

Pour un premier essai, télécharger le [prototype autonome](https://github.com/poupardgregory35-ui/capsotime/raw/refs/heads/fix/capsotime-mission-6/prototype/CapsoTime_Prototype.html). L’ouverture directe dépend de la politique du navigateur. La procédure HTTP locale et les commandes de test figurent dans le [README](README.md#exécution-locale).

## Essai avant exploitation

1. Confirmer avec l’entreprise le régime et l’accord applicables, la qualité du compteur source, les repos et les paramètres salariaux de la période.
2. En local, utiliser un export représentatif anonymisé couvrant les cas ordinaires, des fractions d’heure, la frontière de 48 h et le repli. Vérifier la concordance avec quelques relevés établis par la paie.
3. Rejouer le parcours Régulation et Direction sur les postes et avec les personnes concernés. Vérifier le temps réel de préparation, d’import et de décision et consigner les écarts. L’usage partagé de données confidentielles exige une protection effective des accès et des données.
4. Comparer les coûts observés sur un même périmètre, avec les mêmes périodes et règles. Distinguer coûts ponctuels et récurrents, charge de préparation, formation, maintenance, licences et support selon les options.

La version est disponible pour essai. La validation commerciale reste ouverte.
