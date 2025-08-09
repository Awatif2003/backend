const fs = require('fs');
const path = require('path');
const pool = require('./db');

async function setupDatabase() {
  try {
    console.log('Setting up SafeSea database...');
    
    // Read the SQL setup file
    const sqlFile = path.join(__dirname, 'database_setup.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    // Execute the SQL
    await pool.query(sql);
    
    console.log('✅ Database setup completed successfully!');
    console.log('✅ All tables created');
    console.log('✅ Sample data inserted');
    
    // Test the connection by checking tables
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    
    console.log('\n📋 Created tables:');
    result.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
    console.log('\n🔌 Database connection closed');
  }
}

setupDatabase();
