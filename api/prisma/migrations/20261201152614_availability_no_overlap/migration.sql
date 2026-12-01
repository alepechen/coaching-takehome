-- Hand-written: Prisma can't express these constraints and doesn't know about
-- them. Never let a later migration drop them.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE availability_block
  ADD CONSTRAINT availability_valid_range CHECK (ends_at > starts_at),
  ADD CONSTRAINT availability_no_overlap
    EXCLUDE USING gist (coach_id WITH =, tstzrange(starts_at, ends_at) WITH &&);
