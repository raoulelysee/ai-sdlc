"""FastAPI app. Run with `uvicorn --factory backend.app:create_app`."""

import os
import time
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from . import config
from .db import create_tables, make_engine
from .errors import install_error_handlers


def create_app(db_file: Path | None = None) -> FastAPI:
    path = Path(db_file) if db_file else config.db_path()
    is_new = not path.exists()
    engine = make_engine(path)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        create_tables(engine)
        if is_new:
            from .seed import seed_sample

            seed_sample(engine)
        yield
        engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.state.engine = engine
    install_error_handlers(app)

    @app.middleware("http")
    async def server_timing(request, call_next):
        started = time.perf_counter()
        response = await call_next(request)
        response.headers["Server-Timing"] = f"app;dur={(time.perf_counter() - started) * 1000:.1f}"
        return response

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    from .routers import activities, contacts, dashboard, deals, organizations, pipeline

    for module in (organizations, contacts, deals, pipeline, activities, dashboard):
        app.include_router(module.router, prefix="/api")

    if os.environ.get("ACCOUNTABLE_TEST") == "1":
        from .routers import testing

        app.include_router(testing.router, prefix="/api")

    return app
