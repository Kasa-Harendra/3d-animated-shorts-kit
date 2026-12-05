#!/usr/bin/env python3
"""
Sketchfab Model Context Protocol (MCP) Server
Allows searching, inspecting, and downloading 3D assets from Sketchfab.
"""

import os
import sys
import zipfile
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
from typing import Optional, List, Dict, Any
from mcp.server.mcpserver import MCPServer

# Initialize MCP Server
mcp = MCPServer("sketchfab")

DEFAULT_API_KEY = "b5b7df0d2ec14d9d8a539e4daeb48caa"

def get_session() -> requests.Session:
    session = requests.Session()
    retries = Retry(
        total=4,
        backoff_factor=1,
        status_forcelist=[429, 500, 502, 503, 504],
        raise_on_status=False
    )
    adapter = HTTPAdapter(max_retries=retries)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    return session

def get_headers() -> Dict[str, str]:
    api_key = os.environ.get("SKETCHFAB_API_KEY", DEFAULT_API_KEY).strip()
    return {
        "Authorization": f"Token {api_key}",
        "User-Agent": "Antigravity-Sketchfab-MCP/1.0"
    }

SKETCHFAB_API_BASE = "https://api.sketchfab.com/v3"

CATEGORIES_MAP = {
    "animals-pets": "Animals & Pets",
    "architecture": "Architecture",
    "art-abstract": "Art & Abstract",
    "cars-vehicles": "Cars & Vehicles",
    "characters-creatures": "Characters & Creatures",
    "cultural-heritage-history": "Cultural Heritage & History",
    "electronics-gadgets": "Electronics & Gadgets",
    "fashion-style": "Fashion & Style",
    "food-drink": "Food & Drink",
    "furniture-home": "Furniture & Home",
    "music": "Music",
    "nature-plants": "Nature & Plants",
    "news-politics": "News & Politics",
    "people": "People",
    "places-travel": "Places & Travel",
    "science-technology": "Science & Technology",
    "sports-fitness": "Sports & Fitness",
    "weapons-military": "Weapons & Military"
}

@mcp.tool()
def list_sketchfab_categories() -> Dict[str, str]:
    """
    List all official Sketchfab categories with their slug identifiers and display names.
    Use these slugs when filtering searches with the 'categories' parameter.
    """
    return CATEGORIES_MAP

@mcp.tool()
def search_sketchfab_models(
    query: str,
    categories: Optional[str] = None,
    tags: Optional[str] = None,
    downloadable: bool = True,
    animated: Optional[bool] = None,
    rigged: Optional[bool] = None,
    min_face_count: Optional[int] = None,
    max_face_count: Optional[int] = None,
    sort_by: str = "-likeCount",
    limit: int = 5
) -> Dict[str, Any]:
    """
    Search 3D models on Sketchfab with precise attribute matching and filtering.

    Parameters:
    - query: Text search keyword (e.g. 'elephant', 'prehistoric cave', 'campfire').
    - categories: Filter by category slug (e.g. 'animals-pets', 'characters-creatures', 'architecture', etc.).
    - tags: Comma or space separated tags (e.g. 'lowpoly, animated').
    - downloadable: If True (default), only return models available for download.
    - animated: If True, only return models with animations.
    - rigged: If True, only return rigged models.
    - min_face_count: Minimum polygon/face count.
    - max_face_count: Maximum polygon/face count (useful for finding low-poly/game-ready models).
    - sort_by: Sorting field. Options: '-likeCount' (most popular), '-viewCount', '-publishedAt' (newest), or 'relevance'.
    - limit: Maximum number of results to return (1 to 24, default 5).
    """
    limit = max(1, min(limit, 24))
    params: Dict[str, Any] = {
        "type": "models",
        "q": query,
        "count": limit,
        "sort_by": sort_by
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

    url = f"{SKETCHFAB_API_BASE}/search"
    session = get_session()
    try:
        resp = session.get(url, headers=get_headers(), params=params, timeout=25)
    except Exception as e:
        return {"error": f"Network error searching Sketchfab: {str(e)}", "results": []}
    
    if resp.status_code != 200:
        return {
            "error": f"Sketchfab API error {resp.status_code}: {resp.text}",
            "results": []
        }

    raw = resp.json()
    results = []
    for item in raw.get("results", []):
        thumb_url = None
        thumbs = item.get("thumbnails", {}).get("images", [])
        if thumbs:
            # Pick a medium-sized thumbnail around 720 or last available
            thumb_url = thumbs[min(2, len(thumbs) - 1)].get("url")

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
            "description": (item.get("description") or "")[:250].strip()
        })

    return {
        "query": query,
        "total_returned": len(results),
        "results": results
    }

