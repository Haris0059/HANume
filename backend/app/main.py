"""
Starts the app: creates FastAPI, adds CORS (web app + Chrome extension), includes the router
from api.py, opens the DB pool.

CORS: allow_origins=["http://localhost:5173"] + allow_origin_regex for chrome-extension://<id>.
Not "chrome-extension://*" in allow_origins: it is matched literally (see docs/backend-plan.md).
"""
