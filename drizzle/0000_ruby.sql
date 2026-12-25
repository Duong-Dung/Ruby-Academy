CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS one_teacher ON users(role) WHERE role='teacher';
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS attendance (user_id TEXT NOT NULL REFERENCES users(id), day TEXT NOT NULL, PRIMARY KEY(user_id, day));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS completions (user_id TEXT NOT NULL REFERENCES users(id), item TEXT NOT NULL, score INTEGER NOT NULL, created TEXT NOT NULL, PRIMARY KEY(user_id, item));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS redemptions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), reward TEXT NOT NULL, cost INTEGER NOT NULL, status TEXT NOT NULL, created TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, level TEXT NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS login_attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset INTEGER NOT NULL);
