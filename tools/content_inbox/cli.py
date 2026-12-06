"""Preview a local Markdown note or create an unpublished Post."""

import argparse
import json
import os
import sys
from pathlib import Path

import httpx
from slugify import slugify

from .schema import Draft, read_draft


def import_draft(client: httpx.Client, draft: Draft, dry_run: bool) -> dict:
    page = 1
    while True:
        result = client.get("admin/articles", params={"page": page, "page_size": 50}).raise_for_status().json()
        if any(article["title"] == draft.title for article in result["items"]):
            raise ValueError("当前管理列表已有同名文章。请在后台核对匹配项。")
        if page >= result["total_pages"]:
            break
        page += 1

    tags = client.get("tags").raise_for_status().json()
    by_name = {tag["name"]: tag["id"] for tag in tags}
    unknown = [name for name in draft.tags if name not in by_name]
    if unknown:
        raise ValueError(f"未知标签 {', '.join(unknown)}")
    tag_ids = [by_name[name] for name in draft.tags]
    if dry_run:
        return {"dry_run": True, "slug_base": (slugify(draft.title, allow_unicode=True) or "post")[:200], "tag_ids": tag_ids}

    try:
        response = client.post("posts", json={
            "title": draft.title, "content": draft.content, "summary": draft.summary,
            "is_published": False, "tag_ids": tag_ids,
        })
    except httpx.RequestError as error:
        raise ValueError("草稿创建结果未知。请先检查后台管理列表，再决定是否重试。") from error
    post = response.raise_for_status().json()
    return {"id": post["id"], "admin_path": f"/admin/posts/{post['id']}/edit"}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("preview").add_argument("path", type=Path)
    import_command = commands.add_parser("import")
    import_command.add_argument("path", type=Path)
    import_command.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    try:
        draft = read_draft(args.path)
        output = {
            "title": draft.title, "summary": draft.summary, "tags": draft.tags,
            "content_length": len(draft.content), "images": draft.images,
            "missing_images": draft.missing_images,
        }
        if args.command == "import":
            origin = os.environ.get("BLOG_API_ORIGIN")
            token = os.environ.get("BLOG_ADMIN_TOKEN")
            if not origin or not token:
                raise ValueError("请设置 BLOG_API_ORIGIN 和 BLOG_ADMIN_TOKEN")
            if not token.isascii() or any(not 33 <= ord(char) <= 126 for char in token):
                raise ValueError("BLOG_ADMIN_TOKEN 必须是单行有效的 Bearer token")
            with httpx.Client(
                base_url=origin.rstrip("/") + "/api/v1/", timeout=10,
                headers={"Authorization": f"Bearer {token}"},
            ) as client:
                output.update(import_draft(client, draft, args.dry_run))
        print(json.dumps(output, ensure_ascii=False, indent=2))
    except (ValueError, OSError, httpx.HTTPError) as error:
        print(error, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
