from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import openai
import asyncio
from typing import Dict
import os
import json

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

openai.api_key = os.getenv("OPENAI_API_KEY")

class TextRequest(BaseModel):
    text: str

class RephraseResponse(BaseModel):
    professional: str
    casual: str
    polite: str
    social_media: str

@app.post("/rephrase", response_model=RephraseResponse)
async def rephrase_text(request: TextRequest):
    try:
        styles = {
            "professional": "Rephrase this text in a professional, formal business tone",
            "casual": "Rephrase this text in a casual, friendly tone",
            "polite": "Rephrase this text in a very polite, courteous tone",
            "social_media": "Rephrase this text in a social media style with emojis"
        }
        
        results = {}
        
        for style, prompt in styles.items():
            response = await openai.ChatCompletion.acreate(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": prompt},
                    {"role": "user", "content": request.text}
                ],
                max_tokens=150,
                temperature=0.7
            )
            results[style] = response.choices[0].message.content.strip()
        
        return RephraseResponse(
            professional=results["professional"],
            casual=results["casual"],
            polite=results["polite"],
            social_media=results["social_media"]
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/rephrase-stream")
async def rephrase_text_stream(request: TextRequest):
    async def generate():
        try:
            styles = {
                "professional": "Rephrase this text in a professional, formal business tone",
                "casual": "Rephrase this text in a casual, friendly tone",
                "polite": "Rephrase this text in a very polite, courteous tone",
                "social_media": "Rephrase this text in a social media style with emojis"
            }
            
            for style, prompt in styles.items():
                yield f"data: {json.dumps({'type': 'start', 'style': style})}\n\n"
                
                response = await openai.ChatCompletion.acreate(
                    model="gpt-3.5-turbo",
                    messages=[
                        {"role": "system", "content": prompt},
                        {"role": "user", "content": request.text}
                    ],
                    max_tokens=150,
                    temperature=0.7,
                    stream=True
                )
                
                content = ""
                async for chunk in response:
                    if chunk.choices[0].delta.get("content"):
                        token = chunk.choices[0].delta.content
                        content += token
                        yield f"data: {json.dumps({'type': 'token', 'style': style, 'content': content})}\n\n"
                
                yield f"data: {json.dumps({'type': 'complete', 'style': style, 'content': content})}\n\n"
            
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
        
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"
    
    return StreamingResponse(generate(), media_type="text/plain")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)