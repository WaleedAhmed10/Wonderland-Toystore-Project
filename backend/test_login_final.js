const API = 'http://localhost:3000/api';

async function testLogin() {
    console.log("Testing Login...");
    try {
        const res = await fetch(`${API}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'admin@wonderland.com', password: 'admin123' })
        });
        const data = await res.json();
        console.log("Login Response:", data);
        if (res.ok) console.log("Login SUCCESS ✅");
        else console.log("Login FAILED ❌");
    } catch (e) {
        console.log("Login Error (Server Down?):", e.message);
    }
}

testLogin();
