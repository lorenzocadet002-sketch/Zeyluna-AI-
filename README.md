<!-- Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. -->
# Zeyluna AI

**Votre infrastructure. Vos modèles. Votre intelligence.**

Zeyluna AI est une application locale et open source d’agents IA. Elle s’exécute sur votre machine, sans site, cloud, VPS ni crédit prépayé imposés. Vous connectez vos propres clés API de fournisseurs, ou vos modèles locaux compatibles ; les crédits et limites restent gérés côté fournisseur.

## Interfaces

![Conversation Zeyluna AI](./docs/screenshots/zeyluna/01-conversation.png)

![Extensions Zeyluna AI](./docs/screenshots/zeyluna/02-extensions.png)

![Réglages Zeyluna AI](./docs/screenshots/zeyluna/03-reglages.png)

![Canaux Zeyluna AI](./docs/screenshots/zeyluna/04-canaux.png)

Captures réelles de l’interface principale Zeyluna AI (`apps/zeyluna-skin`), rendue localement en mode démo signalé : agents et messages d’exemple, aucun modèle ni conteneur réels. Avec une session valide, la même interface se branche sur les fonctionnalités Rakazo 0.30.0 via `/rpc` (agents, conversations, envois, approbations).

## Principes

- Exécution locale et données sous votre contrôle.
- Aucun abonnement IA imposé ; clés API de fournisseurs tiers, open source ou payants, au choix de l’utilisateur.
- Interface Usage : requêtes, limites RPM/RPD, tokens et concurrence lorsqu’ils sont déclarés ou observés ; aucune limite inconnue n’est inventée.
- Ordinateur de l’agent visible, actions journalisées et contrôle humain prioritaire.
- Connecteurs uniquement après activation explicite par l’utilisateur.
- Aucune télémétrie ni collecte centralisée imposées.

## État

Version 0.30.0 publiée dans ce dépôt ; aucune release binaire publiée à ce stade. Installation complète, Docker/PostgreSQL, modèle réel et installeurs natifs : **NON TESTÉS** dans l’environnement de construction.

## Origine et licence

Zeyluna AI repose sur une architecture locale optimisée, assemblée à partir de composants ouverts et de développements propres. Certains composants ouverts sont distribués sous licence Apache 2.0 ; les attributions figurent dans `NOTICE` et `THIRD-PARTY-NOTICES.md`. L’identité, l’expérience utilisateur et l’évolution du produit sont assurées par Zeyluna.

Licence Apache 2.0 : voir `LICENSE`, `NOTICE` et `THIRD-PARTY-NOTICES.md`.
