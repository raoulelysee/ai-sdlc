"""Errors in the shapes the frontend expects.

Validation problems come back as 422 with `{field: message}`; other errors as `{"detail": message}`.
"""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

FIELD_MESSAGES = {
    "name": "Name is required",
    "website": "Enter a web address, like acme.com",
    "email": "Enter an email, like dana@example.com",
    "value": "Value must be 0 or more",
    "probability": "Probability must be from 0 to 100",
    "stage": "Choose a stage",
    "organization_id": "Choose an organization",
    "contact_id": "Choose a contact",
    "deal_id": "Choose a deal",
    "status": "Choose a status",
    "description": "Description is required",
    "type": "Choose a type",
    "close_date": "Enter a date, like 2026-11-18",
    "follow_up_date": "Enter a date, like 2026-11-18",
    "occurred_at": "Enter a date and time",
    "done": "Choose yes or no",
}


class FieldErrors(Exception):
    def __init__(self, errors: dict[str, str]):
        self.errors = errors


class ApiError(Exception):
    def __init__(self, status: int, detail: str):
        self.status = status
        self.detail = detail


def not_found(what: str = "Record") -> ApiError:
    return ApiError(404, f"{what} not found")


def _field_message(err: dict) -> tuple[str, str]:
    loc = [str(part) for part in err.get("loc", ()) if part != "body"]
    field = loc[-1] if loc else "body"
    if err.get("type") == "value_error":
        ctx_error = err.get("ctx", {}).get("error")
        if ctx_error is not None:
            message = str(ctx_error)
            # Model-level checks (no field) report under "link".
            return (field if loc else "link"), message
    if field == "body":
        return field, "Send the record as JSON"
    if err.get("type") == "missing" and field in FIELD_MESSAGES:
        return field, FIELD_MESSAGES[field]
    return field, FIELD_MESSAGES.get(field, "Check this field")


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def _validation(_request: Request, exc: RequestValidationError):
        # A record id in the path that can't exist (text, 0, too large) is a missing record, not a form problem.
        if any(err.get("loc", ())[:1] == ("path",) for err in exc.errors()):
            return JSONResponse(status_code=404, content={"detail": "Record not found"})
        errors: dict[str, str] = {}
        for err in exc.errors():
            field, message = _field_message(err)
            errors.setdefault(field, message)
        return JSONResponse(status_code=422, content=errors)

    @app.exception_handler(FieldErrors)
    async def _fields(_request: Request, exc: FieldErrors):
        return JSONResponse(status_code=422, content=exc.errors)

    @app.exception_handler(ApiError)
    async def _api(_request: Request, exc: ApiError):
        return JSONResponse(status_code=exc.status, content={"detail": exc.detail})
