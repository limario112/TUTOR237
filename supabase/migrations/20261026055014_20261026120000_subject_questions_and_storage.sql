-- ============ SUBJECT_QUESTIONS ============
-- Question bank for tutor competency tests per subject
CREATE TABLE IF NOT EXISTS public.subject_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  question text NOT NULL,
  option_a text NOT NULL,
  option_b text NOT NULL,
  option_c text NOT NULL,
  option_d text NOT NULL,
  correct_answer text NOT NULL CHECK (correct_answer IN ('a','b','c','d')),
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy','medium','hard')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.subject_questions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_subject_questions_subject ON public.subject_questions(subject_id);
GRANT SELECT ON public.subject_questions TO anon, authenticated;

-- ============ SEED: SUBJECT QUESTIONS ============
-- Mathematics questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'What is the value of 7 × 8?', '54', '56', '58', '64', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'Solve for x: 2x + 5 = 15', 'x = 3', 'x = 5', 'x = 7', 'x = 10', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'What is the area of a circle with radius 5? (π ≈ 3.14)', '15.7', '31.4', '78.5', '157', 'c', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'What is the derivative of x²?', 'x', '2x', 'x²/2', '2', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'If f(x) = 3x - 4, what is f(2)?', '2', '3', '6', '10', 'a', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'What is the square root of 144?', '10', '11', '12', '13', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'Solve: log₁₀(100) = ?', '1', '2', '10', '100', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'In a right triangle, if legs are 3 and 4, the hypotenuse is?', '5', '6', '7', '8', 'a', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'What is the integral of 2x dx?', 'x²', 'x² + C', '2x²', '2x² + C', 'b', 'hard'),
((SELECT id FROM public.subjects WHERE name = 'Mathematics'), 'What is 15% of 200?', '15', '25', '30', '45', 'c', 'easy');

-- Physics questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'Physics'), 'What is the SI unit of force?', 'Joule', 'Watt', 'Newton', 'Pascal', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Physics'), 'What is the acceleration due to gravity on Earth?', '8.8 m/s²', '9.8 m/s²', '10.8 m/s²', '11.8 m/s²', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Physics'), 'Which law states F = ma?', 'Newton''s First Law', 'Newton''s Second Law', 'Newton''s Third Law', 'Hooke''s Law', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Physics'), 'What is the speed of light in vacuum?', '3 × 10⁶ m/s', '3 × 10⁷ m/s', '3 × 10⁸ m/s', '3 × 10⁹ m/s', 'c', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Physics'), 'The unit of electrical resistance is?', 'Volt', 'Ampere', 'Ohm', 'Watt', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Physics'), 'What type of energy does a stretched spring have?', 'Kinetic', 'Potential', 'Thermal', 'Chemical', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Physics'), 'Which of these is a scalar quantity?', 'Velocity', 'Force', 'Temperature', 'Displacement', 'c', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Physics'), 'What is Ohm''s Law?', 'V = IR', 'V = I/R', 'V = R/I', 'I = V/R²', 'a', 'medium');

-- Chemistry questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'Chemistry'), 'What is the chemical symbol for gold?', 'Go', 'Gd', 'Au', 'Ag', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Chemistry'), 'What is the pH of pure water?', '0', '7', '14', '1', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Chemistry'), 'How many electrons does a neutral oxygen atom have?', '6', '7', '8', '16', 'c', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Chemistry'), 'What gas do plants absorb during photosynthesis?', 'Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Chemistry'), 'What is the most abundant gas in Earth''s atmosphere?', 'Oxygen', 'Nitrogen', 'Carbon dioxide', 'Argon', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Chemistry'), 'Which is NOT a state of matter?', 'Solid', 'Liquid', 'Gas', 'Light', 'd', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Chemistry'), 'What is NaCl commonly known as?', 'Sugar', 'Salt', 'Baking soda', 'Vinegar', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Chemistry'), 'What type of bond involves sharing electrons?', 'Ionic', 'Covalent', 'Metallic', 'Hydrogen', 'b', 'hard');

