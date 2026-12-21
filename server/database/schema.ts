export const schemaSql = `
CREATE TABLE IF NOT EXISTS customers (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS categories (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('client', 'operator', 'agent', 'admin')),
  customer_id integer REFERENCES customers (id),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requests (
  id serial PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  status text NOT NULL CHECK (status IN ('new', 'assigned', 'in_progress', 'waiting', 'resolved', 'closed')),
  priority text NOT NULL CHECK (priority IN ('low', 'normal', 'high', 'critical')),
  customer_id integer NOT NULL REFERENCES customers (id),
  category_id integer REFERENCES categories (id),
  author_id integer NOT NULL REFERENCES users (id),
  assignee_id integer REFERENCES users (id),
  resolution text,
  wait_reason text,
  close_reason text,
  deadline timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS requests_author_idx ON requests (author_id);
CREATE INDEX IF NOT EXISTS requests_assignee_idx ON requests (assignee_id);
CREATE INDEX IF NOT EXISTS requests_status_idx ON requests (status);

CREATE TABLE IF NOT EXISTS comments (
  id serial PRIMARY KEY,
  request_id integer NOT NULL REFERENCES requests (id) ON DELETE CASCADE,
  author_id integer NOT NULL REFERENCES users (id),
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS comments_request_idx ON comments (request_id);

CREATE TABLE IF NOT EXISTS request_history (
  id serial PRIMARY KEY,
  request_id integer NOT NULL REFERENCES requests (id) ON DELETE CASCADE,
  actor_id integer REFERENCES users (id),
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS history_request_idx ON request_history (request_id);

-- ключ идемпотентности: повторная отправка той же формы не создаёт дубль
ALTER TABLE requests ADD COLUMN IF NOT EXISTS client_key text;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS client_key text;
CREATE UNIQUE INDEX IF NOT EXISTS requests_client_key_idx ON requests (author_id, client_key) WHERE client_key IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS comments_client_key_idx ON comments (author_id, client_key) WHERE client_key IS NOT NULL;
`