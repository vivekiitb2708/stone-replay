CREATE TABLE experiments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner TEXT NOT NULL,
  config TEXT NOT NULL,
  stamp INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX owned_runs ON experiments(owner,id);
--> statement-breakpoint
CREATE TABLE feedback (
  owner TEXT PRIMARY KEY,
  score INTEGER NOT NULL,
  note TEXT NOT NULL,
  stamp INTEGER NOT NULL
);