-- Biology questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'Biology'), 'What is the powerhouse of the cell?', 'Nucleus', 'Ribosome', 'Mitochondria', 'Golgi apparatus', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Biology'), 'Which organ pumps blood through the body?', 'Liver', 'Heart', 'Lungs', 'Kidney', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Biology'), 'What is DNA''s full name?', 'Deoxyribonucleic acid', 'Diribonucleic acid', 'Deoxyribonuclear acid', 'Dinucleic acid', 'a', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Biology'), 'Which process do plants use to make food?', 'Respiration', 'Photosynthesis', 'Digestion', 'Fermentation', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Biology'), 'How many chromosomes do humans typically have?', '23', '44', '46', '48', 'c', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Biology'), 'Which blood cells fight infections?', 'Red blood cells', 'White blood cells', 'Platelets', 'Plasma', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Biology'), 'What kingdom do mushrooms belong to?', 'Plantae', 'Animalia', 'Fungi', 'Protista', 'c', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Biology'), 'What is the basic unit of life?', 'Atom', 'Molecule', 'Cell', 'Tissue', 'c', 'easy');

-- English Language questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'English Language'), 'Which word is a noun?', 'Quickly', 'Beautiful', 'Happiness', 'Running', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'English Language'), 'Choose the correct sentence:', 'She don''t like tea', 'She doesn''t likes tea', 'She doesn''t like tea', 'She not like tea', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'English Language'), 'What is the past tense of "go"?', 'Goed', 'Gone', 'Went', 'Going', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'English Language'), 'Which is a synonym for "happy"?', 'Sad', 'Joyful', 'Angry', 'Tired', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'English Language'), 'Identify the adjective: "The red car is fast."', 'The', 'Red', 'Car', 'Is', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'English Language'), 'What is a metaphor?', 'A comparison using "like"', 'A direct comparison without "like"', 'Exaggeration', 'Repetition', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'English Language'), 'Choose the correct article: "___ honest man"', 'A', 'An', 'The', 'No article', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'English Language'), 'Which sentence uses the passive voice?', 'She wrote the letter', 'The letter was written by her', 'She is writing a letter', 'She will write a letter', 'b', 'hard');

-- French Language questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'French Language'), 'Quel est le féminin de "acteur"?', 'Acteuse', 'Actrice', 'Acteure', 'Actrice', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'French Language'), 'Conjuguez "aller" au présent avec "je":', 'Je vas', 'Je vais', 'Je all', 'Je va', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'French Language'), 'Quel est le pluriel de "cheval"?', 'Chevals', 'Chevaux', 'Cheveaux', 'Chevalx', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'French Language'), 'Quelle phrase est correcte?', 'Je suis allez', 'Je suis allé', 'J''ai allé', 'Je vais allé', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'French Language'), 'Quel est le contraire de "grand"?', 'Gros', 'Petit', 'Large', 'Long', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'French Language'), 'Quel temps utilise "serais"?', 'Présent', 'Passé composé', 'Conditionnel', 'Futur', 'c', 'hard'),
((SELECT id FROM public.subjects WHERE name = 'French Language'), 'Que signifie "bibliothèque"?', 'Bookstore', 'Library', 'Bookshelf', 'Bookshop', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'French Language'), 'Accordez: "Les filles sont (content)..."', 'Content', 'Contents', 'Contente', 'Contentes', 'd', 'medium');

-- Computer Science questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'Computer Science'), 'What does CPU stand for?', 'Central Processing Unit', 'Computer Personal Unit', 'Central Program Unit', 'Core Processing Unit', 'a', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Computer Science'), 'Which is a programming language?', 'HTTP', 'Python', 'HTML', 'URL', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Computer Science'), 'What does RAM stand for?', 'Read Access Memory', 'Random Access Memory', 'Rapid Access Memory', 'Read Available Memory', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Computer Science'), 'Which data structure uses FIFO?', 'Stack', 'Queue', 'Tree', 'Graph', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Computer Science'), 'What is the time complexity of binary search?', 'O(n)', 'O(n²)', 'O(log n)', 'O(1)', 'c', 'hard'),
((SELECT id FROM public.subjects WHERE name = 'Computer Science'), 'Which protocol is used for web browsing?', 'FTP', 'SMTP', 'HTTP', 'SSH', 'c', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Computer Science'), 'What does SQL stand for?', 'Simple Query Language', 'Structured Query Language', 'Standard Query Logic', 'System Query Language', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Computer Science'), 'Which is NOT an operating system?', 'Linux', 'Windows', 'Oracle', 'macOS', 'c', 'easy');

-- Economics questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'Economics'), 'What does GDP stand for?', 'General Domestic Product', 'Gross Domestic Product', 'Global Domestic Product', 'Gross Direct Product', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Economics'), 'When demand decreases and supply stays constant, price tends to?', 'Rise', 'Fall', 'Stay the same', 'Double', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Economics'), 'What is inflation?', 'Decrease in prices', 'Increase in general price levels', 'Increase in production', 'Decrease in money supply', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Economics'), 'Which is a characteristic of a monopoly?', 'Many sellers', 'One seller', 'Perfect information', 'Free entry', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Economics'), 'What is opportunity cost?', 'Money spent', 'Value of the next best alternative', 'Total production cost', 'Advertising cost', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Economics'), 'Supply and demand intersect at the?', 'Equilibrium point', 'Maximum point', 'Minimum point', 'Break-even point', 'a', 'easy');

