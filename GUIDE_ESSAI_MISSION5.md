# CapsoTime — essayer la mission 5 sur PC

Version du 12 novembre 2026, sur `fix/fiabilisation-capsotime`. Le PC, au clavier et à la souris, est la référence de l’essai.

[Télécharger le prototype HTML autonome](https://github.com/poupardgregory35-ui/capsotime/raw/refs/heads/fix/fiabilisation-capsotime/prototype/CapsoTime_Prototype.html), enregistrer le fichier puis l’ouvrir dans un navigateur. Il contient la démo, le collage Excel/CSV, la Régulation et l’accès Direction. GitHub met le fichier à disposition sans l’exécuter. Pour les PDF, utiliser la version complète du dépôt et le lancement HTTP local du [README](README.md).

## Piloter en Régulation

L’application démarre en **Régulation**, sans montants financiers. Heures, HS25/HS50 et alertes restent visibles.

1. Choisir **7 JOURS**, puis **Semaine 2**.
2. Sur Dupont Marie, cliquer le mardi PRÉV. de 8 h. Saisir `6` et comparer **35 h → 33 h** avant d’appliquer. La cellule devient **SIM 6h00** ; l’import initial de 8 h reste indiqué dans son infobulle.
3. Modifier une autre journée, rechercher un autre salarié, puis revenir sur Dupont Marie : les SIM restent présentes. Aucun transfert automatique d’heures entre salariés.
4. Déplacer le curseur, changer de semaine et revenir : les SIM gardent leur valeur et leur statut.

![Régulation sur PC : heures et risques sans montants financiers](prototype/regulation.png)

## Lire les conséquences en Direction

Cliquer **Direction**, puis entrer le code public **`CAPSO-DEMO`**.

**Ce code est une démonstration dans le navigateur, pas une sécurité réelle. Il ne protège pas les données.** Aucun mot de passe professionnel à utiliser. La session reste en mémoire et disparaît au rechargement.

La même interface ajoute le coût chargé estimé des HS et les écarts économiques. **Pilotage économique** consolide tous les salariés de la période configurée, même si une recherche ou un filtre limite les fiches de Régulation. Cliquer un salarié dans ce tableau retrouve sa fiche et ses SIM. Le CSV exporte les fiches filtrées en Régulation et tous les salariés de la consolidation dans l’onglet économique ; il contient les durées, pas un état de paie.

**Quitter Direction** masque les montants et l’onglet économique, sans effacer les simulations.

![Direction sur PC : conséquences économiques des simulations](prototype/direction-economique.png)

## Annuler ou actualiser

- **Reset simulations** annule en un clic toutes les SIM : autres salariés, autre semaine et fiches hors filtres compris. Les données source restent présentes.
- **Actualiser les données** ouvre un nouvel import manuel. Valide : il remplace les données, efface les SIM, recalcule et met à jour l’heure. Refusé ou annulé : il conserve données, SIM et heure précédente.
- Un import de 14 jours conserve le régime entreprise choisi. Une source limitée à 7 jours active le calcul 7 jours et ne permet pas de calculer une seconde semaine absente.
- Recharger rétablit la démo : aucun scénario, import ou accès Direction n’est restauré.

Exemple complet à coller en choisissant **14 jours** dans la fenêtre d’actualisation :

```text
Matricule;Nom;L1;M1;M1;J1;V1;S1;D1;L2;M2;M2;J2;V2;S2;D2
A001;Salarié A;8;8;8;8;8;0;0;8;8;8;8;8;0;0
B001;Salarié B;9;9;9;9;9;0;0;8;8;8;8;8;0;0
```

Les durées importées restent intactes pendant les simulations. Les cellules classées RÉAL. selon le repère restent protégées dans cette lecture. Le format actuel ne fournit pas de preuve de validation ERP : **CapsoTime ne valide jamais les heures réelles**, et déplacer le curseur ne prouve aucune validation. Aucune connexion ERP automatique, aucun historique et aucune sauvegarde de scénario ajoutés.

## Retour de l’essai

Vérifier si l’on peut voir un risque, comparer deux choix et mesurer les conséquences en quelques secondes. Relever les hésitations et le temps observé : aucun gain de temps humain annoncé comme mesuré. Les coûts sont des estimations d’HS, pas une paie ou une marge nette.

[Compte rendu et limites](COMPTE_RENDU_MISSION5.md) · [Règles à valider par le porteur](VALIDATION_METIER_REGLES.md).
