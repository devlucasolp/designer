import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

async function listDbs() {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL.replace(/\/assinatura_dev(\?.*)?$/, '/postgres$1')
  });

  try {
    await client.connect();
    const res = await client.query('SELECT datname FROM pg_database WHERE datistemplate = false;');
    console.log('Databases on host:');
    res.rows.forEach(row => console.log(`- ${row.datname}`));
  } catch (err) {
    console.error('Error connecting to database:', err.message);
  } finally {
    await client.end();
  }
}

listDbs();
