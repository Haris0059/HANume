-- Plans and demo accounts for local development and the demo.
-- Plans follow docs/business-plan.md and docs/pricing.md (D44, D45): still team assumptions.
-- Demo password for every account: demo1234  (local only, never use in production)

-- Same list as frontend/src/shared/plans.ts. Newsroom's 3,000 checks a month is from D43 (to confirm).
INSERT INTO plans (plan_id, name, price_eur, billing_period, checks_limit, image_checks_limit, limit_period,
                   reviewer_seats, has_review_queue, sort_order, for_who, features) VALUES
    ('free', 'Free', 0, 'month', 10, 3, 'day', 0, false, 1,
     'Everyday users: try it out',
     ARRAY['No account needed', '10 checks a day', '3 image checks a day', 'Verdict + exact source sentence', 'Browser extension']),
    ('pro', 'Pro', 4.99, 'month', 300, NULL, 'month', 0, false, 2,
     'Everyday users who check often',
     ARRAY['300 checks a month', 'Image findings', 'History']),
    ('newsroom', 'Newsroom', 249.00, 'month', 3000, NULL, 'month', 10, true, 3,
     'Newsrooms up to 10 people',
     ARRAY['Up to 10 seats', '3,000 checks a month', 'Shared review queue', 'Reviewer role']),
    -- Per seat, 11+ seats, yearly contract; sold by invoice, so the app can't switch to it.
    ('enterprise', 'Enterprise', 29.00, 'month', NULL, NULL, 'month', NULL, true, 4,
     'Newsrooms and media groups with 11+ people',
     ARRAY['Everything in Newsroom', 'Single sign-on', 'Your own source library', 'Priority support']),
    -- Shown as "Education" (schools and universities); the id stays "school". Sold by invoice.
    ('school', 'Education', 499.00, 'year', NULL, NULL, 'month', NULL, true, 5,
     'Schools and universities',
     ARRAY['Per school or university faculty', 'All teachers and staff', 'Review queue', 'Teacher trial first']);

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