-- Geography questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'Geography'), 'What is the capital of Cameroon?', 'Douala', 'Bamenda', 'Yaoundé', 'Buea', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Geography'), 'Which is the largest continent?', 'Africa', 'Asia', 'Europe', 'North America', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Geography'), 'What is the longest river in the world?', 'Amazon', 'Nile', 'Congo', 'Mississippi', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Geography'), 'Which ocean is the largest?', 'Atlantic', 'Indian', 'Arctic', 'Pacific', 'd', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'Geography'), 'What causes earthquakes?', 'Rain', 'Tectonic plate movement', 'Wind erosion', 'Ocean currents', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'Geography'), 'Which country is NOT in Central Africa?', 'Cameroon', 'Gabon', 'Nigeria', 'Chad', 'c', 'medium');

-- History questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'History'), 'In which year did Cameroon gain independence?', '1960', '1961', '1962', '1972', 'a', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'History'), 'Who was the first President of Cameroon?', 'Paul Biya', 'Ahmadou Ahidjo', 'John Ngu Foncha', 'André-Marie Mbida', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'History'), 'World War II ended in which year?', '1943', '1944', '1945', '1946', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'History'), 'The Berlin Wall fell in which year?', '1987', '1989', '1991', '1993', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'History'), 'Which ancient civilization built the pyramids?', 'Romans', 'Greeks', 'Egyptians', 'Persians', 'c', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'History'), 'Who wrote the Communist Manifesto?', 'Lenin', 'Stalin', 'Marx and Engels', 'Mao', 'c', 'hard');

-- English Literature questions
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty) VALUES
((SELECT id FROM public.subjects WHERE name = 'English Literature'), 'Who wrote "Romeo and Juliet"?', 'Charles Dickens', 'William Shakespeare', 'Jane Austen', 'Mark Twain', 'b', 'easy'),
((SELECT id FROM public.subjects WHERE name = 'English Literature'), 'What is a sonnet?', 'A short story', 'A 14-line poem', 'A type of novel', 'A play', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'English Literature'), 'Who wrote "Things Fall Apart"?', 'Wole Soyinka', 'Chimamanda Adichie', 'Chinua Achebe', 'Ngugi wa Thiong''o', 'c', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'English Literature'), 'What is the main theme of "Animal Farm"?', 'Love', 'Corruption of power', 'Friendship', 'War heroes', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'English Literature'), 'Who wrote "A Tale of Two Cities"?', 'Shakespeare', 'Dickens', 'Hemingway', 'Tolkien', 'b', 'medium'),
((SELECT id FROM public.subjects WHERE name = 'English Literature'), 'What is dramatic irony?', 'When the audience knows more than characters', 'When characters lie', 'When the plot is funny', 'When the ending is sad', 'a', 'hard');

-- ============ STORAGE BUCKET FOR VERIFICATION DOCUMENTS ============
INSERT INTO storage.buckets (id, name, public)
VALUES ('verification-docs', 'verification-docs', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: users can upload/read their own documents
DROP POLICY IF EXISTS "verification_docs_upload_own" ON storage.objects;
CREATE POLICY "verification_docs_upload_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "verification_docs_read_own" ON storage.objects;
CREATE POLICY "verification_docs_read_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "verification_docs_delete_own" ON storage.objects;
CREATE POLICY "verification_docs_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Admin can read all verification documents
DROP POLICY IF EXISTS "verification_docs_admin_read" ON storage.objects;
CREATE POLICY "verification_docs_admin_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'verification-docs' AND public.is_admin());

-- ============ STORAGE BUCKET FOR PARENT IDS ============
INSERT INTO storage.buckets (id, name, public)
VALUES ('parent-docs', 'parent-docs', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "parent_docs_upload_own" ON storage.objects;
CREATE POLICY "parent_docs_upload_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'parent-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "parent_docs_read_own" ON storage.objects;
CREATE POLICY "parent_docs_read_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'parent-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "parent_docs_admin_read" ON storage.objects;
CREATE POLICY "parent_docs_admin_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'parent-docs' AND public.is_admin());

-- ============ ADD id_card_url TO profiles FOR PARENTS ============
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS id_card_url text;
