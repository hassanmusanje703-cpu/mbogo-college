ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS level text NOT NULL DEFAULT 'O',
  ADD COLUMN IF NOT EXISTS classes text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS streams text[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE public.teachers
  ADD CONSTRAINT teachers_level_check CHECK (level IN ('O','A'));