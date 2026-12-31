-- =============================================================================
-- Migration 001: Initial Schema — Chemistry Open Book Library
-- Run this first in Supabase SQL Editor (or via Supabase CLI).
-- =============================================================================

-- Ensure pgcrypto is available for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Categories Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description TEXT,
  icon TEXT NOT NULL DEFAULT 'FlaskConical',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed the 9 Chemistry subject categories (idempotent)
INSERT INTO public.categories (name, slug, description, icon) VALUES
  (
    'Organic Chemistry',
    'organic-chemistry',
    'Reaction mechanisms, functional groups, stereochemistry, biomolecules, and organic synthesis.',
    'Hexagon'
  ),
  (
    'Inorganic Chemistry',
    'inorganic-chemistry',
    'Coordination compounds, periodic trends, main group elements, bioinorganic, and organometallic chemistry.',
    'Atom'
  ),
  (
    'Physical Chemistry',
    'physical-chemistry',
    'Thermodynamics, chemical kinetics, quantum chemistry, electrochemistry, and phase equilibria.',
    'Flame'
  ),
  (
    'Analytical Chemistry',
    'analytical-chemistry',
    'Titrimetry, gravimetry, chromatography, electrochemical analysis, and statistical quality control.',
    'Beaker'
  ),
  (
    'Spectroscopy',
    'spectroscopy',
    'UV-Vis, IR, NMR, Mass Spectrometry, and molecular structure elucidation references.',
    'Waves'
  ),
  (
    'Practical Chemistry',
    'practical-chemistry',
    'Laboratory manuals, qualitative/quantitative procedures, SOPs, and chemical lab safety guides.',
    'TestTube2'
  ),
  (
    'Environmental Chemistry',
    'environmental-chemistry',
    'Green chemistry, pollution analysis, water quality, atmospheric chemistry, and sustainability.',
    'Leaf'
  ),
  (
    'Research Methodology',
    'research-methodology',
    'Scientific writing, experimental design, literature review, ethics, and chemical data analysis.',
    'Microscope'
  ),
  (
    'Industrial Chemistry',
    'industrial-chemistry',
    'Chemical manufacturing processes, polymers, petrochemicals, catalysis, and pharmaceuticals.',
    'Factory'
  )
ON CONFLICT (slug) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. Admin Users Table (linked strictly to Supabase auth.users)
--    No public registration or self-assignment is allowed.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role = 'admin'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. Books Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  author TEXT NOT NULL CHECK (char_length(trim(author)) > 0),
  edition TEXT,
  publisher TEXT,
  publication_year INTEGER CHECK (
    publication_year IS NULL OR (publication_year >= 1800 AND publication_year <= 2100)
  ),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  course_level TEXT NOT NULL CHECK (
    course_level IN ('F.Y.B.Sc.', 'S.Y.B.Sc.', 'T.Y.B.Sc.')
  ),
  description TEXT,
  cover_image_url TEXT CHECK (
    cover_image_url IS NULL
    OR cover_image_url = ''
    OR cover_image_url ~ '^https://'
  ),
  cover_image_path TEXT,
  resource_type TEXT NOT NULL CHECK (
    resource_type IN ('PDF', 'EXTERNAL_LINK')
  ),
  pdf_storage_path TEXT,
  pdf_file_name TEXT,
  pdf_file_size BIGINT CHECK (
    pdf_file_size IS NULL OR (pdf_file_size > 0 AND pdf_file_size <= 52428800)
  ),
  external_url TEXT,
  license_information TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Enforce mutually exclusive resource options at the database level
  CONSTRAINT books_resource_exclusivity_check CHECK (
    (
      resource_type = 'PDF'
      AND pdf_storage_path IS NOT NULL
      AND char_length(trim(pdf_storage_path)) > 0
      AND external_url IS NULL
    )
    OR
    (
      resource_type = 'EXTERNAL_LINK'
      AND external_url IS NOT NULL
      AND external_url ~ '^https://[^[:space:]]+'
      AND pdf_storage_path IS NULL
    )
  )
);

-- -----------------------------------------------------------------------------
-- 4. Indexes for Fast Filtering & Search
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_books_category_id ON public.books(category_id);
CREATE INDEX IF NOT EXISTS idx_books_course_level ON public.books(course_level);
CREATE INDEX IF NOT EXISTS idx_books_is_published ON public.books(is_published);
CREATE INDEX IF NOT EXISTS idx_books_resource_type ON public.books(resource_type);
CREATE INDEX IF NOT EXISTS idx_books_created_at ON public.books(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_books_pdf_storage_path ON public.books(pdf_storage_path) WHERE pdf_storage_path IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_books_cover_image_path ON public.books(cover_image_path) WHERE cover_image_path IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 5. Updated-At Trigger Function
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_books_updated_at ON public.books;
CREATE TRIGGER set_books_updated_at
  BEFORE UPDATE ON public.books
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Secure Admin Verification Helper
--    SECURITY DEFINER prevents RLS recursion when policies check admin_users.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
