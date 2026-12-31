-- =============================================================================
-- Migration 005: Seed College Chemistry Books Catalog (60 Open Resources)
-- Department of Chemistry
-- M.V.P. Samaj's Arts, Commerce and Science College, Dindori
--
-- Safe to re-run (idempotent): adds the 10th category and inserts all 60
-- published external-link resources only if they do not already exist under
-- the same category. All utm_source tracking parameters have been removed.
-- =============================================================================

-- Ensure the 10th category exists
INSERT INTO public.categories (name, slug, description, icon)
VALUES (
  'Free Chemistry Digital Libraries',
  'digital-libraries',
  'OpenStax, Chemistry LibreTexts, NDLI, IGNOU eGyanKosh, MIT OpenCourseWare, Internet Archive, and spectral databases.',
  'BookOpen'
)
ON CONFLICT (slug) DO NOTHING;

-- Insert all 60 books/resources across the 10 categories
WITH seed_data (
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
    -- 1. ORGANIC CHEMISTRY (6)
    (
      'organic-chemistry',
      'Organic Chemistry',
      'John McMurry',
      'OpenStax',
      'S.Y.B.Sc.',
      'Comprehensive open-access Organic Chemistry textbook covering structure, reactivity, stereochemistry, spectroscopy, and biomolecules. PDF download available on OpenStax.',
      'https://openstax.org/details/books/organic-chemistry',
      'CC BY-NC-SA 4.0 (OpenStax)'
    ),
    (
      'organic-chemistry',
      'Organic Chemistry with a Biological Emphasis',
      'Timothy Soderberg',
      'Open Textbook Library',
      'S.Y.B.Sc.',
      'Open textbook focusing on organic reaction mechanisms with examples drawn from biochemistry and biological systems.',
      'https://open.umn.edu/opentextbooks/subjects/chemistry',
      'Open Educational Resource'
    ),
    (
      'organic-chemistry',
      'Organic Chemistry – Chemistry LibreTexts',
      'Chemistry LibreTexts',
      'LibreTexts',
      'S.Y.B.Sc.',
      'Modular online Organic Chemistry textbook maps, lecture notes, problem sets, and reaction mechanism guides.',
      'https://chem.libretexts.org/Bookshelves/Organic_Chemistry',
      'Open Access (LibreTexts)'
    ),
    (
      'organic-chemistry',
      'Virtual Textbook of Organic Chemistry',
      'William Reusch',
      'Michigan State University',
      'T.Y.B.Sc.',
      'Classic interactive reference covering organic nomenclature, stereochemistry, reaction mechanisms, and synthesis.',
      'https://www2.chemistry.msu.edu/faculty/reusch/VirtTxtJml/intro1.htm',
      'Free Educational Use'
    ),
    (
      'organic-chemistry',
      'Organic Chemistry Laboratory Techniques',
      'Lisa Nichols',
      'Chemistry LibreTexts',
      'S.Y.B.Sc.',
      'Step-by-step illustrated guide to crystallization, extraction, distillation, chromatography, and melting point techniques.',
      'https://chem.libretexts.org/Bookshelves/Organic_Chemistry/Organic_Chemistry_Lab_Techniques_(Nichols)',
      'CC BY-NC-ND 4.0'
    ),
    (
      'organic-chemistry',
      'Synthetic Organic Chemistry',
      'H. Suzuki',
      'Kagoshima University',
      'T.Y.B.Sc.',
      'Academic reference resources on synthetic organic chemistry and modern reaction strategies.',
      'https://www.sci.kagoshima-u.ac.jp/chem/english/',
      'Free Educational Access'
    ),

    -- 2. INORGANIC CHEMISTRY (5)
    (
      'inorganic-chemistry',
      'Inorganic Chemistry',
      'T. Saito',
      'Kagoshima University',
      'S.Y.B.Sc.',
      'Reference material covering atomic structure, coordination chemistry, and inorganic compounds.',
      'https://www.sci.kagoshima-u.ac.jp/chem/english/',
      'Free Educational Access'
    ),
    (
      'inorganic-chemistry',
      'Basic Chemistry',
      'Y. Takeuchi',
      'Kagoshima University',
      'F.Y.B.Sc.',
      'Foundational chemistry reference covering bonding, stoichiometry, periodicity, and chemical properties.',
      'https://www.sci.kagoshima-u.ac.jp/chem/english/',
      'Free Educational Access'
    ),
    (
      'inorganic-chemistry',
      'Chemistry 2e',
      'Paul Flowers, Klaus Theopold, Richard Langley, William R. Robinson',
      'OpenStax',
      'F.Y.B.Sc.',
      'Peer-reviewed open textbook covering general and inorganic chemistry foundations. Free PDF and web reading available.',
      'https://openstax.org/details/books/chemistry-2e',
      'CC BY 4.0 (OpenStax)'
    ),
    (
      'inorganic-chemistry',
      'Inorganic Chemistry – Chemistry LibreTexts',
      'Chemistry LibreTexts',
      'LibreTexts',
      'S.Y.B.Sc.',
      'Open-access collection covering main group elements, transition metals, symmetry, and coordination chemistry.',
      'https://chem.libretexts.org/Bookshelves/Inorganic_Chemistry',
      'Open Access (LibreTexts)'
    ),
    (
      'inorganic-chemistry',
      'General Chemistry – Chemistry LibreTexts',
      'Chemistry LibreTexts',
      'LibreTexts',
      'F.Y.B.Sc.',
      'General chemistry principles, atomic theory, chemical bonding, acids/bases, and equilibria for undergraduate students.',
      'https://chem.libretexts.org/Bookshelves/General_Chemistry',
      'Open Access (LibreTexts)'
    ),

    -- 3. PHYSICAL CHEMISTRY (6)
    (
      'physical-chemistry',
      'Physical Chemistry',
      'K. Seki',
      'Kagoshima University',
      'S.Y.B.Sc.',
      'Reference study material on states of matter, thermodynamics, equilibria, and physical principles of chemistry.',
      'https://www.sci.kagoshima-u.ac.jp/chem/english/',
      'Free Educational Access'
    ),
    (
      'physical-chemistry',
      'Quantum Chemistry',
      'K. Ohno',
      'Kagoshima University',
      'T.Y.B.Sc.',
      'Reference text covering quantum mechanics fundamentals, orbitals, wavefunctions, and molecular bonding.',
      'https://www.sci.kagoshima-u.ac.jp/chem/english/',
      'Free Educational Access'
    ),
    (
      'physical-chemistry',
      'Physical and Theoretical Chemistry',
      'Chemistry LibreTexts',
      'LibreTexts',
      'S.Y.B.Sc.',
      'Open-access textbook maps for thermodynamics, statistical mechanics, quantum chemistry, and electrochemistry.',
      'https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps',
      'Open Access (LibreTexts)'
    ),
    (
      'physical-chemistry',
      'Chemistry 2e (Physical Chemistry Foundations)',
      'OpenStax',
      'OpenStax',
      'F.Y.B.Sc.',
      'Foundational chapters on thermochemistry, gases, kinetics, equilibria, and electrochemistry. Free PDF available.',
      'https://openstax.org/details/books/chemistry-2e',
      'CC BY 4.0 (OpenStax)'
    ),
    (
      'physical-chemistry',
      'Thermodynamics',
      'Chemistry LibreTexts',
      'LibreTexts',
      'S.Y.B.Sc.',
      'Laws of thermodynamics, enthalpy, entropy, Gibbs free energy, phase transitions, and chemical equilibrium.',
      'https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps',
      'Open Access (LibreTexts)'
    ),
    (
      'physical-chemistry',
      'Chemical Kinetics',
      'Chemistry LibreTexts',
      'LibreTexts',
      'T.Y.B.Sc.',
      'Reaction rates, integrated rate laws, Arrhenius equation, catalysis, and reaction mechanism analysis.',
      'https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps',
      'Open Access (LibreTexts)'
    ),

    -- 4. ANALYTICAL CHEMISTRY (5)
    (
      'analytical-chemistry',
      'Analytical Chemistry 2.1',
      'David T. Harvey',
      'DePauw University',
      'T.Y.B.Sc.',
      'Widely acclaimed free textbook covering titrimetry, gravimetry, spectroscopy, electrochemistry, and chromatography.',
      'https://dpuadweb.depauw.edu/harvey_web/eTextProject/AnalyticalChemistry2.1.html',
      'CC BY-NC-SA 4.0'
    ),
    (
      'analytical-chemistry',
      'Analytical Chemistry',
      'Y. Umezawa',
      'Kagoshima University',
      'S.Y.B.Sc.',
      'Academic reference covering classical and instrumental methods of chemical analysis.',
      'https://www.sci.kagoshima-u.ac.jp/chem/english/',
      'Free Educational Access'
    ),
    (
      'analytical-chemistry',
      'Analytical Chemistry – Chemistry LibreTexts',
      'Chemistry LibreTexts',
      'LibreTexts',
      'S.Y.B.Sc.',
      'Quantitative analysis, calibration curves, error analysis, instrumentation, and separation science.',
      'https://chem.libretexts.org/Bookshelves/Analytical_Chemistry',
      'Open Access (LibreTexts)'
    ),
    (
      'analytical-chemistry',
      'Analytical Chemistry – National Digital Library of India',
      'NDLI (IIT Kharagpur)',
      'National Digital Library of India',
      'S.Y.B.Sc.',
      'Curated Indian open digital repository of textbooks, lecture notes, and reference material in analytical chemistry.',
      'https://ndl.iitkgp.ac.in/',
      'Open Educational Repository'
    ),
    (
      'analytical-chemistry',
      'Chemistry 2e (Analytical Foundations)',
      'OpenStax',
      'OpenStax',
      'F.Y.B.Sc.',
      'Core quantitative stoichiometry, solution chemistry, acid-base equilibria, and titration concepts.',
      'https://openstax.org/details/books/chemistry-2e',
      'CC BY 4.0 (OpenStax)'
    ),

    -- 5. SPECTROSCOPY (7)
    (
      'spectroscopy',
      'Organic Spectroscopy',
      'Chemistry LibreTexts',
      'LibreTexts',
      'T.Y.B.Sc.',
      'Combined spectral structure elucidation techniques for undergraduate and postgraduate organic chemistry.',
      'https://chem.libretexts.org/Bookshelves/Organic_Chemistry',
      'Open Access (LibreTexts)'
    ),
    (
      'spectroscopy',
      'UV-Visible Spectroscopy',
      'Chemistry LibreTexts',
      'LibreTexts',
      'T.Y.B.Sc.',
      'Electronic transitions, Beer–Lambert law, chromophores, Woodward–Fieser rules, and UV-Vis instrumentation.',
      'https://chem.libretexts.org/',
      'Open Access (LibreTexts)'
    ),
    (
      'spectroscopy',
      'Infrared Spectroscopy',
      'Chemistry LibreTexts',
      'LibreTexts',
      'T.Y.B.Sc.',
      'Vibrational modes, functional group absorption frequencies, FTIR instrumentation, and spectral interpretation.',
      'https://chem.libretexts.org/',
      'Open Access (LibreTexts)'
    ),
    (
      'spectroscopy',
      'Nuclear Magnetic Resonance Spectroscopy',
      'Chemistry LibreTexts',
      'LibreTexts',
      'T.Y.B.Sc.',
      '1H and 13C NMR principles, chemical shifts, spin-spin splitting, coupling constants, and interpretation.',
      'https://chem.libretexts.org/',
      'Open Access (LibreTexts)'
    ),
    (
      'spectroscopy',
      'Mass Spectrometry',
      'Chemistry LibreTexts',
      'LibreTexts',
      'T.Y.B.Sc.',
      'Ionization methods, fragmentation patterns, molecular ion peaks, and isotopic abundance analysis.',
      'https://chem.libretexts.org/',
      'Open Access (LibreTexts)'
    ),
    (
      'spectroscopy',
      'NIST Chemistry WebBook',
      'NIST',
      'National Institute of Standards and Technology',
      'T.Y.B.Sc.',
      'Authoritative open database of thermochemical, IR, UV-Vis, and mass spectral data for thousands of compounds.',
      'https://webbook.nist.gov/chemistry/',
      'Public Domain / Open Access'
    ),
    (
      'spectroscopy',
      'Spectral Database for Organic Compounds (SDBS)',
      'AIST Japan',
      'National Institute of Advanced Industrial Science and Technology',
      'T.Y.B.Sc.',
      'Free reference database featuring NMR, IR, Raman, ESR, and MS spectra of organic compounds.',
      'https://sdbs.db.aist.go.jp/',
      'Free Academic Access'
    ),

    -- 6. PRACTICAL CHEMISTRY (5)
    (
      'practical-chemistry',
      'Organic Chemistry Laboratory Techniques',
      'Lisa Nichols',
      'Chemistry LibreTexts',
      'S.Y.B.Sc.',
      'Comprehensive practical manual detailing laboratory setup, purification techniques, and safety practices.',
      'https://chem.libretexts.org/Bookshelves/Organic_Chemistry/Organic_Chemistry_Lab_Techniques_(Nichols)',
      'CC BY-NC-ND 4.0'
    ),
    (
      'practical-chemistry',
      'Chemistry Techniques and Explorations',
      'Daniel R. Albert',
      'PA ADOPT',
      'F.Y.B.Sc.',
      'Direct open-access PDF manual introducing foundational undergraduate chemistry lab techniques and experiments.',
      'https://paadopt.org/wp-content/uploads/2023/06/Chemistry-Techniques-DAlbert-20230616-1.pdf',
      'Open Educational Resource (PDF)'
    ),
    (
      'practical-chemistry',
      'General Chemistry Laboratory Manual',
      'Adedoyin M. Adeyiga',
      'PA ADOPT',
      'F.Y.B.Sc.',
      'Direct open-access PDF laboratory manual with general chemistry experiments, data sheets, and safety procedures.',
      'https://paadopt.org/wp-content/uploads/2023/04/Laboratory-Manual-AAdeyiga-20230404-1.pdf',
      'Open Educational Resource (PDF)'
    ),
    (
      'practical-chemistry',
      'Chemistry Laboratory Techniques',
      'MIT OpenCourseWare',
      'MIT',
      'S.Y.B.Sc.',
      'MIT OCW 5.301 course featuring video demonstrations and lab guides for core experimental chemistry techniques.',
      'https://ocw.mit.edu/courses/5-301-chemistry-laboratory-techniques-january-iap-2012/',
      'CC BY-NC-SA 4.0'
    ),
    (
      'practical-chemistry',
      'Organic Chemistry Laboratory Resources',
      'Open Textbook Library',
      'University of Minnesota',
      'S.Y.B.Sc.',
      'Curated open-access manuals and practical references for undergraduate organic chemistry laboratories.',
      'https://open.umn.edu/opentextbooks/subjects/chemistry',
      'Open Educational Resource'
    ),

    -- 7. ENVIRONMENTAL CHEMISTRY (5)
    (
      'environmental-chemistry',
      'Environmental Chemistry',
      'Chemistry LibreTexts',
      'LibreTexts',
      'S.Y.B.Sc.',
      'Atmospheric chemistry, water pollution, soil chemistry, green chemistry principles, and environmental analysis.',
      'https://chem.libretexts.org/Bookshelves/Environmental_Chemistry',
      'Open Access (LibreTexts)'
    ),
    (
      'environmental-chemistry',
      'Environmental Science',
      'Open Textbook Library',
      'University of Minnesota',
      'F.Y.B.Sc.',
      'Open textbooks covering ecosystems, pollution monitoring, sustainability, and environmental policy.',
      'https://open.umn.edu/opentextbooks/subjects/environmental-science',
      'Open Educational Resource'
    ),
    (
      'environmental-chemistry',
      'Chemistry 2e (Environmental Applications)',
      'OpenStax',
      'OpenStax',
      'F.Y.B.Sc.',
      'Chemistry fundamentals applied to atmospheric gases, acid rain, water treatment, and energy sources.',
      'https://openstax.org/details/books/chemistry-2e',
      'CC BY 4.0 (OpenStax)'
    ),
    (
      'environmental-chemistry',
      'Environmental Chemistry – Google Scholar',
      'Various Authors',
      'Google Scholar',
      'T.Y.B.Sc.',
      'Search portal for peer-reviewed open textbooks and scholarly articles in environmental chemistry.',
      'https://scholar.google.com/scholar?q=environmental+chemistry+open+textbook',
      'Academic Search Portal'
    ),
    (
      'environmental-chemistry',
      'Environmental Chemistry – National Digital Library of India',
      'NDLI (IIT Kharagpur)',
      'National Digital Library of India',
      'S.Y.B.Sc.',
      'Open-access books, reports, and coursework on environmental monitoring and green chemistry.',
      'https://ndl.iitkgp.ac.in/',
      'Open Educational Repository'
    ),

    -- 8. RESEARCH METHODOLOGY (6)
    (
      'research-methodology',
      'Research Methodology',
      'IGNOU',
      'IGNOU eGyanKosh',
      'T.Y.B.Sc.',
      'Self-learning university study blocks covering research design, literature review, sampling, and report writing.',
      'https://egyankosh.ac.in/',
      'Open Educational Repository'
    ),
    (
      'research-methodology',
      'Research Methods',
      'Open Textbook Library',
      'University of Minnesota',
      'T.Y.B.Sc.',
      'Open-access textbooks covering scientific inquiry, experimental design, ethics, and statistical analysis.',
      'https://open.umn.edu/opentextbooks/',
      'Open Educational Resource'
    ),
    (
      'research-methodology',
      'Google Scholar – Research Papers',
      'Google',
      'Google Scholar',
      'T.Y.B.Sc.',
      'Search engine for peer-reviewed chemistry papers, theses, citations, and open-access preprints.',
      'https://scholar.google.com/',
      'Free Academic Search'
    ),
    (
      'research-methodology',
      'Directory of Open Access Journals (DOAJ)',
      'DOAJ',
      'DOAJ',
      'T.Y.B.Sc.',
      'Community-curated index of thousands of peer-reviewed, free full-text open-access scientific journals.',
      'https://doaj.org/',
      'Open Access Directory'
    ),
    (
      'research-methodology',
      'Google Patents – Chemistry Research and Innovations',
      'Google',
      'Google Patents',
      'T.Y.B.Sc.',
      'Search global chemical patents, formulations, synthesis innovations, and prior art for projects.',
      'https://patents.google.com/',
      'Free Public Database'
    ),
    (
      'research-methodology',
      'Crossref – Research Publications',
      'Crossref',
      'Crossref',
      'T.Y.B.Sc.',
      'DOI lookup and scholarly metadata network for verifying references and chemical research citations.',
      'https://www.crossref.org/',
      'Open Scholarly Infrastructure'
    ),

    -- 9. INDUSTRIAL CHEMISTRY (6)
    (
      'industrial-chemistry',
      'Industrial Chemistry',
      'Chemistry LibreTexts',
      'LibreTexts',
      'T.Y.B.Sc.',
      'Open-access chemistry bookshelves supporting industrial processes, catalysis, and chemical engineering topics.',
      'https://chem.libretexts.org/Bookshelves',
      'Open Access (LibreTexts)'
    ),
    (
      'industrial-chemistry',
      'Industrial Chemistry – Open Textbook Library',
      'Open Textbook Library',
      'University of Minnesota',
      'T.Y.B.Sc.',
      'Free chemistry textbooks useful for process chemistry, materials science, and applied chemistry courses.',
      'https://open.umn.edu/opentextbooks/subjects/chemistry',
      'Open Educational Resource'
    ),
    (
      'industrial-chemistry',
      'Polymer Chemistry',
      'Chemistry LibreTexts',
      'LibreTexts',
      'T.Y.B.Sc.',
      'Addition and condensation polymerization, molecular weight distributions, and industrial polymer applications.',
      'https://chem.libretexts.org/',
      'Open Access (LibreTexts)'
    ),
    (
      'industrial-chemistry',
      'Cement Chemistry',
      'Chemistry LibreTexts',
      'LibreTexts',
      'T.Y.B.Sc.',
      'Composition, manufacture, hydration reactions, and quality testing of Portland cement and building materials.',
      'https://chem.libretexts.org/',
      'Open Access (LibreTexts)'
    ),
    (
      'industrial-chemistry',
      'Chemical Technology',
      'Open Textbook Library',
      'University of Minnesota',
      'T.Y.B.Sc.',
      'Open educational materials supporting applied chemical technology, unit operations, and manufacturing.',
      'https://open.umn.edu/opentextbooks/',
      'Open Educational Resource'
    ),
    (
      'industrial-chemistry',
      'Fertilizer Manufacturing',
      'Various Authors',
      'Google Scholar',
      'T.Y.B.Sc.',
      'Scholarly articles and open literature on ammonia, urea, phosphatic, and potash fertilizer manufacturing.',
      'https://scholar.google.com/scholar?q=fertilizer+manufacturing+chemistry',
      'Academic Search Portal'
    ),

    -- 10. FREE CHEMISTRY DIGITAL LIBRARIES (9)
    (
      'digital-libraries',
      'OpenStax – Free Textbooks',
      'OpenStax (Rice University)',
      'OpenStax',
      'F.Y.B.Sc.',
      'Peer-reviewed, openly licensed textbooks available free online and as downloadable PDFs.',
      'https://openstax.org/',
      'CC BY / Open Access'
    ),
    (
      'digital-libraries',
      'Chemistry LibreTexts',
      'LibreTexts Project',
      'LibreTexts',
      'F.Y.B.Sc.',
      'World''s largest open-access chemistry textbook platform spanning general, organic, inorganic, physical, and analytical chemistry.',
      'https://chem.libretexts.org/',
      'Open Access (LibreTexts)'
    ),
    (
      'digital-libraries',
      'Open Textbook Library',
      'Center for Open Education',
      'University of Minnesota',
      'F.Y.B.Sc.',
      'Faculty-reviewed collection of free, editable, and downloadable academic textbooks across sciences.',
      'https://open.umn.edu/opentextbooks/',
      'Open Educational Resource'
    ),
    (
      'digital-libraries',
      'National Digital Library of India',
      'NDLI (IIT Kharagpur)',
      'Ministry of Education, Govt. of India',
      'F.Y.B.Sc.',
      'National single-window digital library providing textbooks, videos, theses, and exam preparation resources.',
      'https://ndl.iitkgp.ac.in/',
      'Open Educational Repository'
    ),
    (
      'digital-libraries',
      'IGNOU eGyanKosh',
      'IGNOU',
      'Indira Gandhi National Open University',
      'S.Y.B.Sc.',
      'National digital repository storing self-instructional study material for B.Sc., M.Sc., and research courses.',
      'https://egyankosh.ac.in/',
      'Open Educational Repository'
    ),
    (
      'digital-libraries',
      'MIT OpenCourseWare',
      'MIT Faculty',
      'Massachusetts Institute of Technology',
      'T.Y.B.Sc.',
      'Free lecture notes, problem sets, exams, and videos from MIT Chemistry courses.',
      'https://ocw.mit.edu/',
      'CC BY-NC-SA 4.0'
    ),
    (
      'digital-libraries',
      'Internet Archive – Chemistry Books',
      'Internet Archive',
      'Internet Archive',
      'F.Y.B.Sc.',
      'Digital archive of classic and public-domain chemistry books, journals, and historical references.',
      'https://archive.org/details/texts?query=chemistry',
      'Public Domain / Varies by Book'
    ),
    (
      'digital-libraries',
      'NIST Chemistry WebBook',
      'NIST',
      'National Institute of Standards and Technology',
      'T.Y.B.Sc.',
      'Essential online reference for chemical properties, thermochemistry, and spectral data.',
      'https://webbook.nist.gov/chemistry/',
      'Public Domain / Open Access'
    ),
    (
      'digital-libraries',
      'SDBS Spectral Database',
      'AIST Japan',
      'AIST Japan',
      'T.Y.B.Sc.',
      'Integrated spectral database for organic compounds (IR, Raman, 1H/13C NMR, MS, ESR).',
      'https://sdbs.db.aist.go.jp/',
      'Free Academic Access'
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
  s.title,
  s.author,
  s.publisher,
  s.course_level,
  s.description,
  'EXTERNAL_LINK',
  s.external_url,
  s.license_information,
  true
FROM seed_data s
JOIN public.categories c ON c.slug = s.category_slug
WHERE NOT EXISTS (
  SELECT 1
  FROM public.books b
  WHERE b.category_id = c.id
    AND b.title = s.title
    AND b.author = s.author
);

-- Verify counts after running
SELECT c.name AS subject, count(b.id) AS total_books
FROM public.categories c
LEFT JOIN public.books b ON b.category_id = c.id
GROUP BY c.name
ORDER BY c.name;

NOTIFY pgrst, 'reload schema';
