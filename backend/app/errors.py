class FieldError(Exception):
    """Something the user entered can't be saved. Becomes a 422 naming the field."""

    def __init__(self, field: str, message: str):
        super().__init__(f"{field}: {message}")
        self.errors = {field: message}


class NotFound(Exception):
    """There is no such record. Becomes a 404."""

    def __init__(self, what: str):
        super().__init__(f"This {what} no longer exists.")
