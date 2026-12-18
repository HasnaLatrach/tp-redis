const { redisClient } = require('../db');
const { CACHE_TTL } = require('../config');

const PREFIX = 'cache:';

// Temps écoulé depuis "start", en millisecondes
function durationSince(start) {
  return `${(performance.now() - start).toFixed(2)} ms`;
}

// Middleware de cache Redis pour toutes les URL qui commencent par /products
async function productsCache(req, res, next) {
  if (req.method !== 'GET' || !req.originalUrl.startsWith('/products')) {
    return next();
  }

  const start = performance.now();
  const key = PREFIX + req.originalUrl; // ex : "cache:/products?limit=10&skip=20"

  // 1) La réponse est déjà dans Redis => HIT (MongoDB n'est pas interrogé)
  //    Si Redis est indisponible, on passe directement à MongoDB.
  if (redisClient.isReady) {
    try {
      const cached = await redisClient.get(key);
      if (cached) {
        return res.json({ cache: 'HIT', duration: durationSince(start), ...JSON.parse(cached) });
      }
    } catch (err) {
      console.error('Lecture du cache impossible :', err.message);
    }
  }

  // 2) Pas en cache => MISS : la route lit MongoDB.
  //    On intercepte res.json pour enregistrer sa réponse dans Redis avant de l'envoyer.
  const sendJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 200 && redisClient.isReady) {
      redisClient
        .set(key, JSON.stringify(body), { expiration: { type: 'EX', value: CACHE_TTL } })
        .catch((err) => console.error('Écriture du cache impossible :', err.message));
    }
    return sendJson({ cache: 'MISS', duration: durationSince(start), ...body });
  };

  next();
}

// Supprime du cache toutes les réponses des URL /products (appelé après un seed)
async function clearProductsCache() {
  if (!redisClient.isReady) return 0;

  let deleted = 0;
  for await (const keys of redisClient.scanIterator({ MATCH: `${PREFIX}/products*`, COUNT: 100 })) {
    if (keys.length > 0) deleted += await redisClient.del(keys);
  }
  return deleted;
}

module.exports = { productsCache, clearProductsCache };
