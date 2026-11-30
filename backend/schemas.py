"""Request models with the R2 checks. Every check raises the message the form shows."""

import re
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from typing import Any

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

from .db import STAGES, STATUSES
from .errors import FIELD_MESSAGES

WEBSITE_RE = re.compile(r"^(https?://)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(:\d+)?(/\S*)?$", re.IGNORECASE)
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

# Largest id the API accepts: safe as a JavaScript number and as a SQLite integer.
MAX_ID = 2**53 - 1
# Largest deal value, in dollars (frontend/src/schemas/index.ts has the same limit).
MAX_VALUE = 1_000_000_000_000
VALUE_TOO_LARGE = "Value must be at most $1,000,000,000,000"


def _msg(field: str) -> ValueError:
    return ValueError(FIELD_MESSAGES[field])


def _blank(value: Any) -> bool:
    return value is None or (isinstance(value, str) and not value.strip())


def clean_text(value: Any) -> str | None:
    if isinstance(value, str):
        return value.strip() or None
    if value is None:
        return None
    raise ValueError("Enter text")


def check_name(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise _msg("name")
    return value.strip()


def check_website(value: Any) -> str | None:
    if _blank(value):
        return None
    if not isinstance(value, str) or not WEBSITE_RE.match(value.strip()):
        raise _msg("website")
    return value.strip()


def check_email(value: Any) -> str | None:
    if _blank(value):
        return None
    if not isinstance(value, str) or not EMAIL_RE.match(value.strip()):
        raise _msg("email")
    return value.strip()


def check_value_cents(value: Any) -> int:
    """Dollars in, integer cents out."""
    if _blank(value):
        return 0
    if isinstance(value, bool):
        raise _msg("value")
    try:
        amount = Decimal(str(value).strip())
    except InvalidOperation:
        raise _msg("value") from None
    if not amount.is_finite() or amount < 0:
        raise _msg("value")
    if amount > MAX_VALUE:
        raise ValueError(VALUE_TOO_LARGE)
    return int((amount * 100).quantize(Decimal(1)))


def check_probability(value: Any) -> int | None:
    if _blank(value):
        return None
    if isinstance(value, bool):
        raise _msg("probability")
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise _msg("probability") from None
    if not 0 <= number <= 100 or number != int(number):
        raise _msg("probability")
    return int(number)


def check_stage(value: Any) -> str:
    if value not in STAGES:
        raise _msg("stage")
    return value


def check_status(value: Any) -> str:
    if value not in STATUSES:
        raise _msg("status")
    return value


def check_id(field: str, value: Any, required: bool) -> int | None:
    if _blank(value):
        if required:
            raise _msg(field)
        return None
    if isinstance(value, bool):
        raise _msg(field)
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise _msg(field) from None
    if number <= 0 or number > MAX_ID:
        raise _msg(field)
    return number


def check_date(field: str, value: Any) -> date | None:
    if _blank(value):
        return None
    if isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value))
    except ValueError:
        raise _msg(field) from None


def check_activity_type(value: Any) -> str:
    if value == "stage_change":
        raise ValueError("This type is added automatically")
    if value not in ("note", "call", "email"):
        raise _msg("type")
    return value


