/*
# Fix Storage Bucket Access + Add Missing Test Questions

## What this does
1. Makes verification-docs and parent-docs buckets public so uploaded document URLs are accessible by admins reviewing tutor applications.
2. Adds public read policies so getPublicUrl() works for verification documents.
3. Adds subject test questions for 9 subjects that currently have 0 questions (Civics, General Science, Religious Studies, Commerce, Accounting, Geology, Philosophy, Spanish, German).

## Storage Changes
- verification-docs bucket: set public = true
- parent-docs bucket: set public = true
- Added SELECT policy for public read on both buckets

## Data
- 45 new subject_questions rows across 9 subjects (5 questions each)
*/

-- ============ MAKE BUCKETS PUBLIC ============
UPDATE storage.buckets SET public = true WHERE id IN ('verification-docs', 'parent-docs');

-- ============ ADD PUBLIC READ POLICIES ============
DROP POLICY IF EXISTS "verification_docs_public_read" ON storage.objects;
CREATE POLICY "verification_docs_public_read" ON storage.objects FOR SELECT
  TO public USING (bucket_id = 'verification-docs');

DROP POLICY IF EXISTS "parent_docs_public_read" ON storage.objects;
CREATE POLICY "parent_docs_public_read" ON storage.objects FOR SELECT
  TO public USING (bucket_id = 'parent-docs');

-- ============ ADD MISSING SUBJECT QUESTIONS ============
-- Civics
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, is_active)
VALUES
('d3c6cb3d-e8cf-4eaa-b405-af8d4edd45b5', 'What is the supreme law of Cameroon?', 'The Constitution', 'The Penal Code', 'The Civil Code', 'The Magna Carta', 'a', 'easy', true),
('d3c6cb3d-e8cf-4eaa-b405-af8d4edd45b5', 'How many regions does Cameroon have?', '8', '10', '12', '14', 'b', 'easy', true),
('d3c6cb3d-e8cf-4eaa-b405-af8d4edd45b5', 'Who is the head of state in Cameroon?', 'The Prime Minister', 'The President', 'The Senate President', 'The Speaker', 'b', 'easy', true),
('d3c6cb3d-e8cf-4eaa-b405-af8d4edd45b5', 'What are the fundamental rights of citizens?', 'Rights to life, liberty, and property', 'Right to food only', 'Right to vote only', 'Right to travel only', 'a', 'medium', true),
('d3c6cb3d-e8cf-4eaa-b405-af8d4edd45b5', 'What is the role of the National Assembly?', 'To make laws', 'To enforce laws', 'To judge cases', 'To collect taxes', 'a', 'medium', true)
ON CONFLICT DO NOTHING;

-- General Science
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, is_active)
VALUES
('0ace64c0-7492-437e-85f2-18e3879af26e', 'What is the basic unit of life?', 'Atom', 'Molecule', 'Cell', 'Tissue', 'c', 'easy', true),
('0ace64c0-7492-437e-85f2-18e3879af26e', 'What gas do plants absorb during photosynthesis?', 'Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen', 'b', 'easy', true),
('0ace64c0-7492-437e-85f2-18e3879af26e', 'What is the powerhouse of the cell?', 'Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body', 'c', 'medium', true),
('0ace64c0-7492-437e-85f2-18e3879af26e', 'Which force keeps objects on the ground?', 'Magnetism', 'Gravity', 'Friction', 'Tension', 'b', 'easy', true),
('0ace64c0-7492-437e-85f2-18e3879af26e', 'What is the chemical symbol for water?', 'WO', 'H2O', 'CO2', 'O2', 'b', 'easy', true)
ON CONFLICT DO NOTHING;

