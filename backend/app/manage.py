"""`npm run seed` and `npm run clear-data`."""

import sys
from datetime import date

from app.crm import sample_data
from app.crm.tables import metadata
from app.db import database_path, make_engine

COMMANDS = {
    "seed": "This replaces all your data with fresh sample data.",
    "clear-data": "This deletes all your data and leaves the app empty.",
}


def confirmed(warning: str) -> bool:
    print(f"{warning} It can't be brought back.")
    try:
        return input("Type yes to continue: ").strip().lower() == "yes"
    except (EOFError, KeyboardInterrupt):
        return False


def main(args: list[str]) -> int:
    command = args[0] if args else ""
    if command not in COMMANDS:
        print("Usage: python -m app.manage seed|clear-data [--yes]")
        return 2
    if "--yes" not in args and not confirmed(COMMANDS[command]):
        print("Nothing was changed.")
        return 1

    # The tables are emptied in one transaction and the file stays, so this works while the app runs.
    engine = make_engine(database_path())
    with engine.begin() as conn:
        metadata.create_all(conn)
        sample_data.clear(conn)
        if command == "seed":
            sample_data.fill(conn, date.today())
    engine.dispose()
    print("Sample data is ready." if command == "seed" else "All data has been deleted.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
