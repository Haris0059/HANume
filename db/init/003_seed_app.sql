-- Plans and demo accounts for local development and the demo.
-- Plans follow docs/pricing.md on the nadza branch (D20, D21): still team assumptions.
-- Demo password for every account: demo1234  (local only, never use in production)

-- From docs/pricing.md (D20, D21): team assumptions, not market data. School has no check limit there yet.
INSERT INTO plans (plan_id, name, price_eur, billing_period, checks_limit, image_checks_limit, limit_period,
                   reviewer_seats, has_review_queue, sort_order, for_who, features) VALUES
    ('free', 'Free', 0, 'month', 10, 3, 'day', 0, false, 1,
     'Everyday users: try it out',
     ARRAY['No account needed', '10 checks a day', '3 image checks a day', 'Verdict + exact source sentence', 'Browser extension']),
    ('pro', 'Pro', 4.99, 'month', 300, NULL, 'month', 0, false, 2,
     'Everyday users who check often',
     ARRAY['300 checks a month', 'Image findings', 'History']),
    ('newsroom', 'Newsroom', 249.00, 'month', 3000, NULL, 'month', 5, true, 3,
     'Newsrooms and fact-check desks',
     ARRAY['3,000 checks a month', '5 seats', 'Review queue for editors', 'Reviewer role']),
    ('school', 'School', 390.00, 'year', NULL, NULL, 'month', NULL, true, 4,
     'Schools: one licence for all teachers',
     ARRAY['Yearly site licence', 'All teachers', 'Review queue for teachers', 'Teacher trial first']);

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
