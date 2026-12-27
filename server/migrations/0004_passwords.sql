-- NULL: konto z Google albo sprzed haseł. Hasło ustawia się linkiem z maila.
ALTER TABLE users ADD COLUMN password TEXT;
CREATE TABLE login_attempts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  ip TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX login_attempts_email ON login_attempts (email, created_at);
CREATE INDEX login_attempts_ip ON login_attempts (ip, created_at);
