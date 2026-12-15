<!-- Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. -->
# Fournisseurs et clés API

Zeyluna AI ne branche **aucun abonnement IA personnel** : pas de connexion
ChatGPT Plus/Pro, Claude Pro/Max, GitHub Copilot, SuperGrok ou X Premium,
et pas de CLI locale déjà connectée à un compte personnel (Claude Code,
OpenCode, Antigravity, Kimi Code…).

## Ce qui se connecte

- **Une clé API** d'un fournisseur tiers, open source ou payant : OpenAI,
  Anthropic, Google, OpenRouter, NVIDIA, DeepSeek, Mistral, xAI et les
  autres fournisseurs du catalogue.
- **Un modèle local ou compatible OpenAI** hébergé par l'utilisateur
  (Ollama, vLLM, llama.cpp, passerelle personnelle…).

Plusieurs clés du même fournisseur peuvent coexister ; chaque connexion est
nommée et choisie explicitement. Aucune bascule automatique entre
fournisseurs n'est imposée.

## Crédits, solde et limites : côté fournisseur

Zeyluna ne détient aucun crédit, ne revend aucun accès et ne facture pas
les modèles. Le solde, les crédits, la facturation et les limites
(requêtes par minute ou par jour, tokens par minute ou par jour, appels
simultanés) appartiennent au compte du fournisseur.

## Usage

**Réglages → Usage** montre les exécutions, tokens et coûts connus par
modèle et par connexion. Pour les clés à limites généreuses — par exemple
NVIDIA et ses requêtes par minute — Usage affiche les limites
**déclarées** dans les réglages de la connexion ou **observées** dans les
en-têtes de réponse du fournisseur. Une limite inconnue n'est jamais
inventée : elle est affichée comme gérée côté fournisseur.

Voir aussi [Modèles](./models.md).
