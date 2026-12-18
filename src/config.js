// Configuration de l'API.
// Chaque valeur peut être changée avec une variable d'environnement (voir le README).
module.exports = {
  PORT: Number(process.env.PORT) || 3000,

  MONGO_URL: process.env.MONGO_URL || 'mongodb://127.0.0.1:27017',
  DB_NAME: process.env.DB_NAME || 'tp_redis',

  REDIS_URL: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  // Durée de vie d'une réponse dans le cache Redis (en secondes)
  CACHE_TTL: Number(process.env.CACHE_TTL) || 60,

  // limit=0 : dummyjson renvoie tous les produits en une seule requête
  DUMMYJSON_URL: process.env.DUMMYJSON_URL || 'https://dummyjson.com/products?limit=0',
};
