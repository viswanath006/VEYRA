from app.services.packing.packing_service import PackingService


def get_packing_service() -> PackingService:
    return PackingService()
