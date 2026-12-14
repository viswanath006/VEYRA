from app.core.config import get_settings
from app.services.maps.base_provider import MapsProvider
from app.services.maps.geoapify_provider import GeoapifyMapsProvider
from app.services.maps.google_maps_provider import GoogleMapsProvider
from app.services.maps.places_service import PlacesService
from app.services.maps.routes_service import RoutesService


def _get_maps_provider() -> MapsProvider:
    settings = get_settings()
    if settings.is_google_maps_configured:
        return GoogleMapsProvider()
    if settings.is_geoapify_configured:
        return GeoapifyMapsProvider()
    return GoogleMapsProvider()


def get_places_service() -> PlacesService:
    return PlacesService(_get_maps_provider())


def get_routes_service() -> RoutesService:
    return RoutesService(_get_maps_provider())
