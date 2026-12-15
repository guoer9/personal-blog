import json

import httpx
import pytest

from tools.content_inbox.cli import import_draft
from tools.content_inbox.schema import read_draft


@pytest.fixture
def draft_path(tmp_path):
    path = tmp_path / "note.md"
    path.write_text(
        "---\ntitle: 录音笔记\ntags: [音乐]\nstatus: draft\n---\n"
        "![附件](missing.png)\n\n```md\n![示例](example.png)\n```\n",
        encoding="utf-8",
    )
    return path


@pytest.mark.parametrize("front_matter, message", [
    ("status: draft", "title"),
    ("title: A\ntitle: B\nstatus: draft", r":3 .*唯一"),
    ("title: A\nstatus: draft\ncreated_at: 2026-12-06", "未知字段"),
    ("title: [\nstatus: draft", r":\d+ .*expected"),
    ("title: A\nstatus: published", "status 必须为 draft"),
])
def test_bad_front_matter_reports_file_and_line(draft_path, front_matter, message):
    draft_path.write_text(f"---\n{front_matter}\n---\n正文\n", encoding="utf-8")
    with pytest.raises(ValueError, match=message) as error:
        read_draft(draft_path)
    assert str(error.value).startswith(f"{draft_path}:")


def test_indented_dashes_can_be_part_of_a_summary(draft_path):
    draft_path.write_text("---\ntitle: A\nsummary: |-\n  ---\nstatus: draft\n---\n正文\n", encoding="utf-8")
    assert read_draft(draft_path).summary == "---"


def test_import_previews_paginates_and_creates_only_a_draft(draft_path):
    draft = read_draft(draft_path)
    assert draft.images == draft.missing_images == ["missing.png"]
    requests = []
    duplicate = False
    known_tag = True

    def reply(request):
        requests.append((request.method, request.url.path))
        if request.url.path.endswith("/admin/articles"):
            titles = [{"title": draft.title}] if duplicate and request.url.params["page"] == "2" else []
            return httpx.Response(200, json={"items": titles, "total_pages": 2})
        if request.url.path.endswith("/tags"):
            return httpx.Response(200, json=[{"name": "音乐", "id": 3}] if known_tag else [])
        assert request.method == "POST"
        payload = json.loads(request.content)
        assert payload["is_published"] is False
        assert payload["tag_ids"] == [3]
        assert payload["content"] == draft.content
        return httpx.Response(201, json={"id": 12})

    with httpx.Client(base_url="https://blog.example.org/api/v1/", transport=httpx.MockTransport(reply)) as client:
        preview = import_draft(client, draft, dry_run=True)
        assert preview["slug_base"] == draft.title
        assert [method for method, _ in requests] == ["GET", "GET", "GET"]
        assert import_draft(client, draft, dry_run=False) == {"id": 12, "admin_path": "/admin/posts/12/edit"}
        duplicate = True
        with pytest.raises(ValueError, match="同名文章"):
            import_draft(client, draft, dry_run=True)
        duplicate = False
        known_tag = False
        with pytest.raises(ValueError, match="未知标签"):
            import_draft(client, draft, dry_run=False)
        assert sum(method == "POST" for method, _ in requests) == 1
