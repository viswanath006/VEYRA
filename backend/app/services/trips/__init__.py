from app.services.discovery import get_discovery_service
from app.services.trips.trip_export_service import TripExportService
from app.services.trips.trip_hydration import TripHydrationService
from app.services.trips.trip_repository import TripRepository
from app.services.trips.trip_service import TripService
from app.services.trips.trip_sharing_service import TripSharingService
from app.services.trips.trip_versioning import TripVersioningService


def get_trip_service() -> TripService:
    repo = TripRepository()
    hydration = TripHydrationService(get_discovery_service())
    versioning = TripVersioningService(repo)
    return TripService(repo=repo, hydration=hydration, versioning=versioning)


def get_trip_sharing_service() -> TripSharingService:
    repo = TripRepository()
    hydration = TripHydrationService(get_discovery_service())
    return TripSharingService(repo=repo, hydration=hydration)


def get_trip_export_service() -> TripExportService:
    return TripExportService()
