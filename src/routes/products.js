const express = require('express');
const { getProductsCollection } = require('../db');

const router = express.Router();

// Convertit un paramètre de l'URL en entier >= 0 (NaN si la valeur est invalide)
function toPositiveInt(value, defaultValue) {
  if (value === undefined) return defaultValue;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : NaN;
}

// GET /products?limit=10&skip=20
router.get('/', async (req, res) => {
  const limit = toPositiveInt(req.query.limit, 30); // 30 par défaut, comme dummyjson
  const skip = toPositiveInt(req.query.skip, 0);

  if (Number.isNaN(limit) || Number.isNaN(skip)) {
    return res.status(400).json({ message: 'limit et skip doivent être des entiers positifs' });
  }

  const collection = getProductsCollection();
  const [products, total] = await Promise.all([
    collection
      .find({}, { projection: { _id: 0 } })
      .sort({ id: 1 })
      .skip(skip)
      .limit(limit) // limit(0) = pas de limite => tous les produits
      .toArray(),
    collection.countDocuments(),
  ]);

  // Même format de réponse que dummyjson.com
  res.json({ total, skip, limit: products.length, products });
});

// Bonus : GET /products/:id (passe aussi par le cache, car l'URL commence par /products)
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const product = Number.isInteger(id)
    ? await getProductsCollection().findOne({ id }, { projection: { _id: 0 } })
    : null;

  if (!product) {
    return res.status(404).json({ message: `Produit ${req.params.id} introuvable` });
  }
  res.json(product);
});

module.exports = router;
