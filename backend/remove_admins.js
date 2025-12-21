const db = require('./db');

// Delete all users with role 'admin'
const sql = `DELETE FROM users WHERE role = 'admin'`;

db.query(sql, (err, result) => {
    if (err) {
        console.error("Error deleting admins:", err.message);
        process.exit(1);
    }
    console.log(`Deleted ${result.affectedRows} admin(s) from the database.`);
    console.log("Only the hardcoded admin (admin@wonderland.com) remains.");
    process.exit(0);
});
