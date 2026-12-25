"""The app: its startup, the host names it answers to and the shape of its errors."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse

from app.crm import activities, contacts, dashboard, deals, organizations
from app.db import database_path, open_database
from app.errors import FieldError, NotFound

ALLOWED_HOSTS = ["127.0.0.1", "localhost"]


def error_response(status: int, message: str, errors: dict | None = None) -> JSONResponse:
    return JSONResponse({"message": message, "errors": errors or {}}, status_code=status)


def on_invalid_input(_request: Request, error: RequestValidationError):
    # An id in the address that isn't a number, so there can be no such record.
    if any(problem["loc"][0] == "path" for problem in error.errors()):
        return error_response(404, "This record doesn't exist.")
    errors = {}
    for problem in error.errors():
        field = str(problem["loc"][-1])
        errors.setdefault(field, problem["msg"].removeprefix("Value error, "))
    return error_response(422, "Please check the highlighted fields.", errors)


def on_field_error(_request: Request, error: FieldError):
    return error_response(422, "Please check the highlighted fields.", error.errors)


def on_not_found(_request: Request, error: NotFound):
    return error_response(404, str(error))


def create_app(path: Path | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.engine = open_database(path or database_path())
        yield
        app.state.engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=ALLOWED_HOSTS)
    app.add_exception_handler(RequestValidationError, on_invalid_input)
    app.add_exception_handler(FieldError, on_field_error)
    app.add_exception_handler(NotFound, on_not_found)
    for area in (organizations, contacts, deals, activities, dashboard):
        app.include_router(area.router, prefix="/api")
    return app


app = create_app()
