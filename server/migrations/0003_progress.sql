CREATE TABLE progress (
  user_id TEXT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  -- Nowy przy każdym włączeniu. Urządzenie poznaje po nim, czy jego dane są z tego konta.
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  version INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