-- Religious Studies
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, is_active)
VALUES
('50382519-89e5-4c5b-9a05-09485c83909a', 'How many books are in the Bible?', '50', '66', '73', '81', 'b', 'easy', true),
('50382519-89e5-4c5b-9a05-09485c83909a', 'What is the first book of the Quran?', 'Al-Baqarah', 'Al-Fatihah', 'Al-Imran', 'An-Nisa', 'b', 'easy', true),
('50382519-89e5-4c5b-9a05-09485c83909a', 'Who led the Israelites out of Egypt?', 'Abraham', 'Moses', 'David', 'Solomon', 'b', 'easy', true),
('50382519-89e5-4c5b-9a05-09485c83909a', 'What is the golden rule in Christianity?', 'Do unto others as you would have them do unto you', 'An eye for an eye', 'Love only your family', 'Pray five times daily', 'a', 'medium', true),
('50382519-89e5-4c5b-9a05-09485c83909a', 'In Islam, how many pillars are there?', '3', '4', '5', '6', 'c', 'easy', true)
ON CONFLICT DO NOTHING;

-- Commerce
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, is_active)
VALUES
('6eb00fb6-abc3-439f-bf54-e15473f25cb3', 'What does GDP stand for?', 'General Domestic Product', 'Gross Domestic Product', 'Global Development Plan', 'Gross Direct Profit', 'b', 'easy', true),
('6eb00fb6-abc3-439f-bf54-e15473f25cb3', 'What is a balance sheet?', 'A record of profits', 'A statement of assets and liabilities', 'A tax document', 'A sales report', 'b', 'medium', true),
('6eb00fb6-abc3-439f-bf54-e15473f25cb3', 'What is the purpose of marketing?', 'To produce goods', 'To promote and sell products', 'To hire employees', 'To manage finances', 'b', 'easy', true),
('6eb00fb6-abc3-439f-bf54-e15473f25cb3', 'What is an asset?', 'Something a business owes', 'Something a business owns that has value', 'A type of expense', 'A type of revenue', 'b', 'medium', true),
('6eb00fb6-abc3-439f-bf54-e15473f25cb3', 'What does supply and demand determine?', 'Weather', 'Price', 'Government', 'Technology', 'b', 'easy', true)
ON CONFLICT DO NOTHING;

-- Accounting
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, is_active)
VALUES
('f369f4f2-c3c6-4083-a4eb-18c190ed9824', 'What is the accounting equation?', 'Assets = Liabilities + Equity', 'Assets = Revenue - Expenses', 'Assets = Liabilities - Equity', 'Equity = Assets + Liabilities', 'a', 'easy', true),
('f369f4f2-c3c6-4083-a4eb-18c190ed9824', 'What is double-entry bookkeeping?', 'Recording each transaction twice', 'Recording debits and credits for each transaction', 'Keeping two books', 'Entering data twice a day', 'b', 'medium', true),
('f369f4f2-c3c6-4083-a4eb-18c190ed9824', 'What is a debit?', 'A decrease in assets', 'An increase in assets or expense', 'A type of loan', 'A refund', 'b', 'medium', true),
('f369f4f2-c3c6-4083-a4eb-18c190ed9824', 'What does the income statement show?', 'Assets and liabilities', 'Revenue and expenses', 'Cash flow', 'Owner equity', 'b', 'easy', true),
('f369f4f2-c3c6-4083-a4eb-18c190ed9824', 'What is depreciation?', 'Increase in asset value', 'Decrease in asset value over time', 'A type of tax', 'A type of profit', 'b', 'easy', true)
ON CONFLICT DO NOTHING;

-- Geology
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, is_active)
VALUES
('ce05e3d4-fde3-43d1-9d3a-9460ffc3bfee', 'What is the Earth''s outermost layer called?', 'Mantle', 'Crust', 'Core', 'Lithosphere', 'b', 'easy', true),
('ce05e3d4-fde3-43d1-9d3a-9460ffc3bfee', 'What type of rock is formed from cooled lava?', 'Sedimentary', 'Igneous', 'Metamorphic', 'Mineral', 'b', 'easy', true),
('ce05e3d4-fde3-43d1-9d3a-9460ffc3bfee', 'What causes earthquakes?', 'Wind erosion', 'Tectonic plate movement', 'Ocean currents', 'Volcanic ash', 'b', 'medium', true),
('ce05e3d4-fde3-43d1-9d3a-9460ffc3bfee', 'What is the most abundant mineral in the Earth''s crust?', 'Quartz', 'Feldspar', 'Mica', 'Calcite', 'b', 'hard', true),
('ce05e3d4-fde3-43d1-9d3a-9460ffc3bfee', 'How old is the Earth estimated to be?', '2 billion years', '4.5 billion years', '10 billion years', '500 million years', 'b', 'medium', true)
ON CONFLICT DO NOTHING;

