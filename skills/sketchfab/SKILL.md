---
name: sketchfab
description: Query the Sketchfab v3 API in Python to search, inspect, and download 3D models while filtering out noisy API response fields. Use when searching for 3D assets, fetching model metadata, or downloading GLB/GLTF/USDZ/source models from Sketchfab.
---

# Sketchfab API (Python)

Query the Sketchfab v3 API (`https://api.sketchfab.com/v3`) in Python and filter noisy response payloads down to clean, usable fields.

## Authentication & HTTP Session

Read the user's Sketchfab API token from `SKETCHFAB_API_KEY` (or the token injected by the user at runtime) and pass it in the `Authorization` header as `Token <API_KEY>`.

Use a `requests.Session` with automatic retries for rate limits (`429`) and transient server errors (`5xx`):

```python
import os
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

SKETCHFAB_API_BASE = "https://api.sketchfab.com/v3"

def get_session() -> requests.Session:
    session = requests.Session()
    retries = Retry(
        total=4,
        backoff_factor=1,
        status_forcelist=[429, 500, 502, 503, 504],
        raise_on_status=False,
    )
    adapter = HTTPAdapter(max_retries=retries)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    return session

def get_headers(api_key: str | None = None) -> dict[str, str]:
    token = (api_key or os.environ.get("SKETCHFAB_API_KEY", "")).strip()
    if not token:
        raise ValueError("SKETCHFAB_API_KEY is required")
    return {
        "Authorization": f"Token {token}",
        "User-Agent": "Sketchfab-Python-Client/1.0",
    }
```

## Official Category Slugs

Use these slugs for the `categories` query parameter:

- `animals-pets`, `architecture`, `art-abstract`, `cars-vehicles`, `characters-creatures`
- `cultural-heritage-history`, `electronics-gadgets`, `fashion-style`, `food-drink`, `furniture-home`
- `music`, `nature-plants`, `news-politics`, `people`, `places-travel`
- `science-technology`, `sports-fitness`, `weapons-military`

## 1. Search Models (`/v3/search`)

Query `GET https://api.sketchfab.com/v3/search` with `type="models"`, `count` (1–24), `sort_by` (`-likeCount`, `-viewCount`, `-publishedAt`, or `relevance`), and optional filters (`downloadable`, `animated`, `rigged`, `categories`, `tags`, `min_face_count`, `max_face_count`).

### Filtering Noisy Search Data

Raw Sketchfab search responses contain deeply nested user objects, dozens of thumbnail sizes, full tag/category objects, and long descriptions. Filter each item in `raw.get("results", [])` down to:

```python
def search_models(
    query: str,
    api_key: str | None = None,
    categories: str | None = None,
    tags: str | None = None,
    downloadable: bool = True,
    animated: bool | None = None,
    rigged: bool | None = None,
    min_face_count: int | None = None,
    max_face_count: int | None = None,
    sort_by: str = "-likeCount",
    limit: int = 5,
) -> dict:
    params = {
        "type": "models",
        "q": query,
        "count": max(1, min(limit, 24)),
        "sort_by": sort_by,
    }
    if downloadable:
        params["downloadable"] = "true"
    if animated is not None:
        params["animated"] = "true" if animated else "false"
    if rigged is not None:
        params["rigged"] = "true" if rigged else "false"
    if categories:
        params["categories"] = categories.strip()
    if tags:
        params["tags"] = tags.strip()
    if min_face_count is not None:
        params["min_face_count"] = min_face_count
    if max_face_count is not None:
        params["max_face_count"] = max_face_count

    session = get_session()
    resp = session.get(f"{SKETCHFAB_API_BASE}/search", headers=get_headers(api_key), params=params, timeout=25)
    resp.raise_for_status()
    raw = resp.json()

    results = []
    for item in raw.get("results", []):
        thumbs = item.get("thumbnails", {}).get("images", [])
        thumb_url = thumbs[min(2, len(thumbs) - 1)].get("url") if thumbs else None

        results.append({
            "uid": item.get("uid"),
            "name": item.get("name"),
            "author": item.get("user", {}).get("displayName") or item.get("user", {}).get("username"),
            "categories": [c.get("name") for c in item.get("categories", [])],
            "tags": [t.get("name") for t in item.get("tags", [])[:8]],
            "face_count": item.get("faceCount"),
            "vertex_count": item.get("vertexCount"),
            "animation_count": item.get("animationCount", 0),
            "like_count": item.get("likeCount", 0),
            "view_count": item.get("viewCount", 0),
            "is_downloadable": item.get("isDownloadable", False),
            "license": item.get("license", {}).get("label"),
            "viewer_url": item.get("viewerUrl"),
            "thumbnail_url": thumb_url,
            "description": (item.get("description") or "")[:250].strip(),
        })

    return {"query": query, "total_returned": len(results), "results": results}
```

## 2. Inspect Model Details (`/v3/models/{uid}`)

Fetch `GET https://api.sketchfab.com/v3/models/{uid}` and strip noisy fields, keeping only core metadata and a clean `archives` summary (`size_bytes`, `face_count`, `vertex_count` per format):

```python
def get_model(uid: str, api_key: str | None = None) -> dict:
    session = get_session()
    resp = session.get(f"{SKETCHFAB_API_BASE}/models/{uid}", headers=get_headers(api_key), timeout=25)
    resp.raise_for_status()
    data = resp.json()

    return {
        "uid": data.get("uid"),
        "name": data.get("name"),
        "description": data.get("description"),
        "author": data.get("user", {}).get("displayName") or data.get("user", {}).get("username"),
        "face_count": data.get("faceCount"),
        "vertex_count": data.get("vertexCount"),
        "animation_count": data.get("animationCount", 0),
        "categories": [c.get("name") for c in data.get("categories", [])],
        "tags": [t.get("name") for t in data.get("tags", [])],
        "is_downloadable": data.get("isDownloadable", False),
        "license": data.get("license", {}).get("label"),
        "viewer_url": data.get("viewerUrl"),
        "archives": {
            fmt: {
                "size_bytes": info.get("size"),
                "face_count": info.get("faceCount"),
                "vertex_count": info.get("vertexCount"),
            }
            for fmt, info in data.get("archives", {}).items()
            if isinstance(info, dict)
        },
    }
```

## 3. Download a Model (`/v3/models/{uid}/download`)

1. Request `GET https://api.sketchfab.com/v3/models/{uid}/download` with auth headers to get temporary signed URLs keyed by format (`glb`, `gltf`, `source`, `usdz`).
2. Select the requested format (default `glb`, falling back to `glb` or the first available key).
3. Stream the `url` to a temporary file (no auth header needed on the signed URL).
4. Check `zipfile.is_zipfile(temp_path)`: if it is a zip archive, extract it and promote any `.glb` inside to `{uid}.glb`; otherwise rename the downloaded binary to `{uid}.glb` (or `model_{uid}_{format}.{format}`).
