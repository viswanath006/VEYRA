from typing import Any, Dict

import httpx
from fastapi import HTTPException, status

from app.core.config import get_settings
from app.database.supabase_client import get_supabase_client


def _verify_via_auth_rest(supabase_url: str, api_key: str, access_token: str) -> Dict[str, Any]:
    """Verify a Supabase access token directly against /auth/v1/user (supports sb_publishable_ keys)."""
    url = f"{supabase_url.rstrip('/')}/auth/v1/user"
    try:
        response = httpx.get(
            url,
            headers={
                "apikey": api_key,
                "Authorization": f"Bearer {access_token}",
            },
            timeout=8.0,
        )
    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to reach authentication service.",
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = response.json()
    metadata = user.get("user_metadata") or {}
    return {
        "id": str(user.get("id", "")),
        "email": user.get("email"),
        "full_name": metadata.get("full_name") or "",
        "email_verified": bool(user.get("email_confirmed_at")),
        "created_at": user.get("created_at"),
        "last_sign_in_at": user.get("last_sign_in_at"),
    }


def verify_supabase_access_token(access_token: str) -> Dict[str, Any]:
    """
    Verify a Supabase JWT access token using the official Supabase Auth API.
    Returns a sanitized user dictionary derived strictly from the verified token.
    """
    if not access_token or not access_token.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    settings = get_settings()
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is not configured.",
        )

    client = get_supabase_client()
    if client is None:
        return _verify_via_auth_rest(
            settings.SUPABASE_URL,
            settings.SUPABASE_ANON_KEY,
            access_token,
        )

    try:
        user_response = client.auth.get_user(access_token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = getattr(user_response, "user", None)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    metadata = getattr(user, "user_metadata", None) or {}
    email_confirmed_at = getattr(user, "email_confirmed_at", None)

    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": metadata.get("full_name") or "",
        "email_verified": bool(email_confirmed_at),
        "created_at": str(user.created_at) if getattr(user, "created_at", None) else None,
        "last_sign_in_at": (
            str(user.last_sign_in_at)
            if getattr(user, "last_sign_in_at", None)
            else None
        ),
    }
