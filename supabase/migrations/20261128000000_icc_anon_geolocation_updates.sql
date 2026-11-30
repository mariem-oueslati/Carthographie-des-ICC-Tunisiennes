ALTER TABLE public.icc
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision,
  ADD COLUMN IF NOT EXISTS geo_precision text;

ALTER TABLE public.icc ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "icc_public_read" ON public.icc;
CREATE POLICY "icc_public_read"
  ON public.icc
  FOR SELECT
  TO anon, authenticated
  USING (true);

REVOKE UPDATE ON TABLE public.icc FROM PUBLIC, anon;

DO $$
DECLARE
  column_name text;
BEGIN
  FOR column_name IN
    SELECT columns.column_name
    FROM information_schema.columns AS columns
    WHERE columns.table_schema = 'public'
      AND columns.table_name = 'icc'
      AND columns.column_name NOT IN ('latitude', 'longitude', 'geo_precision')
  LOOP
    EXECUTE format(
      'REVOKE UPDATE (%I) ON TABLE public.icc FROM PUBLIC, anon',
      column_name
    );
  END LOOP;
END;
$$;

REVOKE UPDATE (latitude, longitude, geo_precision)
  ON TABLE public.icc FROM PUBLIC, anon;
GRANT UPDATE (latitude, longitude, geo_precision)
  ON TABLE public.icc TO anon;

DROP POLICY IF EXISTS "icc_anon_geocode_missing_locations" ON public.icc;
CREATE POLICY "icc_anon_geocode_missing_locations"
  ON public.icc
  FOR UPDATE
  TO anon
  USING (
    NULLIF(BTRIM(adresse), '') IS NOT NULL
    AND (latitude IS NULL OR longitude IS NULL)
  )
  WITH CHECK (
    NULLIF(BTRIM(adresse), '') IS NOT NULL
    AND (
      (
        latitude BETWEEN 30 AND 38
        AND longitude BETWEEN 7 AND 12
        AND geo_precision IN ('exact_address', 'approximate_locality')
      )
      OR (
        latitude IS NULL
        AND longitude IS NULL
        AND geo_precision = 'not_found'
      )
    )
  );
