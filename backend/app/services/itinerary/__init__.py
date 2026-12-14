from app.services.ai import get_ai_provider
from app.services.discovery import get_discovery_service
from app.services.itinerary.itinerary_generator import ItineraryGenerator
from app.services.itinerary.itinerary_reviser import ItineraryReviser
from app.services.itinerary.itinerary_validator import ItineraryValidator


def get_itinerary_generator() -> ItineraryGenerator:
    return ItineraryGenerator(
        discovery_service=get_discovery_service(),
        ai_provider=get_ai_provider(),
    )


def get_itinerary_reviser() -> ItineraryReviser:
    return ItineraryReviser(generator=get_itinerary_generator())


def get_itinerary_validator() -> ItineraryValidator:
    return ItineraryValidator()
