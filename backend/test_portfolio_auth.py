"""Portfolio data must never be served to someone who is not logged in."""
import pytest
from fastapi.testclient import TestClient

from backend.main import app

REQUESTS = [
    ("GET", "/api/portfolio/summary", {}),
    ("POST", "/api/portfolio/holdings",
     {"json": {"scheme_code": "1", "scheme_name": "x", "units": 1, "avg_buy_nav": 1}}),
    ("DELETE", "/api/portfolio/holdings/1", {}),
    ("POST", "/api/portfolio/sync-navs", {}),
    ("POST", "/api/portfolio/upload-statement", {"files": {"file": ("a.csv", b"x")}}),
]


@pytest.mark.parametrize("headers", [{}, {"Authorization": "Bearer not-a-real-token"}])
@pytest.mark.parametrize("method,url,body", REQUESTS)
def test_portfolio_requires_login(method, url, body, headers):
    response = TestClient(app).request(method, url, headers=headers, **body)
    assert response.status_code == 401
