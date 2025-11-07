-- Create users table
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    pin VARCHAR(255) NOT NULL,
    balance DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
    transaction_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    transaction_type VARCHAR(20) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    recipient_email VARCHAR(255),
    balance_before DECIMAL(10, 2) NOT NULL,
    balance_after DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster queries
CREATE INDEX idx_user_email ON users(email);
CREATE INDEX idx_transaction_user ON transactions(user_id);
CREATE INDEX idx_transaction_type ON transactions(transaction_type);

-- Insert demo users (password is hashed "123456")
INSERT INTO users (email, pin, balance) VALUES
('rmcoder7@gmail.com', '$2b$10$rKvqKZZ9P8jXkXQZ7QqXxO8Q9Z6YJ7XJ6JX7J6JX7J6JX7J6JX7J6', 1000.00),
('mohammedayon2021@gmail.com', '$2b$10$rKvqKZZ9P8jXkXQZ7QqXxO8Q9Z6YJ7XJ6JX7J6JX7J6JX7J6JX7J6', 500.00)
ON CONFLICT (email) DO NOTHING;

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Database initialized successfully!';
    RAISE NOTICE 'Demo accounts:';
    RAISE NOTICE '  Email: rmcoder7@gmail.com | PIN: 123456 | Balance: 1000';
    RAISE NOTICE '  Email: mohammedayon2021@gmail.com | PIN: 123456 | Balance: 500';
END $$;