-- =============================================================================
-- OXEBET Migration 007: Support external provider selection snapshots on demo_tickets
-- =============================================================================

ALTER TABLE public.demo_tickets
  ADD COLUMN IF NOT EXISTS selections_json JSONB NOT NULL DEFAULT '[]'::jsonb;
