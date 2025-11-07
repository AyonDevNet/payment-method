// API Base URL
const API_URL = 'http://localhost:3000/api';

// Store user data in session
let currentUser = null;

// ===========================================
// 1. LOGIN FUNCTIONALITY
// ===========================================
document.getElementById("login-button")?.addEventListener('click', async function(event) {
    event.preventDefault();

    const email = document.getElementById('Email-input').value.trim();
    const pin = document.getElementById('password-input').value.trim();

    // Basic validation
    if (!email.includes('@')) {
        alert("❌ Please enter a valid email that contains '@'");
        return;
    }

    if (!/^[0-9]+$/.test(pin)) {
        alert("❌ Make sure your PIN is numeric.");
        return;
    }

    try {
        // Show loading
        console.log('Logging in...');

        // Call API
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, pin })
        });

        const result = await response.json();

        if (result.success) {
            // Store user data
            sessionStorage.setItem('user', JSON.stringify(result.data));
            alert("✅ Login successful!");
            window.location.href = "./payment-area.html";
        } else {
            alert("❌ " + result.message);
        }

    } catch (error) {
        console.error('Login error:', error);
        alert("❌ Server error. Please make sure backend is running.");
    }
});

// ===========================================
// Load user data on payment page
// ===========================================
window.addEventListener('DOMContentLoaded', function() {
    const userData = sessionStorage.getItem('user');
    
    if (userData && window.location.pathname.includes('payment-area')) {
        currentUser = JSON.parse(userData);
        
        // Update balance on page
        const balanceElement = document.getElementById("AddBalance");
        if (balanceElement) {
            balanceElement.innerText = currentUser.balance.toFixed(2);
        }
    }
});

// ===========================================
// 2. ADD MONEY FUNCTIONALITY
// ===========================================
document.getElementById("addMoney")?.addEventListener('click', async function(event) {
    event.preventDefault();

    const amount = document.getElementById('amountMoney').value;
    const pin = document.getElementById('inputPassword').value;

    // Validation
    if (!/^[0-9]+$/.test(pin)) {
        alert('❌ PIN must be numeric');
        return;
    }

    if (isNaN(amount) || parseFloat(amount) <= 0) {
        alert('❌ Please enter a valid amount');
        return;
    }

    if (!currentUser) {
        alert('❌ Please login first');
        window.location.href = './mobile-payment.html';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/add-money`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                user_id: currentUser.user_id,
                amount: parseFloat(amount),
                pin: pin
            })
        });

        const result = await response.json();

        if (result.success) {
            // Update balance
            currentUser.balance = result.data.new_balance;
            sessionStorage.setItem('user', JSON.stringify(currentUser));
            
            document.getElementById("AddBalance").innerText = result.data.new_balance.toFixed(2);
            
            // Clear inputs
            document.getElementById('amountMoney').value = '';
            document.getElementById('inputPassword').value = '';
            
            alert('✅ Money added successfully!');
        } else {
            alert('❌ ' + result.message);
        }

    } catch (error) {
        console.error('Add money error:', error);
        alert('❌ Transaction failed. Please try again.');
    }
});

// ===========================================
// 3. CASHOUT FUNCTIONALITY
// ===========================================
document.getElementById("cashoutBtn")?.addEventListener('click', async function(event) {
    event.preventDefault();

    const amount = document.getElementById('cashOutMoney').value;
    const pin = document.getElementById('inputPassword').value;

    // Validation
    if (!/^[0-9]+$/.test(pin)) {
        alert('❌ PIN must be numeric');
        return;
    }

    if (isNaN(amount) || parseFloat(amount) <= 0) {
        alert('❌ Please enter a valid amount');
        return;
    }

    if (!currentUser) {
        alert('❌ Please login first');
        window.location.href = './mobile-payment.html';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/cashout`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                user_id: currentUser.user_id,
                amount: parseFloat(amount),
                pin: pin
            })
        });

        const result = await response.json();

        if (result.success) {
            // Update balance
            currentUser.balance = result.data.new_balance;
            sessionStorage.setItem('user', JSON.stringify(currentUser));
            
            document.getElementById("AddBalance").innerText = result.data.new_balance.toFixed(2);
            
            // Clear inputs
            document.getElementById('cashOutMoney').value = '';
            document.getElementById('inputPassword').value = '';
            
            alert('✅ Cashout successful!');
        } else {
            alert('❌ ' + result.message);
        }

    } catch (error) {
        console.error('Cashout error:', error);
        alert('❌ Transaction failed. Please try again.');
    }
});

// ===========================================
// 4. TRANSFER MONEY FUNCTIONALITY
// ===========================================
document.getElementById("transferTaka")?.addEventListener('click', async function(event) {
    event.preventDefault();

    const recipientEmail = document.getElementById('recipientEmail').value.trim();
    const amount = document.getElementById('tranferAmount').value;
    const pin = document.getElementById('inputPassword').value;

    // Validation
    if (!recipientEmail.includes('@')) {
        alert('❌ Please enter a valid recipient email');
        return;
    }

    if (!/^[0-9]+$/.test(pin)) {
        alert('❌ PIN must be numeric');
        return;
    }

    if (isNaN(amount) || parseFloat(amount) <= 0) {
        alert('❌ Please enter a valid amount');
        return;
    }

    if (!currentUser) {
        alert('❌ Please login first');
        window.location.href = './mobile-payment.html';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/transfer`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                sender_id: currentUser.user_id,
                recipient_email: recipientEmail,
                amount: parseFloat(amount),
                pin: pin
            })
        });

        const result = await response.json();

        if (result.success) {
            // Update balance
            currentUser.balance = result.data.new_balance;
            sessionStorage.setItem('user', JSON.stringify(currentUser));
            
            document.getElementById("AddBalance").innerText = result.data.new_balance.toFixed(2);
            
            // Clear inputs
            document.getElementById('recipientEmail').value = '';
            document.getElementById('tranferAmount').value = '';
            document.getElementById('inputPassword').value = '';
            
            alert('✅ Transfer successful!');
        } else {
            alert('❌ ' + result.message);
        }

    } catch (error) {
        console.error('Transfer error:', error);
        alert('❌ Transfer failed. Please try again.');
    }
});

// ===========================================
// UI TOGGLE FUNCTIONS (Keep your existing code)
// ===========================================
document.getElementById("card")?.addEventListener("click", function() {
    const content = document.getElementById("moneyForm");
    content.classList.toggle("hidden");
});

document.getElementById("cashout-section")?.addEventListener("click", function() {
    const CashOutContent = document.getElementById("CashoutForm");
    CashOutContent.classList.toggle("hidden");
});

document.getElementById("transferCard")?.addEventListener('click', function() {
    const tranferTaka = document.getElementById('Transfer-Money');
    tranferTaka.classList.toggle('hidden');
});

// ===========================================
// LOGOUT FUNCTIONALITY
// ===========================================
document.getElementById("log-out-panel")?.addEventListener('click', function() {
    sessionStorage.removeItem('user');
    currentUser = null;
    window.location.href = "./mobile-payment.html";
});