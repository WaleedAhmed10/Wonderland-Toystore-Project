const db = require('./db');

const sql = `DESCRIBE toys`;

db.query(sql, (err, results) => {
    if (err) {
        console.error("Error describing table:", err.message);
        process.exit(1);
    }
    console.log("Table Structure:", results);
    process.exit(0);
});
