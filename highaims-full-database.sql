-- =========================================================
-- High AIMS Training Center: COMPLETE DATABASE (single file)
--
-- ⚠ This DELETES the existing tables (admins, students,
--   enquiries, posts) and all their data, then creates
--   everything again from scratch.
--
-- phpMyAdmin:
--   1. Select your database (e.g. `highaims`) on the left
--   2. Open the "Import" tab, choose this file, click "Import"/"Go"
--
-- After import:
--   Admin login → username: admin   password: Admin@12345
--   (you will be asked to change the password on first login)
--
-- Includes SAMPLE data (12 passed-student images, 6 enquiries,
-- 3 blog posts). Delete them in the admin panel before going live.
-- =========================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS enquiries;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS admins;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------
-- TABLES + DEFAULT ADMIN
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(40) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Passed students: each entry is one image (e.g. a result / congratulations poster).
-- name, course etc. are optional extras.
CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) DEFAULT NULL,
  course VARCHAR(60) DEFAULT NULL,
  centre VARCHAR(40) DEFAULT NULL,
  passed_on DATE DEFAULT NULL,
  photo VARCHAR(300) DEFAULT NULL,
  quote VARCHAR(300) DEFAULT NULL,
  show_home TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_students_home (show_home, passed_on),
  INDEX idx_students_course (course)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enquiries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source ENUM('hero','contact') NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(160) DEFAULT NULL,
  course VARCHAR(60) DEFAULT NULL,
  centre VARCHAR(40) DEFAULT NULL,
  mode VARCHAR(20) DEFAULT NULL,
  message TEXT DEFAULT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  ip VARCHAR(45) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_enq_created (created_at),
  INDEX idx_enq_read (is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS posts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  excerpt VARCHAR(400) DEFAULT NULL,
  content MEDIUMTEXT NOT NULL,
  cover VARCHAR(300) DEFAULT NULL,
  status ENUM('draft','published') NOT NULL DEFAULT 'draft',
  published_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_posts_status (status, published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default admin (password: Admin@12345). Change it after first login.
INSERT IGNORE INTO admins (username, password_hash, must_change_password)
VALUES ('admin', '$2b$10$m/tBk/bjTJChAoUMa/7ayugky7edWnhKH7KLCJA3EGQqRB3xNEb26', 1);

-- ---------------------------------------------------------
-- SAMPLE DATA (delete before going live)
-- ---------------------------------------------------------
INSERT INTO students (photo, show_home, created_at) VALUES
('https://images.unsplash.com/photo-1589386417686-0d34b5903d23?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 0 DAY),
('https://images.unsplash.com/photo-1557862921-37829c790f19?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 1 DAY),
('https://images.unsplash.com/photo-1584554376766-ac0f2c65e949?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 2 DAY),
('https://images.unsplash.com/photo-1531339413195-cc6c17163974?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 3 DAY),
('https://images.unsplash.com/photo-1649433658557-54cf58577c68?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 4 DAY),
('https://images.unsplash.com/photo-1640531005390-38bd92755d6a?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 5 DAY),
('https://images.unsplash.com/photo-1596604820148-da737958af16?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 6 DAY),
('https://images.unsplash.com/photo-1623510848605-3cf32d03059e?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 7 DAY),
('https://images.unsplash.com/photo-1712425718137-491250cfde88?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 8 DAY),
('https://images.unsplash.com/photo-1596633816484-10da10b748e4?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 9 DAY),
('https://images.unsplash.com/photo-1729157661483-ed21901ed892?auto=format&fit=crop&w=900&h=1100&q=75', 1, NOW() - INTERVAL 10 DAY),
('https://images.unsplash.com/photo-1779281128550-8cc634361a17?auto=format&fit=crop&w=900&h=1100&q=75', 0, NOW() - INTERVAL 11 DAY);

INSERT INTO enquiries (source, name, phone, email, course, centre, mode, message, is_read, created_at) VALUES
('hero',    'Amit Kumar',   '9876543210',      NULL,                    'preparing-meo-class-2',   'Mumbai',  NULL,        NULL, 0, NOW() - INTERVAL 2 HOUR),
('contact', 'Priya Das',    '+91 98765 11111', 'priya@example.com',     'eto-coaching-classes',    'Kolkata', 'Online',    'Please share the next batch dates for January.', 0, NOW() - INTERVAL 5 HOUR),
('hero',    'Rajesh Menon', '9811122233',      NULL,                    'preparing-meo-class-1',   'Kochi',   NULL,        NULL, 0, NOW() - INTERVAL 1 DAY),
('contact', 'Imran Shaikh', '9922334455',      'imran@example.com',     'preparing-meo-class-4',   'Mumbai',  'In person', 'Is accommodation available near the centre?', 1, NOW() - INTERVAL 2 DAY),
('contact', 'Gaurav Patil', '9898989898',      'gaurav@example.com',    'uk-preparatory-coaching', NULL,      'Online',    'I am sailing till March. Can I join online classes from the ship?', 1, NOW() - INTERVAL 3 DAY),
('hero',    'Sunil Rao',    '9765432109',      NULL,                    'preparing-meo-class-2',   'Chennai', NULL,        NULL, 1, NOW() - INTERVAL 4 DAY);

INSERT IGNORE INTO posts (title, slug, excerpt, content, cover, status, published_at) VALUES
('5 habits that help candidates clear their CoC orals',
 'sample-5-habits-clear-coc-orals',
 'The oral exam tests how you think on your feet. These five habits make the difference on the day.',
 '## Why the oral feels different\n\nThe written papers test what you know. The oral tests whether you can **explain it clearly under pressure**, the way you would to a superintendent or a surveyor on board.\n\n## 1. Explain, don''t recite\n\nPractise answering out loud. If you can explain a system in simple words, you understand it.\n\n## 2. Draw while you talk\n\nA quick sketch of a system often says more than a long answer. Practise drawing the common ones from memory.\n\n## 3. Connect theory to the ship\n\nWhenever you study a topic, ask yourself: *where have I seen this on board, and what went wrong?*\n\n## 4. Take mock orals seriously\n\n- Sit them in uniform-level seriousness\n- Ask for honest feedback\n- Repeat the topics you stumbled on\n\n## 5. Say \"I don''t know\" honestly\n\nGuessing confidently is worse than admitting a gap and explaining how you would find the answer.\n\nWant to practise with surveyors? [Talk to our team](/contact).',
 'https://images.unsplash.com/photo-1758270704602-9d4103704ad4?auto=format&fit=crop&w=1600&q=75',
 'published', NOW() - INTERVAL 3 DAY),

('Studying for your CoC while you are still sailing',
 'sample-studying-for-coc-while-sailing',
 'Long contracts don''t have to stop your preparation. A simple routine on board can cover a surprising amount of the syllabus.',
 '## Use the time you already have\n\nWatchkeeping schedules are predictable, which makes them good for a study routine. Even **45 minutes a day** adds up over a contract.\n\n## A simple weekly plan\n\n- Pick one function per week\n- Read the theory, then find the equipment on board\n- Write a one-page summary in your own words\n- End the week with 10 practice questions\n\n## Learn from your own ship\n\nYour vessel is the best textbook you have. Trace systems, read manuals and ask the senior engineers about real breakdowns.\n\n## Join live classes from home\n\nWhen you sign off, our live online classes let you continue without travelling. [See our courses](/courses).',
 'https://images.unsplash.com/photo-1573014089159-8ee711dc5a8e?auto=format&fit=crop&w=1600&q=75',
 'published', NOW() - INTERVAL 10 DAY),

('Online or in-person coaching: which suits you?',
 'sample-online-or-in-person-coaching',
 'Both formats cover the same syllabus with the same faculty. The right choice depends on where you are and how you learn best.',
 '## In-person classes\n\nBest if you can be at the centre for the full batch. You get **face-to-face time with faculty**, group discussion and the focus that comes from a classroom.\n\n## Live online classes\n\nBest if you are at home in another city or between contracts. Classes are **live with two-way interaction**, so you can still ask questions as you go.\n\n## What stays the same\n\n- The same chief engineers and surveyors teach both\n- Mock tests and mock orals are included\n- Documentation guidance is part of every programme\n\nNot sure? [Ask us](/contact) and we''ll help you decide.',
 'https://images.unsplash.com/photo-1758270703813-2ecf235a6462?auto=format&fit=crop&w=1600&q=75',
 'published', NOW() - INTERVAL 18 DAY);
