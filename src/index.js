const express = require('express');
const config = require('./config');
const { connectDatabases } = require('./db');
const { productsCache } = require('./middlewares/cache');
const seedRoutes = require('./routes/seed');
const productsRoutes = require('./routes/products');

const app = express();

// Le cache Redis s'applique à toutes les URL qui commencent par /products
app.use(productsCache);

app.use('/seed', seedRoutes);
app.use('/products', productsRoutes);

// Route inconnue
app.use((req, res) => {
  res.status(404).json({ message: `Route introuvable : ${req.method} ${req.originalUrl}` });
});

// Gestion des erreurs (Express 5 transmet ici les erreurs des fonctions async)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Erreur interne du serveur', error: err.message });
});

async function start() {
  await connectDatabases();

  app.listen(config.PORT, (err) => {
    if (err) {
      console.error(`Impossible d'utiliser le port ${config.PORT} :`, err.message);
      process.exit(1);
    }
    console.log(`API démarrée : http://localhost:${config.PORT}`);
    console.log(`  - http://localhost:${config.PORT}/seed/products`);
    console.log(`  - http://localhost:${config.PORT}/products?limit=10&skip=0`);
  });
}

start().catch((err) => {
  console.error("Impossible de démarrer l'API :", err.message);
  process.exit(1);
});
