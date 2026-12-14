from app.core.config import get_settings
from app.services.discovery.discovery_provider import DiscoveryProvider
from app.services.discovery.discovery_service import DiscoveryService
from app.services.discovery.geoapify_discovery import GeoapifyDiscoveryProvider
from app.services.discovery.google_places_discovery import GooglePlacesDiscoveryProvider
from app.services.discovery.photo_service import PhotoService


def _get_discovery_provider() -> DiscoveryProvider:
    settings = get_settings()
    if settings.is_google_maps_configured:
        return GooglePlacesDiscoveryProvider()
    if settings.is_geoapify_configured:
        return GeoapifyDiscoveryProvider()
    return GooglePlacesDiscoveryProvider()


def get_discovery_service() -> DiscoveryService:
    return DiscoveryService(_get_discovery_provider())


def get_photo_service() -> PhotoService:
    return PhotoService(_get_discovery_provider())
