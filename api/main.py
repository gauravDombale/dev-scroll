from __future__ import annotations

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes.cards import router as cards_router
from api.routes.feed import router as feed_router
from api.routes.user import router as user_router


load_dotenv()

app = FastAPI(title="DevScroll API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(feed_router)
app.include_router(cards_router)
app.include_router(user_router)


@app.get("/health")
def health() -> dict:
    return {"ok": True, "service": "devscroll-api"}
