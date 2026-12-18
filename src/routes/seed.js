const express = require('express');
const { getProductsCollection } = require('../db');
const { clearProductsCache } = require('../middlewares/cache');
const { DUMMYJSON_URL } = require('../config');

const router = express.Router();

// Ajoute dans MongoDB les produits de dummyjson.com qui n'y sont pas encore
async function seedProducts(req, res) {
  // 1) Récupérer tous les produits de dummyjson.com
  const response = await fetch(DUMMYJSON_URL);
  if (!response.ok) {
    return res.status(502).json({ message: `dummyjson.com a répondu avec le statut ${response.status}` });
  }
  const { products = [] } = await response.json();
  if (products.length === 0) {
    return res.status(502).json({ message: 'Aucun produit reçu de dummyjson.com' });
  }

  // 2) Upsert + $setOnInsert : un produit est inséré seulement si son id n'existe pas encore.
  //    Un produit déjà présent n'est pas modifié.
  const result = await getProductsCollection().bulkWrite(
    products.map((product) => ({
      updateOne: {
        filter: { id: product.id },
        update: { $setOnInsert: product },
        upsert: true,
      },
    })),
  );

  // 3) De nouveaux produits ont été ajoutés => les réponses /products en cache sont périmées
  if (result.upsertedCount > 0) {
    await clearProductsCache();
  }

  res.json({
    message: 'Seed terminé',
    fetched: products.length,
    inserted: result.upsertedCount,
    alreadyExisting: products.length - result.upsertedCount,
  });
}

// GET pour tester facilement depuis le navigateur, POST pour un client REST (Postman...)
router.get('/products', seedProducts);
router.post('/products', seedProducts);

module.exports = router;
