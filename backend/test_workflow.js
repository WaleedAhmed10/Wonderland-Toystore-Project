// Native fetch in Node 22

const API = 'http://localhost:3000/api';

async function testWorkflow() {
    console.log("1. Creating Order...");
    const orderRes = await fetch(`${API}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            items: [{ id: 1, name: 'Test Toy', price: 10, quantity: 1 }],
            total: 10,
            user_email: 'test@user.com',
            address: '123 Test Lane'
        })
    });
    const orderData = await orderRes.json();
    console.log("Create Order Response:", orderData);
    const orderId = orderData.orderId;

    if (!orderId) {
        console.error("Failed to create order");
        return;
    }

    console.log(`2. Verifying Status (Should be 'Pending Approval')...`);
    let ordersRes = await fetch(`${API}/orders?email=test@user.com`);
    let orders = await ordersRes.json();
    let myOrder = orders.find(o => o.id === orderId);
    console.log(`Order #${orderId} Status: ${myOrder.status}`);

    console.log("3. Admin Approving Order (Setting to 'Pending')...");
    await fetch(`${API}/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Pending' })
    });

    ordersRes = await fetch(`${API}/orders?email=test@user.com`);
    orders = await ordersRes.json();
    myOrder = orders.find(o => o.id === orderId);
    console.log(`Order #${orderId} Status after Approve: ${myOrder.status}`);

    console.log("4. Admin Delivering Order (Setting to 'Delivered')...");
    await fetch(`${API}/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Delivered' })
    });

    ordersRes = await fetch(`${API}/orders?email=test@user.com`);
    orders = await ordersRes.json();
    myOrder = orders.find(o => o.id === orderId);
    console.log(`Order #${orderId} Status after Deliver: ${myOrder.status}`);
}

testWorkflow();
