const { Pool } = require('pg');

console.log('🔧 Configuration PostgreSQL pour Render...');

// CONFIGURATION POUR RENDER
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // NÉCESSAIRE pour Render
  connectionTimeoutMillis: 10000,     // Plus de temps pour bases en veille
});

// Test de connexion IMMÉDIAT
(async () => {
  try {
    console.log('🌐 Test de connexion avec DATABASE_URL...');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log(`✅ PostgreSQL CONNECTÉ ! Heure: ${result.rows[0].now}`);
    client.release();
  } catch (error) {
    console.error('❌ ÉCHEC connexion PostgreSQL:');
    console.error(`   Message: ${error.message}`);
    console.error(`   Code: ${error.code || 'N/A'}`);
    
    // Diagnostic
    if (!process.env.DATABASE_URL) {
      console.error('   ➡️ ERREUR: DATABASE_URL est VIDE sur Render!');
    }
    process.exit(1);
  }
})();

module.exports = pool;
