DO $$
BEGIN
  IF to_regclass('public.water_telemetry') IS NOT NULL
     AND to_regclass('public.biosensor_telemetry') IS NULL THEN
    ALTER TABLE public.water_telemetry RENAME TO biosensor_telemetry;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'water_telemetry_pkey'
      AND conrelid = to_regclass('public.biosensor_telemetry')
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'biosensor_telemetry_pkey'
      AND conrelid = to_regclass('public.biosensor_telemetry')
  ) THEN
    ALTER TABLE public.biosensor_telemetry
      RENAME CONSTRAINT water_telemetry_pkey TO biosensor_telemetry_pkey;
  END IF;
END
$$;
