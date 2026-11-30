import os
import sys
from unittest.mock import patch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
os.environ.setdefault("DATABASE_URL", "postgresql://test")
os.environ.setdefault("UPSTASH_REDIS_URL", "https://test.upstash.io")
os.environ.setdefault("UPSTASH_REDIS_TOKEN", "test")
os.environ.setdefault("PASSWORD_SECRET_PEPPER", "test")

from fastapi.testclient import TestClient

with patch("psycopg.connect"):
    import main

client = TestClient(main.app)


def test_post_create_user_success():
    payload = {
        "username": "newuser",
        "password": "securepassword",
        "first_name": "New",
        "last_name": "User",
        "email": "new@example.com"
    }
    with patch.object(main.supabase_client, "create_user", return_value=None):
        res = client.post("/create_user", json=payload)
    assert res.status_code == 200
    assert res.json() == {"success": True}


def test_post_create_user_error():
    payload = {
        "username": "existinguser",
        "password": "securepassword",
        "first_name": "Existing",
        "last_name": "User",
        "email": "existing@example.com"
    }
    with patch.object(main.supabase_client, "create_user", return_value="User already exists"):
        res = client.post("/create_user", json=payload)
    assert res.status_code == 200
    assert res.json() == {"success": False, "error": "User already exists"}


def test_post_login_success():
    payload = {"username": "testuser", "password": "correctpassword"}
    with patch.object(main.supabase_client, "login", return_value=(True, "stored_hash")), \
         patch.object(main.password_handler, "verify_password", return_value=True), \
         patch.object(main.redis, "create_session", return_value="dummy_token_123"):
        res = client.post("/login", json=payload)
    assert res.status_code == 200
    assert res.json() == {"success": True, "session_token": "dummy_token_123", "username": "testuser"}


def test_post_login_invalid_password():
    payload = {"username": "testuser", "password": "wrongpassword"}
    with patch.object(main.supabase_client, "login", return_value=(True, "stored_hash")), \
         patch.object(main.password_handler, "verify_password", return_value=False):
        res = client.post("/login", json=payload)
    assert res.status_code == 200
    assert res.json() == {"success": False, "error": "Invalid password"}


def test_post_login_invalid_username():
    payload = {"username": "nonexistent", "password": "password"}
    with patch.object(main.supabase_client, "login", return_value=(False, None)):
        res = client.post("/login", json=payload)
    assert res.status_code == 200
    assert res.json() == {"success": False, "error": "Invalid username"}


def test_validate_user_via_header_success():
    with patch.object(main.redis, "validate_session", return_value={"username": "testuser"}):
        res = client.get("/validate_user", headers={"session-token": "valid_token_xyz"})
    assert res.status_code == 200
    assert res.json()["success"] is True
    assert res.json()["session"]["username"] == "testuser"


def test_validate_user_via_header_invalid():
    with patch.object(main.redis, "validate_session", return_value=False):
        res = client.get("/validate_user", headers={"session-token": "invalid_token"})
    assert res.status_code == 200
    assert res.json() == {"success": False, "error": "Invalid session"}


def test_validate_user_missing_token():
    res = client.get("/validate_user")
    assert res.status_code == 200
    assert res.json() == {"success": False, "error": "Invalid session"}


def test_validate_user_legacy_path():
    with patch.object(main.redis, "validate_session", return_value={"username": "testuser"}):
        res = client.get("/validate_user/legacy_token")
    assert res.status_code == 200
    assert res.json()["success"] is True
