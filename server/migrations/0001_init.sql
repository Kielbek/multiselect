CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  -- Koniec dostępu PRO w ms, liczony z opłaconych zamówień.
  pro_until INTEGER
);
CREATE TABLE login_tokens (
  hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  ip TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX login_tokens_email ON login_tokens (email, created_at);
CREATE INDEX login_tokens_ip ON login_tokens (ip, created_at);
CREATE TABLE sessions (
  hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  -- Zamówienie zostaje po usunięciu konta, bo jest potrzebne do rozliczeń.
  user_id TEXT REFERENCES users (id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'paid', 'withdrawn', 'refunded')),
  amount INTEGER NOT NULL,
  days INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  withdrawn_at INTEGER,
  payment_intent TEXT UNIQUE
);
CREATE INDEX orders_user ON orders (user_id);
