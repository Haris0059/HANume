"""
Every endpoint in one place. Each one is short: read input, call engine/ or db.py, return a
model.

Auth:     POST /auth/register, POST /auth/login, GET /auth/me
Checks:   POST /api/checks, GET /api/checks, GET /api/checks/{id}
Reviews:  GET /api/reviews, POST /api/checks/{id}/review   (reviewers only)
Data:     GET /api/sources, GET /api/tips, POST /api/tips/{tip_id}/check
Billing:  GET /api/billing, POST /api/billing/plan       (demo upgrade, no payments)
"""
