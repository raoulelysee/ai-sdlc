"""Reset endpoint for the end-to-end tests. Mounted only when ACCOUNTABLE_TEST=1."""

from typing import Literal

from fastapi import APIRouter, Depends
from sqlalchemy.engine import Engine

from ..seed import LARGE, clear, seed_sample
from . import engine_of

router = APIRouter(tags=["testing"])


@router.post("/__test__/reset")
def reset(book: Literal["sample", "mini", "empty", "large"] = "sample", engine: Engine = Depends(engine_of)):
    clear(engine)
    if book == "sample":
        seed_sample(engine)
    elif book == "large":
        seed_sample(engine, scale=LARGE)
    elif book == "mini":
        from ..tests.mini_book import load_mini
        load_mini(engine)
    return {"book": book}
