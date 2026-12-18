const { MongoClient } = require('mongodb');
const { createClient } = require('redis');
const config = require('./config');

// Client MongoDB (5 secondes maximum pour trouver le serveur)
const mongoClient = new MongoClient(config.MONGO_URL, { serverSelectionTimeoutMS: 5000 });

// Client Redis
const redisClient = createClient({ url: config.REDIS_URL });
redisClient.on('error', (err) => console.error('Erreur Redis :', err.message));

let productsCollection;

async function connectDatabases() {
  await mongoClient.connect();
  productsCollection = mongoClient.db(config.DB_NAME).collection('products');

  // Index unique sur "id" : un même produit ne peut pas être enregistré deux fois
  await productsCollection.createIndex({ id: 1 }, { unique: true });
  console.log(`MongoDB connecté (${config.MONGO_URL}, base "${config.DB_NAME}")`);

  await redisClient.connect();
  console.log(`Redis connecté (${config.REDIS_URL})`);
}

function getProductsCollection() {
  return productsCollection;
}

module.exports = { connectDatabases, getProductsCollection, redisClient };
