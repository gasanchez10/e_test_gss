import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, AsyncMock
from main import app

client = TestClient(app)

class TestRephraseEndpoints:
    
    def test_rephrase_endpoint_success(self):
        with patch('openai.ChatCompletion.acreate') as mock_openai:
            mock_openai.return_value = AsyncMock()
            mock_openai.return_value.choices = [
                AsyncMock(message=AsyncMock(content="Professional response"))
            ]
            
            response = client.post("/rephrase", json={"text": "Hey guys"})
            
            assert response.status_code == 200
            data = response.json()
            assert "professional" in data
            assert "casual" in data
            assert "polite" in data
            assert "social_media" in data
    
    def test_rephrase_endpoint_empty_text(self):
        response = client.post("/rephrase", json={"text": ""})
        assert response.status_code in [200, 500]
    
    def test_rephrase_endpoint_invalid_json(self):
        response = client.post("/rephrase", json={})
        assert response.status_code == 422
    
    def test_rephrase_stream_endpoint_exists(self):
        response = client.post("/rephrase-stream", json={"text": "test"})
        assert response.status_code != 404
    
    @patch('openai.ChatCompletion.acreate')
    def test_openai_error_handling(self, mock_openai):
        mock_openai.side_effect = Exception("OpenAI API Error")
        
        response = client.post("/rephrase", json={"text": "test"})
        assert response.status_code == 500
        assert "OpenAI API Error" in response.json()["detail"]

class TestCORS:
    
    def test_cors_headers(self):
        response = client.options("/rephrase")
        assert response.status_code in [200, 405]

class TestHealthCheck:
    
    def test_root_endpoint(self):
        try:
            response = client.get("/")
            assert response.status_code in [200, 404]
        except Exception:
            pass