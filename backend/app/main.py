"""Starts the app: CORS, the router, the DB pool."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app import db
from app.api import router
from app.config import get_settings


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.pool.open()
    yield
    db.pool.close()


app = FastAPI(title="FactCheck API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[get_settings().web_origin],
    # A wildcard inside allow_origins is matched literally, so extensions need the regex.
    allow_origin_regex=r"^chrome-extension://[a-p]{32}$",
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)
# Uploads and overlay images. Names are random, so a link can't be guessed.
get_settings().storage_dir.mkdir(parents=True, exist_ok=True)
app.mount("/files", StaticFiles(directory=get_settings().storage_dir), name="files")
