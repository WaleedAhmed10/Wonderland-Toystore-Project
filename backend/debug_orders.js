const mysql = require('mysql2');
require('dotenv').config();

const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'wonderland'
});

db.connect(err => {
    if (err) { console.error('DB Connection Error:', err); return; }

    db.query('SELECT * FROM orders', (err, results) => {
        if (err) console.error('Query Error:', err);
        else console.log('Orders Found:', results.length, JSON.stringify(results, null, 2));
        db.end();
    });
});
