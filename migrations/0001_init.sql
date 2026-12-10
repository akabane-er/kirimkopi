-- One creator per deployment. Schema from docs/mvp-plan.md → Data model (D1).

CREATE TABLE admin (            -- at most one row
  id            INTEGER PRIMARY KEY CHECK (id = 1),
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,  -- PBKDF2-SHA256 via WebCrypto, with salt and iteration count stored
  session_epoch INTEGER NOT NULL DEFAULT 0  -- bumped on password change to log out other sessions
);

CREATE TABLE settings (         -- profile, accent, price, default locale, contact fields,
  key   TEXT PRIMARY KEY,       -- footer switch, midtrans {mode, server_key_enc, client_key,
  value TEXT NOT NULL           -- last_tested_at, last_webhook_at}
);

CREATE TABLE tips (
  id             TEXT PRIMARY KEY,   -- Midtrans order_id: kk-<ulid>
  env            TEXT NOT NULL,      -- sandbox | production
  amount         INTEGER NOT NULL,   -- whole IDR
  coffees        INTEGER,            -- 1/3/5, or null for a custom amount
  name           TEXT,
  anonymous      INTEGER NOT NULL DEFAULT 0,
  message        TEXT,
  locale         TEXT NOT NULL,
  status         TEXT NOT NULL,      -- pending | paid | expired | failed | refunded
  midtrans_tx_id TEXT,
  ip_hash        TEXT,
  created_at     INTEGER NOT NULL,
  paid_at        INTEGER
);
CREATE INDEX tips_env_status_created ON tips(env, status, created_at);
CREATE INDEX tips_ip_created ON tips(ip_hash, created_at);

CREATE TABLE attempts (          -- rate limits for login and the setup secret
  key        TEXT NOT NULL,      -- e.g. login:<ip_hash>
  created_at INTEGER NOT NULL
);
CREATE INDEX attempts_key_created ON attempts(key, created_at);
