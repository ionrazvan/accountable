import shutil

import pytest
from fastapi.testclient import TestClient

from app.crm import sample_data
from app.db import open_database
from app.main import create_app


@pytest.fixture(scope="session")
def empty_database(tmp_path_factory):
    """Made once and copied for each test, as creating and filling a database is slow.

    Clearing the sample data, rather than never adding it, leaves organizations counting from a
    different id than contacts and deals, so a test can notice if their ids are mixed up.
    """
    path = tmp_path_factory.mktemp("database") / "empty.db"
    engine = open_database(path)
    with engine.begin() as conn:
        sample_data.clear(conn)
    engine.dispose()
    return path


@pytest.fixture
def app(tmp_path, empty_database):
    return create_app(shutil.copy(empty_database, tmp_path / "test.db"))


@pytest.fixture
def client(app):
    """The API over an empty database."""
    with TestClient(app, base_url="http://127.0.0.1") as client:
        yield client


class Api:
    """Short ways to add records and read them back."""

    def __init__(self, client):
        self.client = client

    def add(self, kind: str, **values) -> dict:
        if kind != "activities":
            values.setdefault("name", "Test")
        response = self.client.post(f"/api/{kind}", json=values)
        assert response.status_code == 201, response.text
        return response.json()

    def get(self, path: str):
        response = self.client.get(f"/api/{path}")
        assert response.status_code == 200, response.text
        return response.json()

    def change(self, path: str, **values) -> dict:
        response = self.client.patch(f"/api/{path}", json=values)
        assert response.status_code == 200, response.text
        return response.json()


@pytest.fixture
def api(client):
    return Api(client)
