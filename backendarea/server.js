const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'Server is running' });
});

// ===========================================
// 1. LOGIN API
// ===========================================
app.post('/api/login', async (req, res) => {
    const { email, pin } = req.body;

    // Validation
    if (!email || !pin) {
        return res.status(400).json({ 
            success: false, 
            message: 'Email and PIN are required' 
        });
    }

    if (!email.includes('@')) {
        return res.status(400).json({ 
            success: false, 
            message: 'Invalid email format' 
        });
    }

    if (!/^[0-9]+$/.test(pin)) {
        return res.status(400).json({ 
            success: false, 
            message: 'PIN must be numeric' 
        });
    }

    try {
        // Check if user exists
        const result = await db.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or PIN' 
            });
        }

        const user = result.rows[0];

        // Verify PIN (compare with hashed version)
        const validPin = await bcrypt.compare(pin, user.pin);

        if (!validPin) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or PIN' 
            });
        }

        // Login successful
        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user_id: user.user_id,
                email: user.email,
                balance: parseFloat(user.balance)
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error. Please try again.' 
        });
    }
});

// ===========================================
// 2. ADD MONEY API
// ===========================================
app.post('/api/add-money', async (req, res) => {
    const { user_id, amount, pin } = req.body;

    // Validation
    if (!user_id || !amount || !pin) {
        return res.status(400).json({ 
            success: false, 
            message: 'User ID, amount, and PIN are required' 
        });
    }

    if (!/^[0-9]+$/.test(pin)) {
        return res.status(400).json({ 
            success: false, 
            message: 'PIN must be numeric' 
        });
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
        return res.status(400).json({ 
            success: false, 
            message: 'Invalid amount' 
        });
    }

    const client = await db.getClient();

    try {
        await client.query('BEGIN');

        // Get user and verify PIN
        const userResult = await client.query(
            'SELECT * FROM users WHERE user_id = $1',
            [user_id]
        );

        if (userResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }

        const user = userResult.rows[0];
        const validPin = await bcrypt.compare(pin, user.pin);

        if (!validPin) {
            await client.query('ROLLBACK');
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid PIN' 
            });
        }

        const balanceBefore = parseFloat(user.balance);
        const balanceAfter = balanceBefore + amountNum;

        // Update balance
        await client.query(
            'UPDATE users SET balance = $1, updated_at = NOW() WHERE user_id = $2',
            [balanceAfter, user_id]
        );

        // Record transaction
        await client.query(
            `INSERT INTO transactions (user_id, transaction_type, amount, balance_before, balance_after)
             VALUES ($1, $2, $3, $4, $5)`,
            [user_id, 'add_money', amountNum, balanceBefore, balanceAfter]
        );

        await client.query('COMMIT');

        res.json({
            success: true,
            message: 'Money added successfully',
            data: {
                new_balance: balanceAfter,
                amount_added: amountNum
            }
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Add money error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Transaction failed. Please try again.' 
        });
    } finally {
        client.release();
    }
});

// ===========================================
// 3. CASHOUT API
// ===========================================
app.post('/api/cashout', async (req, res) => {
    const { user_id, amount, pin } = req.body;

    // Validation
    if (!user_id || !amount || !pin) {
        return res.status(400).json({ 
            success: false, 
            message: 'User ID, amount, and PIN are required' 
        });
    }

    if (!/^[0-9]+$/.test(pin)) {
        return res.status(400).json({ 
            success: false, 
            message: 'PIN must be numeric' 
        });
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
        return res.status(400).json({ 
            success: false, 
            message: 'Invalid amount' 
        });
    }

    const client = await db.getClient();

    try {
        await client.query('BEGIN');

        // Get user and verify PIN
        const userResult = await client.query(
            'SELECT * FROM users WHERE user_id = $1',
            [user_id]
        );

        if (userResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }

        const user = userResult.rows[0];
        const validPin = await bcrypt.compare(pin, user.pin);

        if (!validPin) {
            await client.query('ROLLBACK');
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid PIN' 
            });
        }

        const balanceBefore = parseFloat(user.balance);

        // Check sufficient balance
        if (balanceBefore < amountNum) {
            await client.query('ROLLBACK');
            return res.status(400).json({ 
                success: false, 
                message: 'Insufficient balance' 
            });
        }

        const balanceAfter = balanceBefore - amountNum;

        // Update balance
        await client.query(
            'UPDATE users SET balance = $1, updated_at = NOW() WHERE user_id = $2',
            [balanceAfter, user_id]
        );

        // Record transaction
        await client.query(
            `INSERT INTO transactions (user_id, transaction_type, amount, balance_before, balance_after)
             VALUES ($1, $2, $3, $4, $5)`,
            [user_id, 'cashout', amountNum, balanceBefore, balanceAfter]
        );

        await client.query('COMMIT');

        res.json({
            success: true,
            message: 'Cashout successful',
            data: {
                new_balance: balanceAfter,
                amount_withdrawn: amountNum
            }
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Cashout error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Transaction failed. Please try again.' 
        });
    } finally {
        client.release();
    }
});

