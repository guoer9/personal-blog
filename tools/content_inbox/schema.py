import re
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import unquote, urlsplit

import yaml
from yaml.constructor import ConstructorError


class DraftLoader(yaml.SafeLoader):
    def construct_mapping(self, node, deep=False):
        keys = set()
        for key_node, _ in node.value:
            key = self.construct_object(key_node, deep=deep)
            if not isinstance(key, str) or key in keys:
                raise ConstructorError(None, None, "字段名必须是唯一的字符串", key_node.start_mark)
            keys.add(key)
        return super().construct_mapping(node, deep=deep)


@dataclass(frozen=True)
class Draft:
    title: str
    summary: str
    tags: list[str]
    content: str
    images: list[str]
    missing_images: list[str]


def read_draft(path: Path) -> Draft:
    lines = path.read_text(encoding="utf-8-sig").splitlines(keepends=True)
    if not lines or lines[0].rstrip() != "---":
        raise ValueError(f"{path}:1 缺少 front matter")
    end = next((i for i, line in enumerate(lines[1:], 1) if line.rstrip() == "---"), None)
    if end is None:
        raise ValueError(f"{path}:1 front matter 未闭合")

    # Keep the opening line in the parser input so YAML marks match the file.
    front_matter = "\n" + "".join(lines[1:end])
    try:
        fields = yaml.load(front_matter, Loader=DraftLoader)
    except yaml.MarkedYAMLError as error:
        raise ValueError(f"{path}:{error.problem_mark.line + 1} {error.problem}") from error
    if not isinstance(fields, dict):
        raise ValueError(f"{path}:2 front matter 必须是映射")
    unknown = fields.keys() - {"title", "summary", "tags", "status"}
    if unknown:
        raise ValueError(f"{path}:2 未知字段 {', '.join(sorted(unknown))}")
    title, summary, tags = fields.get("title"), fields.get("summary", ""), fields.get("tags", [])
    if not isinstance(title, str) or not 1 <= len(title.strip()) <= 200:
        raise ValueError(f"{path}:2 title 必须是 1 到 200 字的文本")
    if not isinstance(summary, str) or len(summary.strip()) > 500:
        raise ValueError(f"{path}:2 summary 必须是最多 500 字的文本")
    if not isinstance(tags, list) or any(not isinstance(tag, str) or not tag.strip() for tag in tags):
        raise ValueError(f"{path}:2 tags 必须是非空标签名组成的列表")
    if fields.get("status") != "draft":
        raise ValueError(f"{path}:2 status 必须为 draft")

    body = lines[end + 1:]
    if not "".join(body).strip():
        raise ValueError(f"{path}:{end + 2} 正文为空")
    images = []
    fence = ""
    fence_line = 0
    for line_number, line in enumerate(body, end + 2):
        match = re.match(r"^ {0,3}(`{3,}|~{3,})(.*)$", line)
        if fence:
            if match and match[1][0] == fence[0] and len(match[1]) >= len(fence) and not match[2].strip():
                fence = ""
            continue
        if match and (match[1][0] == "~" or "`" not in match[2]):
            fence, fence_line = match[1], line_number
            continue
        if line.startswith(("    ", "\t")):
            continue
        for angled, bare in re.findall(r"(?<!\\)!\[[^\]]*\]\(\s*(?:<([^>]+)>|([^\s)]+))", line):
            url = urlsplit(angled or bare)
            image = unquote(url.path)
            if image and not (url.scheme or url.netloc or image.startswith("/")):
                images.append(image)
    if fence:
        raise ValueError(f"{path}:{fence_line} 代码围栏未闭合")
    images = list(dict.fromkeys(images))

    missing = []
    for image in images:
        local = path.parent / image
        if any(item.is_symlink() for item in [*reversed(local.parents), local]) or not local.is_file():
            missing.append(image)
    return Draft(title.strip(), summary.strip(), list(dict.fromkeys(tags)), "".join(body), images, missing)
