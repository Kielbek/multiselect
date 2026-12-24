CREATE TABLE reminders (
  user_id TEXT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  freq TEXT NOT NULL CHECK (freq IN ('daily', 'workdays', 'three')),
  -- Godzina i dni w czasie polskim, dni jako RRRR-MM-DD.
  hour INTEGER NOT NULL,
  exam TEXT,
  until TEXT NOT NULL,
  -- Ostatni dzień, w którym przypomnienie poszło albo nie jest już potrzebne.
  last_day TEXT,
  -- Pozwala tylko wyłączyć przypomnienia, więc nie wymaga skrótu.
  token TEXT NOT NULL UNIQUE
);
CREATE INDEX reminders_due ON reminders (last_day, hour);
