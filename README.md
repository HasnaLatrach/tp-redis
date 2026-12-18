# TP Redis : API Express + MongoDB avec cache Redis

API REST réalisée avec **Express**. Elle enregistre dans **MongoDB** les produits de [dummyjson.com](https://dummyjson.com/products) et utilise **Redis** comme cache pour toutes les URL qui commencent par `/products`.

- **Réalisé par :** Hasna Latrach (ENSET Mohammedia, Groupe B)
- **Module :** XML, Frameworks et NoSQL
- **Encadré par :** Pr. Abdelaziz DAAIF

## Endpoints

| Méthode | URL | Rôle |
|---|---|---|
| `GET` (ou `POST`) | `/seed/products` | Récupère tous les produits de dummyjson.com et ajoute dans MongoDB ceux qui n'existent pas encore |
| `GET` | `/products?limit=10&skip=20` | Renvoie les produits stockés dans MongoDB (`limit` : 30 par défaut, `0` = tous ; `skip` : 0 par défaut) |
| `GET` | `/products/:id` | Bonus : renvoie un seul produit |

Chaque réponse d'une URL `/products...` contient deux champs en plus :

- `cache` : `"HIT"` si la réponse vient du cache Redis, `"MISS"` si elle vient de MongoDB ;
- `duration` : la durée de traitement de la requête (ex. `"0.71 ms"`).

## Technologies

- Node.js (version 20.19 ou plus récente) et Express 5
- MongoDB, avec le driver officiel `mongodb`
- Redis, avec le client officiel `redis`

## Structure du projet

```
tp-redis/
├── src/
│   ├── index.js              # point d'entrée : connexions puis démarrage du serveur
│   ├── config.js             # configuration (port, URL MongoDB et Redis, durée du cache)
│   ├── db.js                 # connexions à MongoDB et à Redis
│   ├── middlewares/
│   │   └── cache.js          # middleware de cache Redis (HIT / MISS + duration)
│   └── routes/
│       ├── seed.js           # /seed/products
│       └── products.js       # /products
├── docker-compose.yml        # lance MongoDB et Redis en une commande
├── package.json
└── README.md
```

## Installation et lancement

### 1. Récupérer le projet et installer les dépendances

```bash
git clone https://github.com/HasnaLatrach/tp-redis.git
cd tp-redis
npm install
```

### 2. Démarrer MongoDB et Redis

Avec Docker (le plus simple) :

```bash
docker compose up -d
```

Sans Docker : installer MongoDB Community Server et Redis (sous Windows, Redis s'utilise via WSL ou Memurai), puis les lancer sur leurs ports par défaut (27017 et 6379).

### 3. Lancer l'API

```bash
npm start
```

L'API écoute sur http://localhost:3000. Il suffit ensuite d'ouvrir http://localhost:3000/seed/products, puis http://localhost:3000/products?limit=10&skip=0 dans le navigateur (ou dans Postman).

> Si le terminal affiche `Erreur Redis : connect ECONNREFUSED`, Redis n'est pas démarré : l'API attend et démarre dès que Redis est disponible.

## Fonctionnement du cache

1. Le middleware `src/middlewares/cache.js` intercepte toutes les requêtes `GET` dont l'URL commence par `/products`.
2. La clé Redis est construite à partir de l'URL complète, par exemple `cache:/products?limit=10&skip=20`.
3. Si la clé existe dans Redis, la réponse est renvoyée directement avec `"cache": "HIT"`, sans interroger MongoDB.
4. Sinon, la route lit les produits dans MongoDB. La réponse est envoyée avec `"cache": "MISS"` et enregistrée dans Redis pour 60 secondes.
5. `duration` mesure le temps entre l'arrivée de la requête et l'envoi de la réponse : il est nettement plus court pour un `HIT`.
6. Seules les réponses réussies (statut 200) sont mises en cache. Quand `/seed/products` ajoute de nouveaux produits, le cache des URL `/products` est vidé pour ne pas renvoyer de données périmées.

Pour l'ajout des produits, `/seed/products` utilise un *upsert* avec `$setOnInsert` sur le champ `id` (index unique) : un produit est inséré seulement s'il n'existe pas déjà, et un second appel n'ajoute aucun doublon.

## Exemples de réponses

`GET /seed/products` (premier appel) :

```json
{ "message": "Seed terminé", "fetched": 194, "inserted": 194, "alreadyExisting": 0 }
```

Un second appel renvoie `"inserted": 0` et `"alreadyExisting": 194`.

`GET /products?limit=2&skip=10`, premier appel (lecture dans MongoDB) :

```json
{
  "cache": "MISS",
  "duration": "12.48 ms",
  "total": 194,
  "skip": 10,
  "limit": 2,
  "products": [
    { "id": 11, "title": "Annibale Colombo Bed", "...": "..." },
    { "id": 12, "title": "Annibale Colombo Sofa", "...": "..." }
  ]
}
```

Même URL, appelée à nouveau moins de 60 secondes après (lecture dans Redis) :

```json
{
  "cache": "HIT",
  "duration": "0.71 ms",
  "total": 194,
  "skip": 10,
  "limit": 2,
  "products": [ "...les mêmes produits..." ]
}
```

Les durées varient d'une machine à l'autre.

## Configuration (facultative)

Les valeurs par défaut conviennent pour une installation locale. Elles peuvent être changées avec des variables d'environnement :

| Variable | Valeur par défaut | Rôle |
|---|---|---|
| `PORT` | `3000` | port de l'API |
| `MONGO_URL` | `mongodb://127.0.0.1:27017` | adresse du serveur MongoDB |
| `DB_NAME` | `tp_redis` | nom de la base MongoDB |
| `REDIS_URL` | `redis://127.0.0.1:6379` | adresse du serveur Redis |
| `CACHE_TTL` | `60` | durée de vie du cache, en secondes |
| `DUMMYJSON_URL` | `https://dummyjson.com/products?limit=0` | source des produits |
