# Lignée

Application de généalogie : arbre en éventail, documents, chronologie, carte, récit, et un pilote qui remonte les générations à partir de sources d'archives ouvertes.

Ce dépôt contient deux choses :

- **`public/`** : l'application elle-même. Du HTML, du CSS et du JavaScript, sans build ni dépendance. Elle fonctionne aussi en ouvrant `public/index.html` dans un navigateur, mais sans les sources en direct.
- **`api/index.js`** : un relais vers des sources d'archives ouvertes. Il sert deux portes :
  - `POST /api/call` pour l'application elle-même, avec `{"tool": "...", "args": {...}}` ;
  - `POST /mcp` pour l'ajouter comme connecteur personnalisé dans claude.ai, afin que la page publiée sur claude.ai puisse interroger les mêmes sources.

## Déployer sur Vercel

1. Sur vercel.com, **Add New → Project**, puis importer ce dépôt.
2. Framework Preset : **Other**. Ne rien changer d'autre : pas de build, pas de commande d'installation.
3. Déployer.

L'adresse obtenue sert à la fois l'application (testeurs sans compte Claude) et le relais.

### Vérifier après le déploiement

    curl https://VOTRE-ADRESSE.vercel.app/api
    # {"ok":true,"version":"2.0.0"}

### Variable d'environnement, facultative

| Nom | Rôle |
|---|---|
| `EUROPEANA_KEY` | Clé Europeana personnelle. Sans elle, la clé publique de démonstration est utilisée, avec un quota plus faible. |

### Brancher le connecteur dans claude.ai

Dans les paramètres de claude.ai, ajouter un connecteur personnalisé nommé **Lignee**, d'adresse `https://VOTRE-ADRESSE.vercel.app/mcp`. La page publiée sur claude.ai l'utilisera alors pour interroger les sources en direct.

## Les sources

| Outil | Source | Couverture |
|---|---|---|
| `insee` | fichier des personnes décédées, via matchID | France, décès depuis 1970 |
| `wikitree_chercher`, `wikitree_famille`, `wikitree_sources` | WikiTree | monde |
| `archives_chercher`, `archives_acte` | Open Archives | Pays-Bas, Belgique |
| `wikidata` | Wikidata | personnalités |
| `images_lieu`, `image` | Wikimedia Commons, Europeana | images anciennes des communes |

Les sources qui refusent les robots, comme FranceArchives, Gallica, Geneanet, FamilySearch, Antenati et PARES, ne sont pas interrogeables par un serveur. L'application les propose en liens à ouvrir soi-même, et sait lire une page copiée-collée.

## Développer en local

    node tests/dev.mjs    # sert l'application et le relais sur http://localhost:8124

Les tests de bout en bout sont dans `tests/`, en Python avec Playwright.
