-- Phase 2: enable the extensions every later migration relies on.
-- pgcrypto -> gen_random_uuid() for primary keys.
-- pg_trgm  -> trigram indexes for fast ILIKE-style catalog search (Phase 5.6).
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
