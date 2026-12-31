-- =============================================================================
-- Migration 006: Add Unique New Free Chemistry References (12 New Entries)
-- Department of Chemistry
-- M.V.P. Samaj's Arts, Commerce and Science College, Dindori
--
-- Adds ONLY entries that were NOT already inserted by 005_seed_books.sql.
-- Safe to re-run (idempotent). All utm_source tracking parameters removed.
-- =============================================================================

WITH unique_references (
  category_slug,
  title,
  author,
  publisher,
  course_level,
  description,
  external_url,
  license_information
) AS (
  VALUES
    -- 1. ORGANIC CHEMISTRY (3 new unique entries)
    (
      'organic-chemistry',
      'Organic Chemistry I',
      'Kevin W. Liu',
      'Open Textbook Library',
      'S.Y.B.Sc.',
      'Open-access introductory Organic Chemistry I textbook covering structure, bonding, stereochemistry, and core reaction mechanisms.',
      'https://open.umn.edu/opentextbooks/subjects/chemistry',
      'Open Educational Resource'
    ),
    (
      'organic-chemistry',
      'Organic Chemistry (Introductory Series)',
      'Y. Takeuchi',
      'Iwanami / Soka University',
      'S.Y.B.Sc.',
      'Part of the recommended free eight-volume introductory Chemistry PDF textbook series for B.Sc. students.',
      'https://home.soka.ac.jp/chem/iwanami/introduction_series.pdf',
      'Free PDF Textbook Series'
    ),
    (
      'organic-chemistry',
      'Biochemistry (Introductory Series)',
      'A. Ikai',
      'Iwanami / Soka University',
      'T.Y.B.Sc.',
      'Biochemistry volume from the recommended free eight-volume introductory Chemistry PDF textbook series.',
      'https://home.soka.ac.jp/chem/iwanami/introduction_series.pdf',
      'Free PDF Textbook Series'
    ),

    -- 2. INORGANIC CHEMISTRY (1 new unique entry)
    (
      'inorganic-chemistry',
      'Coordination Chemistry – Chemistry LibreTexts',
      'Chemistry LibreTexts',
      'LibreTexts',
      'S.Y.B.Sc.',
      'Comprehensive open-access reference covering ligands, coordination geometry, crystal field theory, isomerism, and bonding in metal complexes.',
      'https://chem.libretexts.org/Bookshelves/Inorganic_Chemistry',
      'Open Access (LibreTexts)'
    ),

    -- 3. PHYSICAL CHEMISTRY (1 new unique entry)
    (
      'physical-chemistry',
      'Thermodynamics and Chemistry',
      'Howard DeVoe',
      'University of Maryland / Open Textbook Library',
      'S.Y.B.Sc.',
      'Complete second-edition open textbook covering chemical thermodynamics, enthalpy, entropy, phase equilibria, solutions, and electrochemistry.',
      'https://open.umn.edu/opentextbooks/textbooks/thermodynamics-and-chemistry-second-edition',
      'CC BY 4.0'
    ),

    -- 4. ANALYTICAL CHEMISTRY (1 new unique entry)
    (
      'analytical-chemistry',
      'Environmental Analytical Chemistry',
      'Stefan Tsakovski and Tony Venelinov',
      'MDPI Books',
      'T.Y.B.Sc.',
      'Open-access downloadable PDF book covering modern analytical techniques applied to water, air, and soil environmental monitoring.',
      'https://mdpi-res.com/bookfiles/book/8681/Environmental_Analytical_Chemistry.pdf',
      'CC BY 4.0 (Open Access PDF)'
    ),

    -- 5. ENVIRONMENTAL CHEMISTRY (2 new unique entries)
    (
      'environmental-chemistry',
      'Environmental Toxicology',
      'Open Textbook Library',
      'University of Minnesota',
      'T.Y.B.Sc.',
      'Open-access textbook resource covering chemical pollutants, toxicity mechanisms, risk assessment, and environmental impact.',
      'https://open.umn.edu/opentextbooks/subjects/chemistry',
      'Open Educational Resource'
    ),
    (
      'environmental-chemistry',
      'Green Chemistry – Chemistry LibreTexts',
      'Chemistry LibreTexts',
      'LibreTexts',
      'S.Y.B.Sc.',
      'Twelve principles of green chemistry, atom economy, safer solvents, catalysis, and sustainable chemical synthesis.',
      'https://chem.libretexts.org/',
      'Open Access (LibreTexts)'
    ),

    -- 6. RESEARCH METHODOLOGY (1 new unique entry)
    (
      'research-methodology',
      'PubChem – Chemical Information Database',
      'NCBI / NIH',
      'National Center for Biotechnology Information',
      'T.Y.B.Sc.',
      'World''s largest free chemistry database providing chemical structures, identifiers, physical properties, safety data, and bioactivity.',
      'https://pubchem.ncbi.nlm.nih.gov/',
      'Public Domain / Open Access'
    ),

    -- 7. INDUSTRIAL CHEMISTRY (2 new unique entries)
    (
      'industrial-chemistry',
      'Key Elements of Green Chemistry',
      'Open Textbook Library',
      'University of Minnesota',
      'T.Y.B.Sc.',
      'Focused open textbook on sustainable chemical design, industrial green processes, and environmentally benign manufacturing.',
      'https://open.umn.edu/opentextbooks/textbooks/key-elements-of-green-chemistry',
      'Open Educational Resource'
    ),
    (
      'industrial-chemistry',
      'Industrial Chemistry Research Papers',
      'Various Authors',
      'Google Scholar',
      'T.Y.B.Sc.',
      'Curated Google Scholar search portal for recent peer-reviewed research papers in industrial and applied chemistry.',
      'https://scholar.google.com/scholar?q=industrial+chemistry',
      'Academic Search Portal'
    ),

    -- 8. FREE CHEMISTRY DIGITAL LIBRARIES (1 new unique collection entry)
    (
      'digital-libraries',
      'Eight-Volume Introductory Chemistry PDF Series (Complete Collection)',
      'Takeuchi, Seki, Saito, Suzuki, Ohno, Umezawa & Ikai',
      'Iwanami / Soka University',
      'F.Y.B.Sc.',
      'Complete free English PDF textbook guide covering Basic, Physical, Inorganic, Organic, Synthetic Organic, Quantum, Analytical Chemistry, and Biochemistry.',
      'https://home.soka.ac.jp/chem/iwanami/introduction_series.pdf',
      'Free PDF Textbook Series'
    )
)
INSERT INTO public.books (
  category_id,
  title,
  author,
  publisher,
  course_level,
  description,
  resource_type,
  external_url,
  license_information,
  is_published
)
SELECT
  c.id,
  u.title,
  u.author,
  u.publisher,
  u.course_level,
  u.description,
  'EXTERNAL_LINK',
  u.external_url,
  u.license_information,
  true
FROM unique_references u
JOIN public.categories c ON c.slug = u.category_slug
WHERE NOT EXISTS (
  SELECT 1
  FROM public.books b
  WHERE b.category_id = c.id
    AND b.title = u.title
    AND b.author = u.author
);

-- Verify updated counts per subject (should total 72 books after 005 + 006)
SELECT c.name AS subject, count(b.id) AS total_books
FROM public.categories c
LEFT JOIN public.books b ON b.category_id = c.id
GROUP BY c.name
ORDER BY c.name;

NOTIFY pgrst, 'reload schema';
