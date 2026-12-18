import logging
from datetime import datetime

from django.utils.deprecation import MiddlewareMixin


class LogUserExceptionMiddleware(MiddlewareMixin):
    def process_request(self, request):
        from users.audit import set_current_actor

        set_current_actor(getattr(request, "user", None))

    def process_response(self, request, response):
        from users.audit import set_current_actor

        # Detect login at the token endpoint without exposing JWT tokens in logs
        if request.path.endswith("/users/token/") and response.status_code == 200:
            timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            logging.info(
                f"[{timestamp}] Successful login detected at endpoint '{request.path}'"
            )

        # Detect data creation, update, and deletion
        user = getattr(request, "user", None)
        username = (
            getattr(user, "name", None)
            if user and hasattr(user, "is_authenticated") and user.is_authenticated
            else None
        )
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        if username:
            if request.method == "POST" and response.status_code in [200, 201]:
                logging.info(
                    f"[{timestamp}] CREATE detected by '{username}' at endpoint '{request.path}'"
                )
            if request.method in ["PUT", "PATCH"] and response.status_code in [
                200,
                202,
            ]:
                logging.info(
                    f"[{timestamp}] UPDATE detected by '{username}' at endpoint '{request.path}'"
                )
            if request.method == "DELETE" and response.status_code in [200, 204]:
                logging.info(
                    f"[{timestamp}] DELETE detected by '{username}' at endpoint '{request.path}'"
                )
        set_current_actor(None)
        return response

    def process_exception(self, request, exception):
        from users.audit import set_current_actor

        user = getattr(request, "user", None)
        username = user.name if user and user.is_authenticated else "Anonymous"
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        logging.error(f"[{timestamp}] Exception for user '{username}': {exception}")
        set_current_actor(None)
