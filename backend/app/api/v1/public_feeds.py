import re
from datetime import datetime, timezone
from email.utils import format_datetime
from html import escape
from urllib.parse import quote
from xml.etree import ElementTree

from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.crud.article import get_public_feed_articles
from app.db.session import get_db


router = APIRouter()
_INVALID_XML_TEXT = re.compile(r"[^\x09\x0a\x0d\x20-\ud7ff\ue000-\ufffd\U00010000-\U0010ffff]")


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _url(origin: str, slug: str) -> str:
    return f"{origin}/documents/{quote(slug, safe='')}"


@router.get("/sitemap.xml", response_class=Response)
async def sitemap(db: AsyncSession = Depends(get_db)) -> Response:
    origin = settings.PUBLIC_SITE_ORIGIN
    root = ElementTree.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for row in await get_public_feed_articles(db):
        item = ElementTree.SubElement(root, "url")
        ElementTree.SubElement(item, "loc").text = _url(origin, row["slug"])
        if row["updated_at"] is not None:
            ElementTree.SubElement(item, "lastmod").text = _utc(row["updated_at"]).isoformat().replace("+00:00", "Z")
    return Response(
        content=ElementTree.tostring(root, encoding="utf-8", xml_declaration=True),
        media_type="application/xml",
    )


@router.get("/feed.xml", response_class=Response)
async def feed(db: AsyncSession = Depends(get_db)) -> Response:
    origin = settings.PUBLIC_SITE_ORIGIN
    root = ElementTree.Element("rss", version="2.0")
    channel = ElementTree.SubElement(root, "channel")
    ElementTree.SubElement(channel, "title").text = "GUOER / 陈果"
    ElementTree.SubElement(channel, "link").text = origin
    ElementTree.SubElement(channel, "description").text = "音乐、影像、互动视觉与个人记录。"
    for row in await get_public_feed_articles(db, limit=20):
        item = ElementTree.SubElement(channel, "item")
        url = _url(origin, row["slug"])
        title = _INVALID_XML_TEXT.sub("", row["title"])
        ElementTree.SubElement(item, "title").text = title
        ElementTree.SubElement(item, "link").text = url
        ElementTree.SubElement(item, "guid", isPermaLink="true").text = url
        ElementTree.SubElement(item, "description").text = escape(_INVALID_XML_TEXT.sub("", row["summary"] or title))
        if row["updated_at"] is not None:
            ElementTree.SubElement(item, "pubDate").text = format_datetime(_utc(row["updated_at"]), usegmt=True)
        ElementTree.SubElement(item, "category").text = row["kind"]
    return Response(
        content=ElementTree.tostring(root, encoding="utf-8", xml_declaration=True),
        media_type="application/rss+xml",
    )