-- Philosophy
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, is_active)
VALUES
('1d85bdb9-ade9-47a3-a851-417703730b44', 'Who is considered the father of philosophy?', 'Plato', 'Socrates', 'Aristotle', 'Pythagoras', 'b', 'easy', true),
('1d85bdb9-ade9-47a3-a851-417703730b44', 'What does "cogito ergo sum" mean?', 'I think therefore I am', 'I know therefore I am', 'I feel therefore I am', 'I act therefore I am', 'a', 'medium', true),
('1d85bdb9-ade9-47a3-a851-417703730b44', 'What is ethics primarily concerned with?', 'The nature of reality', 'Right and wrong conduct', 'The origin of language', 'The structure of the universe', 'b', 'easy', true),
('1d85bdb9-ade9-47a3-a851-417703730b44', 'Who wrote "The Republic"?', 'Aristotle', 'Plato', 'Socrates', 'Homer', 'b', 'medium', true),
('1d85bdb9-ade9-47a3-a851-417703730b44', 'What is empiricism?', 'Knowledge comes from reason alone', 'Knowledge comes from sensory experience', 'Knowledge is innate', 'Knowledge is impossible', 'b', 'medium', true)
ON CONFLICT DO NOTHING;

-- Spanish
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, is_active)
VALUES
('8548cb26-5bb3-43d2-80fd-8a9b14503b92', 'What is "hello" in Spanish?', 'Hola', 'Adiós', 'Gracias', 'Por favor', 'a', 'easy', true),
('8548cb26-5bb3-43d2-80fd-8a9b14503b92', 'How do you say "thank you" in Spanish?', 'De nada', 'Gracias', 'Por favor', 'Lo siento', 'b', 'easy', true),
('8548cb26-5bb3-43d2-80fd-8a9b14503b92', 'What is the Spanish word for "book"?', 'Libro', 'Pluma', 'Mesa', 'Silla', 'a', 'easy', true),
('8548cb26-5bb3-43d2-80fd-8a9b14503b92', 'Which verb means "to be" in Spanish (permanent)?', 'Estar', 'Ser', 'Tener', 'Haber', 'b', 'medium', true),
('8548cb26-5bb3-43d2-80fd-8a9b14503b92', 'How do you conjugate "hablar" for "yo"?', 'Hablas', 'Hablo', 'Habla', 'Hablamos', 'b', 'medium', true)
ON CONFLICT DO NOTHING;

-- German
INSERT INTO public.subject_questions (subject_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, is_active)
VALUES
('935e0770-6a50-40c0-9554-c80012fc1ff0', 'What is "hello" in German?', 'Hallo', 'Tschüss', 'Danke', 'Bitte', 'a', 'easy', true),
('935e0770-6a50-40c0-9554-c80012fc1ff0', 'How do you say "thank you" in German?', 'Bitte', 'Danke', 'Tschüss', 'Entschuldigung', 'b', 'easy', true),
('935e0770-6a50-40c0-9554-c80012fc1ff0', 'What is the German word for "book"?', 'Buch', 'Stift', 'Tisch', 'Stuhl', 'a', 'easy', true),
('935e0770-6a50-40c0-9554-c80012fc1ff0', 'Which article is used with masculine nouns in the nominative case?', 'Die', 'Das', 'Der', 'Den', 'c', 'medium', true),
('935e0770-6a50-40c0-9554-c80012fc1ff0', 'How do you say "good morning" in German?', 'Guten Abend', 'Guten Morgen', 'Gute Nacht', 'Guten Tag', 'b', 'easy', true)
ON CONFLICT DO NOTHING;
