const { Pool } = require('pg');

console.log('🔧 Tentative de connexion à la base de données...');
console.log('📦 DATABASE_URL défini ?', !!process.env.DATABASE_URL);
// Pour des raisons de sécurité, n'affichez pas l'URL complète en logs, seulement un indice
if (process.env.DATABASE_URL) {
  console.log('🌐 Type de base:', process.env.DATABASE_URL.includes('postgresql') ? 'PostgreSQL' : 'Inconnu');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

pool.query('SELECT NOW()')
  .then((result) => {
    console.log('✅ Connexion à PostgreSQL réussie. Heure du serveur:', result.rows[0].now);
  })
  .catch(err => {
    console.error('❌ ERREUR DETAIL de connexion à PostgreSQL:');
    console.error('   - Message:', err.message);
    console.error('   - Code:', err.code);
    // N'affichez pas le stack trace complet en production, mais utile pour le debug
    console.error('   - Stack:', err.stack);
    process.exit(1);
  });

module.exports = pool;
