import logging

from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


def api_exception_handler(exc, context):
    """Mantiene el formato estándar de DRF y registra errores inesperados."""
    response = exception_handler(exc, context)
    if response is None:
        logger.exception("Error no controlado en la API", exc_info=exc)
    return response