@mcp.tool()
def get_sketchfab_model(uid: str) -> Dict[str, Any]:
    """
    Retrieve comprehensive details and specifications for a specific Sketchfab 3D model by its UID.
    """
    url = f"{SKETCHFAB_API_BASE}/models/{uid}"
    session = get_session()
    try:
        resp = session.get(url, headers=get_headers(), timeout=25)
    except Exception as e:
        return {"error": f"Network error getting model {uid}: {str(e)}"}
    
    if resp.status_code != 200:
        return {"error": f"Failed to retrieve model {uid}: {resp.status_code} - {resp.text}"}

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
                "vertex_count": info.get("vertexCount")
            }
            for fmt, info in data.get("archives", {}).items()
            if isinstance(info, dict)
        }
    }

@mcp.tool()
def download_sketchfab_model(
    uid: str,
    format: str = "glb",
    output_dir: Optional[str] = None
) -> Dict[str, Any]:
    """
    Download a 3D model archive or GLB file from Sketchfab ready for Blender or web engines.

    Parameters:
    - uid: The unique ID of the model.
    - format: Desired format. Options: 'glb' (recommended for Blender & WebGL), 'gltf', 'source', 'usdz'.
    - output_dir: Directory to save the downloaded model. Defaults to './downloads' in the current workspace.
    """
    url = f"{SKETCHFAB_API_BASE}/models/{uid}/download"
    session = get_session()
    try:
        resp = session.get(url, headers=get_headers(), timeout=25)
    except Exception as e:
        return {"error": f"Network error getting download authorization: {str(e)}"}
    
    if resp.status_code != 200:
        return {"error": f"Failed to get download authorization for {uid}: {resp.status_code} - {resp.text}"}

    data = resp.json()
    format = format.lower().strip()
    if format not in data:
        available = list(data.keys())
        # Fallback to glb if available, or first available
        if "glb" in data:
            format = "glb"
        elif available:
            format = available[0]
        else:
            return {"error": f"No downloadable archives found for model {uid}"}

    download_info = data[format]
    download_url = download_info.get("url")
    expected_size = download_info.get("size", 0)

    if not download_url:
        return {"error": f"No download URL available for format '{format}'"}

    target_dir = os.path.abspath(output_dir if output_dir else os.path.join(os.getcwd(), "downloads"))
    os.makedirs(target_dir, exist_ok=True)

    # Perform download stream with retries
    file_prefix = f"model_{uid}_{format}"
    temp_download_path = os.path.join(target_dir, f"{file_prefix}.tmp")

    max_retries = 3
    last_err = None
    for attempt in range(max_retries):
        try:
            with session.get(download_url, stream=True, timeout=60) as r:
                r.raise_for_status()
                with open(temp_download_path, "wb") as f:
                    for chunk in r.iter_content(chunk_size=1024 * 64):
                        if chunk:
                            f.write(chunk)
            last_err = None
            break
        except Exception as e:
            last_err = str(e)

    if last_err:
        if os.path.exists(temp_download_path):
            os.remove(temp_download_path)
        return {"error": f"Failed to download file after {max_retries} attempts: {last_err}"}

    # Inspect downloaded file type (check if it's a zip or direct binary)
    final_path = os.path.join(target_dir, f"{file_prefix}.{format}")
    is_zip = zipfile.is_zipfile(temp_download_path)

    if is_zip and format != "zip":
        # Check if it contains a single .glb or multiple gltf files
        extract_folder = os.path.join(target_dir, f"{file_prefix}_extracted")
        os.makedirs(extract_folder, exist_ok=True)
        with zipfile.ZipFile(temp_download_path, "r") as z:
            z.extractall(extract_folder)
        os.remove(temp_download_path)

        # Check if there is a .glb inside
        extracted_files = os.listdir(extract_folder)
        glb_files = [f for f in extracted_files if f.endswith(".glb")]
        if glb_files:
            extracted_glb = os.path.join(extract_folder, glb_files[0])
            final_glb_path = os.path.join(target_dir, f"{uid}.glb")
            os.rename(extracted_glb, final_glb_path)
            return {
                "success": True,
                "uid": uid,
                "format": "glb",
                "file_path": final_glb_path,
                "size_bytes": os.path.getsize(final_glb_path),
                "extracted_directory": extract_folder
            }

        return {
            "success": True,
            "uid": uid,
            "format": format,
            "directory_path": extract_folder,
            "files": extracted_files
        }
    else:
        # Standard file
        if format == "glb":
            final_path = os.path.join(target_dir, f"{uid}.glb")
        os.rename(temp_download_path, final_path)
        return {
            "success": True,
            "uid": uid,
            "format": format,
            "file_path": final_path,
            "size_bytes": os.path.getsize(final_path)
        }

if __name__ == "__main__":
    mcp.run()
