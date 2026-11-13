BEGIN;

INSERT INTO source (source)
VALUES ('UniqueTest');

INSERT INTO source (source)
VALUES ('UniqueTest');

ROLLBACK;