def check_description(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise _msg("description")
    return value.strip()


def check_datetime(value: Any) -> datetime | None:
    if _blank(value):
        return None
    if isinstance(value, datetime):
        return value.replace(tzinfo=None, microsecond=0)
    try:
        return datetime.fromisoformat(str(value)).replace(tzinfo=None, microsecond=0)
    except ValueError:
        raise _msg("occurred_at") from None


def check_done(value: Any) -> bool:
    if not isinstance(value, bool):
        raise _msg("done")
    return value


class _In(BaseModel):
    model_config = ConfigDict(extra="ignore")

    def sent(self) -> dict[str, Any]:
        """Only the fields the request actually contained."""
        return {k: getattr(self, k) for k in self.model_fields_set}


def _v(*fields: str):
    """Shorthand for a 'before' validator."""

    def wrap(fn):
        return field_validator(*fields, mode="before")(lambda cls, v: fn(v))

    return wrap


# Organizations ----------------------------------------------------------------


class OrganizationCreate(_In):
    name: Any = None
    website: Any = None
    industry: Any = None
    notes: Any = None

    _name = _v("name")(check_name)
    _website = _v("website")(check_website)
    _text = _v("industry", "notes")(clean_text)

    @model_validator(mode="before")
    @classmethod
    def _require(cls, data):
        if isinstance(data, dict) and "name" not in data:
            data = {**data, "name": None}
        return data


class OrganizationUpdate(OrganizationCreate):
    @model_validator(mode="before")
    @classmethod
    def _require(cls, data):
        return data


# Contacts ---------------------------------------------------------------------


class ContactCreate(_In):
    name: Any = None
    email: Any = None
    phone: Any = None
    job_title: Any = None
    organization_id: Any = None
    status: Any = "lead"

    _name = _v("name")(check_name)
    _email = _v("email")(check_email)
    _text = _v("phone", "job_title")(clean_text)
    _org = _v("organization_id")(lambda v: check_id("organization_id", v, False))
    _status = _v("status")(check_status)

    @model_validator(mode="before")
    @classmethod
    def _require(cls, data):
        if isinstance(data, dict) and "name" not in data:
            data = {**data, "name": None}
        return data


class ContactUpdate(ContactCreate):
    @model_validator(mode="before")
    @classmethod
    def _require(cls, data):
        return data


# Deals ------------------------------------------------------------------------


class DealCreate(_In):
    name: Any = None
    organization_id: Any = None
    contact_id: Any = None
    stage: Any = "new"
    value: Any = 0  # integer cents once checked
    probability: Any = None
    close_date: Any = None

    _name = _v("name")(check_name)
    _org = _v("organization_id")(lambda v: check_id("organization_id", v, True))
    _contact = _v("contact_id")(lambda v: check_id("contact_id", v, False))
    _stage = _v("stage")(check_stage)
    _value = _v("value")(check_value_cents)
    _prob = _v("probability")(check_probability)
    _close = _v("close_date")(lambda v: check_date("close_date", v))

    @model_validator(mode="before")
    @classmethod
    def _require(cls, data):
        if isinstance(data, dict):
            data = {"name": None, "organization_id": None, **data}
        return data


class DealUpdate(DealCreate):
    @model_validator(mode="before")
    @classmethod
    def _require(cls, data):
        return data


class DealMove(_In):
    stage: Any = None
    before_id: int | None = None
    after_id: int | None = None

    _stage = _v("stage")(check_stage)

    @model_validator(mode="before")
    @classmethod
    def _require(cls, data):
        if isinstance(data, dict) and "stage" not in data:
            data = {**data, "stage": None}
        return data


# Activities -------------------------------------------------------------------


class ActivityCreate(_In):
    type: Any = None
    contact_id: Any = None
    deal_id: Any = None
    description: Any = None
    occurred_at: Any = None
    follow_up_date: Any = None
    done: Any = False

    _type = _v("type")(check_activity_type)
    _contact = _v("contact_id")(lambda v: check_id("contact_id", v, False))
    _deal = _v("deal_id")(lambda v: check_id("deal_id", v, False))
    _desc = _v("description")(check_description)
    _when = _v("occurred_at")(check_datetime)
    _follow = _v("follow_up_date")(lambda v: check_date("follow_up_date", v))
    _done = _v("done")(check_done)

    @model_validator(mode="before")
    @classmethod
    def _require(cls, data):
        if isinstance(data, dict):
            data = {"type": None, "description": None, **data}
        return data

    @model_validator(mode="after")
    def _linked(self):
        if self.contact_id is None and self.deal_id is None:
            raise ValueError("Link it to a contact or a deal")
        return self


class ActivityUpdate(_In):
    type: Any = None
    contact_id: Any = None
    deal_id: Any = None
    description: Any = None
    occurred_at: Any = None
    follow_up_date: Any = None
    done: Any = None

    _type = _v("type")(check_activity_type)
    _contact = _v("contact_id")(lambda v: check_id("contact_id", v, False))
    _deal = _v("deal_id")(lambda v: check_id("deal_id", v, False))
    _desc = _v("description")(check_description)
    _when = _v("occurred_at")(check_datetime)
    _follow = _v("follow_up_date")(lambda v: check_date("follow_up_date", v))
    _done = _v("done")(check_done)
