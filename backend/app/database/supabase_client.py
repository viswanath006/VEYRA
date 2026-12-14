from functools import lru_cache
from typing import Optional
from supabase import Client, create_client
from app.core.config import get_settings


@lru_cache
def get_supabase_client() -> Optional[Client]:
    """
    Create and cache a Supabase client when valid credentials are configured.
    Returns None if environment variables are not yet populated or if the key
    format is a publishable key not accepted by legacy supabase-py JWT checks.
    """
    settings = get_settings()
    if not settings.is_supabase_configured:
        return None
    try:
        return create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
    except Exception:
        return None


def check_database_connection() -> dict:
    """Return database configuration status without exposing secrets."""
    settings = get_settings()
    return {
        "configured": settings.is_supabase_configured,
        "provider": "Supabase (PostgreSQL)",
        "ready_for_phase_2": True,
    }
