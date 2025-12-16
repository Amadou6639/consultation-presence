require('dotenv').config();
const { Pool } = require('pg');

console.log('🔧 Configuration PostgreSQL...');
console.log('🌐 Mode:', process.env.NODE_ENV || 'development');
console.log('📦 DATABASE_URL présente?', !!process.env.DATABASE_URL);

// MODE DÉVELOPPEMENT : Pas de connexion DB
if (process.env.NODE_ENV === 'development' && !process.env.DATABASE_URL) {
  console.log('🚀 Mode développement - connexion DB désactivée');
  
  // Crée un pool "mock" qui ne fait rien
  const mockPool = {
    query: () => Promise.reject(new Error('DB non disponible en mode développement')),
    connect: () => Promise.reject(new Error('DB non disponible en mode développement')),
    end: () => Promise.resolve()
  };
  module.exports = mockPool;
  return;
}

// MODE PRODUCTION (Render) : Vraie connexion
console.log('🌐 Mode production - tentative de connexion...');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000
});

(async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log(`✅ PostgreSQL CONNECTÉ ! Heure: ${result.rows[0].now}`);
    client.release();
  } catch (error) {
    console.error('❌ ÉCHEC connexion PostgreSQL:');
    console.error(`   Message: ${error.message}`);
    console.error(`   Code: ${error.code || 'N/A'}`);
    process.exit(1);
  }
})();

module.exports = pool;
