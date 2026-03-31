from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .auth import register, login
from .auth.verify.register_verify import router as register_verify_router
from .auth.verify.login_verify import router as login_verify_router
from .auth import recovery, cross_device

app = FastAPI(title="Privacy-Preserving Authentication")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://privacy-auth-frontend.onrender.com",
        "http://localhost:3000", 
        "http://localhost:3001",
        "http://192.168.0.103:3000",
        "http://192.168.0.103:3001"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(register.router)
app.include_router(login.router)
app.include_router(register_verify_router)
app.include_router(login_verify_router)
app.include_router(recovery.router)
app.include_router(cross_device.router)


@app.get("/health")
async def health_check():
    return {"status": "ok"}
