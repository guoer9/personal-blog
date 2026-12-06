from slugify import slugify
from sqlalchemy import func, select, union_all
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.notion_library import NotionDocument
from app.models.post import Post


async def lock_article_slugs(db: AsyncSession) -> None:
    if db.get_bind().dialect.name == "postgresql":
        await db.execute(select(func.pg_advisory_xact_lock(0x47554F45, 1)))


async def allocate_article_slug(
    db: AsyncSession, title: str, *, fallback: str = "post",
    preferred: str | None = None, owner_post_id: int | None = None,
) -> str:
    base = preferred or slugify(title, allow_unicode=True) or fallback
    post_slugs = select(Post.slug)
    if owner_post_id is not None:
        post_slugs = post_slugs.where(Post.id != owner_post_id)
    reserved = union_all(
        post_slugs,
        select(NotionDocument.slug),
        select(NotionDocument.legacy_post_slug).where(NotionDocument.legacy_post_slug.is_not(None)),
    ).subquery()

    candidate = base[:200]
    suffix = 1
    while await db.scalar(select(reserved.c.slug).where(reserved.c.slug == candidate).limit(1)):
        ending = f"-{suffix}"
        candidate = f"{base[:200 - len(ending)]}{ending}"
        suffix += 1
    return candidate
