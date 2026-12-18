-- Plans and demo accounts for local development and the demo.
-- Prices are placeholders until the business plan sets them (Nadza).
-- Demo password for every account: demo1234  (local only, never use in production)

INSERT INTO plans (plan_id, name, price_eur_month, checks_per_month, reviewer_seats, has_review_queue) VALUES
    ('free',     'Free',     0,      20,   0,  false),
    ('school',   'School',   29.00,  1000, 3,  true),
    ('newsroom', 'Newsroom', 149.00, NULL, 10, true);

INSERT INTO organizations (name, kind, plan_id) VALUES
    ('The Varnholt Courier',     'newsroom',   'newsroom'),
    ('Varnholt Secondary School', 'school',    'school'),
    ('Individual users',         'individual', 'free');

-- crypt(..., gen_salt('bf')) produces a standard bcrypt hash that Python's bcrypt can verify.
INSERT INTO users (org_id, email, password_hash, display_name, role)
SELECT o.id, u.email, crypt('demo1234', gen_salt('bf', 10)), u.display_name, u.role
FROM (VALUES
    ('The Varnholt Courier',      'mina@courier.example',    'Mina (social media editor)', 'reviewer'),
    ('The Varnholt Courier',      'reporter@courier.example', 'Courier reporter',          'user'),
    ('Varnholt Secondary School', 'teacher@school.example',  'Teacher',                    'reviewer'),
    ('Individual users',          'reader@example.example',  'Reader',                     'user'),
    ('The Varnholt Courier',      'admin@factcheck.example', 'FactCheck admin',            'admin')
) AS u(org_name, email, display_name, role)
JOIN organizations o ON o.name = u.org_name;
