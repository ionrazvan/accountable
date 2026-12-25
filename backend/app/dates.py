from datetime import date


def months_back(today: date, count: int) -> date:
    """The first day of the month `count` months before today's."""
    year, month = divmod(today.year * 12 + today.month - 1 - count, 12)
    return date(year, month + 1, 1)
