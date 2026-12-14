CREATE TABLE cms_versions (
  id TEXT PRIMARY KEY NOT NULL,
  book_id TEXT NOT NULL,
  published_at TEXT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (book_id, id)
);
--> statement-breakpoint
CREATE TABLE cms_books (
  id TEXT PRIMARY KEY NOT NULL,
  draft TEXT NOT NULL,
  version_id TEXT,
  FOREIGN KEY (id, version_id) REFERENCES cms_versions (book_id, id)
);
--> statement-breakpoint
CREATE TABLE cms_site (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  revision INTEGER NOT NULL,
  home_id TEXT NOT NULL REFERENCES cms_books (id)
);
--> statement-breakpoint
CREATE TABLE cms_public_media (
  filename TEXT NOT NULL,
  book_id TEXT NOT NULL REFERENCES cms_books (id),
  PRIMARY KEY (filename, book_id)
);
