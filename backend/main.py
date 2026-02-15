"""
Sheetsense - AI-Powered Excel Reporting Platform
Main FastAPI Application
"""

import logging
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from contextlib import asynccontextmanager

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from schemas import (
    UserRegister,
    UserLogin,
    TokenResponse,
    ReportResponse,
    ErrorResponse,
    ReportListItem,
)
from services.auth import AuthService
from services.ai_engine import AIEngine
from services.report_processor import ReportProcessor

logger = logging.getLogger(__name__)

EXPORTS_DIR = Path(os.getenv("EXPORTS_DIR", "./exports"))
EXPORTS_DIR.mkdir(parents=True, exist_ok=True)

DATABASE: dict = {"users": {}, "reports": {}}


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Sheetsense backend starting...")
    yield
    logger.info("Sheetsense backend shutting down...")


app = FastAPI(
    title="Sheetsense API",
    description="AI-Powered Excel Reporting Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

auth_service = AuthService(DATABASE)


# ──────────────────────────── AUTH ROUTES ────────────────────────────


@app.post("/auth/register", response_model=TokenResponse, tags=["Authentication"])
async def register(user: UserRegister):
    """Register a new user account."""
    if user.email in DATABASE["users"]:
        raise HTTPException(status_code=409, detail="Email already registered")
    
    hashed = auth_service.hash_password(user.password)
    DATABASE["users"][user.email] = {
        "email": user.email,
        "name": user.name,
        "password_hash": hashed,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    token = auth_service.create_token(user.email)
    return TokenResponse(
        access_token=token,
        user={"email": user.email, "name": user.name},
    )


@app.post("/auth/login", response_model=TokenResponse, tags=["Authentication"])
async def login(credentials: UserLogin):
    """Authenticate and receive a JWT token."""
    user = DATABASE["users"].get(credentials.email)
    if not user or not auth_service.verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = auth_service.create_token(credentials.email)
    return TokenResponse(
        access_token=token,
        user={"email": credentials.email, "name": user["name"]},
    )


@app.get("/auth/me", tags=["Authentication"])
async def get_current_user(email: str = Depends(auth_service.get_current_user)):
    """Get current authenticated user info."""
    user = DATABASE["users"].get(email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"email": user["email"], "name": user["name"]}


# ──────────────────────────── REPORTS ROUTES ────────────────────────────


@app.post("/reports/process", response_model=ReportResponse, tags=["Reports"])
async def process_report(
    file: UploadFile = File(...),
    x_ai_token: str = Header(..., alias="X-AI-Token"),
    x_ai_provider: str = Header("openai", alias="X-AI-Provider"),
    x_ai_model: str = Header("gpt-4o-mini", alias="X-AI-Model"),
    email: str = Depends(auth_service.get_current_user),
):
    """
    Upload an Excel file and generate an AI-enhanced report.
    
    The AI analyzes the data schema and generates a Python script
    that creates a professional Excel report with native charts.
    """
    if not file.filename or not file.filename.endswith((".xlsx", ".xls", ".csv")):
        raise HTTPException(status_code=400, detail="Please upload an .xlsx, .xls, or .csv file")

    report_id = str(uuid.uuid4())

    try:
        processor = ReportProcessor(EXPORTS_DIR)
        contents = await file.read()
        
        # Step 1: Read and analyze the file
        df, schema_info = processor.analyze_file(contents, file.filename)

        # Step 2: Send schema to AI and get generated code
        ai_engine = AIEngine(
            api_key=x_ai_token,
            provider=x_ai_provider,
            model=x_ai_model,
        )
        generated_code, ai_summary = await ai_engine.generate_report_code(schema_info)

        # Step 3: Execute the generated code safely
        output_path = EXPORTS_DIR / f"{report_id}.xlsx"
        exec_result = processor.execute_report_code(generated_code, df, output_path)

        # Store report metadata
        report_meta = {
            "id": report_id,
            "user": email,
            "original_filename": file.filename,
            "schema": schema_info,
            "ai_summary": ai_summary,
            "generated_code": generated_code,
            "status": "completed" if exec_result["success"] else "failed",
            "error": exec_result.get("error"),
            "created_at": datetime.now(timezone.utc).isoformat(),
            "row_count": len(df),
            "col_count": len(df.columns),
        }
        DATABASE["reports"][report_id] = report_meta

        if not exec_result["success"]:
            raise HTTPException(
                status_code=500,
                detail=f"Report generation failed: {exec_result['error']}",
            )

        return ReportResponse(
            report_id=report_id,
            status="completed",
            filename=f"{report_id}.xlsx",
            ai_summary=ai_summary,
            schema=schema_info,
            row_count=len(df),
            col_count=len(df.columns),
            generated_code=generated_code,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Report processing failed")
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@app.get("/reports", response_model=list[ReportListItem], tags=["Reports"])
async def list_reports(email: str = Depends(auth_service.get_current_user)):
    """List all reports for the current user."""
    user_reports = [
        ReportListItem(**{k: v for k, v in r.items() if k in ReportListItem.model_fields})
        for r in DATABASE["reports"].values()
        if r["user"] == email
    ]
    return sorted(user_reports, key=lambda r: r.created_at, reverse=True)


@app.get("/reports/{report_id}/download", tags=["Reports"])
async def download_report(
    report_id: str,
    email: str = Depends(auth_service.get_current_user),
):
    """Download the generated Excel report."""
    report = DATABASE["reports"].get(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report["user"] != email:
        raise HTTPException(status_code=403, detail="Access denied")

    file_path = EXPORTS_DIR / f"{report_id}.xlsx"
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Report file not found")

    return FileResponse(
        path=str(file_path),
        filename=f"Sheetsense_{report['original_filename']}",
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )


@app.get("/reports/{report_id}", tags=["Reports"])
async def get_report(
    report_id: str,
    email: str = Depends(auth_service.get_current_user),
):
    """Get report metadata and AI analysis."""
    report = DATABASE["reports"].get(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report["user"] != email:
        raise HTTPException(status_code=403, detail="Access denied")
    return report


@app.get("/health", tags=["System"])
async def health_check():
    return {"status": "healthy", "version": "1.0.0", "timestamp": datetime.now(timezone.utc).isoformat()}