// ===========================================
// 4. TRANSFER MONEY API
// ===========================================
app.post('/api/transfer', async (req, res) => {
    const { sender_id, recipient_email, amount, pin } = req.body;

    // Validation
    if (!sender_id || !recipient_email || !amount || !pin) {
        return res.status(400).json({ 
            success: false, 
            message: 'All fields are required' 
        });
    }

    if (!recipient_email.includes('@')) {
        return res.status(400).json({ 
            success: false, 
            message: 'Invalid recipient email' 
        });
    }

    if (!/^[0-9]+$/.test(pin)) {
        return res.status(400).json({ 
            success: false, 
            message: 'PIN must be numeric' 
        });
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
        return res.status(400).json({ 
            success: false, 
            message: 'Invalid amount' 
        });
    }

    const client = await db.getClient();

    try {
        await client.query('BEGIN');

        // Get sender
        const senderResult = await client.query(
            'SELECT * FROM users WHERE user_id = $1',
            [sender_id]
        );

        if (senderResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ 
                success: false, 
                message: 'Sender not found' 
            });
        }

        const sender = senderResult.rows[0];

        // Verify PIN
        const validPin = await bcrypt.compare(pin, sender.pin);
        if (!validPin) {
            await client.query('ROLLBACK');
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid PIN' 
            });
        }

        // Get recipient
        const recipientResult = await client.query(
            'SELECT * FROM users WHERE email = $1',
            [recipient_email]
        );

        if (recipientResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ 
                success: false, 
                message: 'Recipient not found' 
            });
        }

        const recipient = recipientResult.rows[0];

        // Check if sending to self
        if (sender.user_id === recipient.user_id) {
            await client.query('ROLLBACK');
            return res.status(400).json({ 
                success: false, 
                message: 'Cannot transfer to yourself' 
            });
        }

        const senderBalanceBefore = parseFloat(sender.balance);

        // Check sufficient balance
        if (senderBalanceBefore < amountNum) {
            await client.query('ROLLBACK');
            return res.status(400).json({ 
                success: false, 
                message: 'Insufficient balance' 
            });
        }

        const senderBalanceAfter = senderBalanceBefore - amountNum;
        const recipientBalanceBefore = parseFloat(recipient.balance);
        const recipientBalanceAfter = recipientBalanceBefore + amountNum;

        // Update sender balance
        await client.query(
            'UPDATE users SET balance = $1, updated_at = NOW() WHERE user_id = $2',
            [senderBalanceAfter, sender_id]
        );

        // Update recipient balance
        await client.query(
            'UPDATE users SET balance = $1, updated_at = NOW() WHERE user_id = $2',
            [recipientBalanceAfter, recipient.user_id]
        );

        // Record sender transaction
        await client.query(
            `INSERT INTO transactions (user_id, transaction_type, amount, recipient_email, balance_before, balance_after)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [sender_id, 'transfer', amountNum, recipient_email, senderBalanceBefore, senderBalanceAfter]
        );

        // Record recipient transaction
        await client.query(
            `INSERT INTO transactions (user_id, transaction_type, amount, balance_before, balance_after)
             VALUES ($1, $2, $3, $4, $5)`,
            [recipient.user_id, 'receive', amountNum, recipientBalanceBefore, recipientBalanceAfter]
        );

        await client.query('COMMIT');

        res.json({
            success: true,
            message: 'Transfer successful',
            data: {
                new_balance: senderBalanceAfter,
                amount_transferred: amountNum,
                recipient: recipient_email
            }
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Transfer error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Transfer failed. Please try again.' 
        });
    } finally {
        client.release();
    }
});

// ===========================================
// 5. GET USER BALANCE
// ===========================================
app.get('/api/balance/:user_id', async (req, res) => {
    const { user_id } = req.params;

    try {
        const result = await db.query(
            'SELECT balance FROM users WHERE user_id = $1',
            [user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }

        res.json({
            success: true,
            data: {
                balance: parseFloat(result.rows[0].balance)
            }
        });

    } catch (error) {
        console.error('Get balance error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error' 
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
});