"""Experiences (trips and everyday moments, with photos), movies & shows, and books."""
import uuid
from collections import Counter

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field
from sqlalchemy import select

from .. import analytics as A
from .. import schemas as S
from ..access import get_owned, visible
from ..crud import crud_router
from ..deps import Ctx, get_ctx
from ..models import Attachment, Book, Experience, Movie
from .journal import remove_attachment

ExperienceOut = S.read(S.ExperienceIn, "ExperienceOut")
MovieOut = S.read(S.MovieIn, "MovieOut")
BookOut = S.read(S.BookIn, "BookOut")

router = APIRouter(tags=["leisure"])


class BookProgressIn(S.Base):
    pages_read: int = Field(ge=0, le=20000)


@router.post("/books/{book_id}/progress", response_model=BookOut, summary="Update pages read (finishes the book at the last page)")
def book_progress(book_id: uuid.UUID, payload: BookProgressIn, ctx: Ctx = Depends(get_ctx)):
    b = get_owned(Book, book_id, ctx, write=True)
    pages = payload.pages_read if not b.pages_total else min(payload.pages_read, b.pages_total)
    b.pages_read = pages
    today = A.today(ctx)
    if pages > 0 and b.status == "want":
        b.status = "reading"
    if b.status == "reading" and not b.started_on:
        b.started_on = today
    if b.pages_total and pages >= b.pages_total and b.status != "finished":
        b.status = "finished"
        b.finished_on = b.finished_on or today
    ctx.db.commit()
    return b


@router.get("/leisure/summary", summary="Counts for experiences, movies and books this year")
def summary(ctx: Ctx = Depends(get_ctx)):
    today = A.today(ctx)
    year_start = today.replace(month=1, day=1)
    exps = ctx.db.scalars(select(Experience).where(visible(Experience, ctx))).all()
    movies = ctx.db.scalars(select(Movie).where(visible(Movie, ctx))).all()
    books = ctx.db.scalars(select(Book).where(visible(Book, ctx))).all()
    photos = ctx.db.scalars(select(Attachment.id).where(visible(Attachment, ctx), Attachment.entity_type == "experience")).all()
    places = {e.place.strip().lower() for e in exps if e.place.strip()}
    countries = {e.country.strip().lower() for e in exps if e.country.strip()}
    watched_year = [m for m in movies if m.status == "watched" and m.watched_on and m.watched_on >= year_start]
    finished_year = [b for b in books if b.status == "finished" and b.finished_on and b.finished_on >= year_start]
    genres = Counter(g.strip() for m in movies if m.status == "watched" for g in (m.genre or "").split(",") if g.strip())
    return {
        "year": today.year,
        "experiences": {
            "total": len(exps),
            "this_year": sum(1 for e in exps if e.happened_on >= year_start),
            "trips": sum(1 for e in exps if e.kind == "trip"),
            "places": len(places),
            "countries": len(countries),
            "photos": len(photos),
        },
        "movies": {
            "watched_this_year": len(watched_year),
            "watching": sum(1 for m in movies if m.status == "watching"),
            "watchlist": sum(1 for m in movies if m.status == "watchlist"),
            "top_genres": [g for g, _ in genres.most_common(3)],
        },
        "books": {
            "finished_this_year": len(finished_year),
            "reading": [{"id": str(b.id), "title": b.title, "author": b.author, "pages_read": b.pages_read, "pages_total": b.pages_total} for b in books if b.status == "reading"],
            "want": sum(1 for b in books if b.status == "want"),
            "pages_this_year": sum(b.pages_total or 0 for b in finished_year),
        },
    }


def _check_cover(obj, ctx: Ctx, data: dict) -> None:
    cover = data.get("cover_id")
    if cover is not None:
        att = ctx.db.get(Attachment, cover)
        if att is None or att.workspace_id != ctx.workspace_id or att.entity_type != "experience" or (obj.id and att.entity_id != obj.id):
            raise HTTPException(422, "cover_id must be one of this experience's photos")


experiences = crud_router(
    Experience, S.ExperienceIn, S.partial(S.ExperienceIn, "ExperiencePatch"), ExperienceOut, prefix="/experiences", tag="experiences",
    filters=("kind", "favorite"), date_field="happened_on", search_fields=("title", "place", "country", "story", "companions"),
    order_by=(Experience.happened_on.desc(), Experience.created_at.desc()), before_save=_check_cover,
)


# Deleting an experience also removes its photos (registered before the generic delete route so it wins).
@router.delete("/experiences/{item_id}", status_code=204, include_in_schema=False)
def delete_experience(item_id: uuid.UUID, ctx: Ctx = Depends(get_ctx)):
    obj = get_owned(Experience, item_id, ctx, write=True)
    for att in ctx.db.scalars(select(Attachment).where(Attachment.workspace_id == ctx.workspace_id, Attachment.entity_type == "experience", Attachment.entity_id == obj.id)).all():
        remove_attachment(att, ctx)
    ctx.db.delete(obj)
    ctx.db.commit()


routers = [
    router,
    experiences,
    crud_router(Movie, S.MovieIn, S.partial(S.MovieIn, "MoviePatch"), MovieOut, prefix="/movies", tag="movies",
                filters=("status", "kind", "favorite"), search_fields=("title", "genre", "language", "platform", "notes"),
                order_by=(Movie.updated_at.desc(),)),
    crud_router(Book, S.BookIn, S.partial(S.BookIn, "BookPatch"), BookOut, prefix="/books", tag="books",
                filters=("status", "format", "favorite"), search_fields=("title", "author", "genre", "notes"),
                order_by=(Book.updated_at.desc(),)),
]
