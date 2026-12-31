-- =============================================================================
-- ONE-SHOT SETUP SCRIPT: Chemistry Open Book Library
-- Paste this entire file into Supabase Dashboard -> SQL Editor -> New Query
-- and click "Run". Safe to re-run (idempotent).
--
-- Includes:
--   1. Schema + 9 seeded Chemistry categories (001_initial_schema.sql)
--   2. Row Level Security policies (002_rls_policies.sql)
--   3. Private 'chemistry-books' Storage bucket + policies (003_storage_setup.sql)
--   4. PostgREST schema cache reload
-- =============================================================================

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
-- 2. Admin Users Table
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
-- 4. Indexes & Trigger
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_books_category_id ON public.books(category_id);
CREATE INDEX IF NOT EXISTS idx_books_course_level ON public.books(course_level);
CREATE INDEX IF NOT EXISTS idx_books_is_published ON public.books(is_published);
CREATE INDEX IF NOT EXISTS idx_books_resource_type ON public.books(resource_type);
CREATE INDEX IF NOT EXISTS idx_books_created_at ON public.books(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_books_pdf_storage_path ON public.books(pdf_storage_path) WHERE pdf_storage_path IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_books_cover_image_path ON public.books(cover_image_path) WHERE cover_image_path IS NOT NULL;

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
-- 5. Admin Verification Helper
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

-- -----------------------------------------------------------------------------
-- 6. Row Level Security (RLS) Policies & Grants
-- -----------------------------------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.admin_users FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.categories FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.books FROM anon;

GRANT SELECT ON public.categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;

GRANT SELECT ON public.books TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.books TO authenticated;

GRANT SELECT ON public.admin_users TO authenticated;

DROP POLICY IF EXISTS "Public can view categories" ON public.categories;
CREATE POLICY "Public can view categories"
  ON public.categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins can insert categories" ON public.categories;
CREATE POLICY "Admins can insert categories"
  ON public.categories FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update categories" ON public.categories;
CREATE POLICY "Admins can update categories"
  ON public.categories FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete categories" ON public.categories;
CREATE POLICY "Admins can delete categories"
  ON public.categories FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Public can view published books only" ON public.books;
CREATE POLICY "Public can view published books only"
  ON public.books FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert books" ON public.books;
CREATE POLICY "Admins can insert books"
  ON public.books FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update books" ON public.books;
CREATE POLICY "Admins can update books"
  ON public.books FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete books" ON public.books;
CREATE POLICY "Admins can delete books"
  ON public.books FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Users can read own admin status" ON public.admin_users;
CREATE POLICY "Users can read own admin status"
  ON public.admin_users FOR SELECT TO authenticated USING (id = auth.uid());

-- -----------------------------------------------------------------------------
-- 7. Private Storage Bucket ('chemistry-books') & Policies
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chemistry-books',
  'chemistry-books',
  false,
  52428800,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read published chemistry book files" ON storage.objects;
CREATE POLICY "Public read published chemistry book files"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'chemistry-books'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.books b
        WHERE b.is_published = true
          AND (
            b.pdf_storage_path = storage.objects.name
            OR b.cover_image_path = storage.objects.name
          )
      )
    )
  );

DROP POLICY IF EXISTS "Admins upload chemistry book files" ON storage.objects;
CREATE POLICY "Admins upload chemistry book files"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'chemistry-books'
    AND public.is_admin()
    AND (
      (name LIKE 'pdfs/%' AND lower(storage.extension(name)) = 'pdf')
      OR (name LIKE 'covers/%' AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp'))
    )
  );

DROP POLICY IF EXISTS "Admins update chemistry book files" ON storage.objects;
CREATE POLICY "Admins update chemistry book files"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'chemistry-books' AND public.is_admin())
  WITH CHECK (
    bucket_id = 'chemistry-books'
    AND public.is_admin()
    AND (
      (name LIKE 'pdfs/%' AND lower(storage.extension(name)) = 'pdf')
      OR (name LIKE 'covers/%' AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp'))
    )
  );

DROP POLICY IF EXISTS "Admins delete chemistry book files" ON storage.objects;
CREATE POLICY "Admins delete chemistry book files"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'chemistry-books' AND public.is_admin());

-- -----------------------------------------------------------------------------
-- 8. Immediately Refresh Supabase PostgREST API Schema Cache
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
