import pytest


@pytest.mark.parametrize("host, status", [
    ("127.0.0.1:8000", 200),
    ("localhost:5173", 200),
    ("example.com", 400),
    ("127.0.0.1.example.com", 400),
    ("192.168.1.20:8000", 400),
])
def test_only_this_computers_names_are_answered(client, host, status):
    assert client.get("/api/deals", headers={"host": host}).status_code == status
