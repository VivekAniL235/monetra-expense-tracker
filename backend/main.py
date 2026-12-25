import os
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Literal

import psycopg
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from pwdlib import PasswordHash
from pydantic import BaseModel, EmailStr, Field, field_validator

load_dotenv()

DB_CONFIG = {
    "host": os.getenv("DB_HOST"),
    "port": os.getenv("DB_PORT"),
    "dbname": os.getenv("DB_NAME"),
    "user": os.getenv("DB_USER"),
    "password": os.getenv("DB_PASSWORD"),
}

SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    raise RuntimeError("SECRET_KEY is missing. Add it to your backend .env file.")

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
password_hash = PasswordHash.recommended()
bearer_scheme = HTTPBearer()


def get_connection():
    return psycopg.connect(**DB_CONFIG)


@asynccontextmanager
async def lifespan(app: FastAPI):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id SERIAL PRIMARY KEY,
                    email VARCHAR(255) UNIQUE NOT NULL,
                    hashed_password TEXT NOT NULL,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """)
            cur.execute("""
                CREATE TABLE IF NOT EXISTS expenses (
                    id SERIAL PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    amount NUMERIC(12, 2) NOT NULL,
                    category VARCHAR(100) NOT NULL,
                    date DATE NOT NULL
                )
            """)
            cur.execute("""
                ALTER TABLE expenses
                ADD COLUMN IF NOT EXISTS user_id INTEGER
                REFERENCES users(id) ON DELETE CASCADE
            """)
            cur.execute("""
                CREATE INDEX IF NOT EXISTS idx_expenses_user_id
                ON expenses(user_id)
            """)
    yield


app = FastAPI(title="Monetra API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class Expense(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    category: Literal["Food", "Travel", "Shopping", "Education", "Other"]
    date: date

    @field_validator("name")
    @classmethod
    def clean_name(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Expense name cannot be empty")
        return value


def create_access_token(user_id: int):
    expires = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )
    return jwt.encode(
        {"sub": str(user_id), "exp": expires},
        SECRET_KEY,
        algorithm=ALGORITHM,
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
):
    try:
        payload = jwt.decode(
            credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM]
        )
        user_id = int(payload["sub"])
    except (JWTError, ValueError, KeyError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, email, created_at FROM users WHERE id = %s",
                (user_id,),
            )
            user = cur.fetchone()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found",
        )
    return {"id": user[0], "email": user[1], "created_at": user[2]}


def format_expense(row):
    return {
        "id": row[0],
        "name": row[1],
        "amount": float(row[2]),
        "category": row[3],
        "date": row[4].isoformat(),
    }


@app.get("/")
def home():
    return {"message": "Monetra API is running!"}


@app.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest):
    email = str(data.email).lower().strip()
    hashed_password = password_hash.hash(data.password)

    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO users (email, hashed_password)
                    VALUES (%s, %s)
                    RETURNING id, email
                """, (email, hashed_password))
                user = cur.fetchone()

                # Assign old pre-authentication expenses to the first account only.
                cur.execute("SELECT COUNT(*) FROM users")
                if cur.fetchone()[0] == 1:
                    cur.execute(
                        "UPDATE expenses SET user_id = %s WHERE user_id IS NULL",
                        (user[0],),
                    )
    except psycopg.errors.UniqueViolation:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    return {
        "message": "Account created successfully",
        "access_token": create_access_token(user[0]),
        "token_type": "bearer",
        "user": {"id": user[0], "email": user[1]},
    }


@app.post("/auth/login")
def login(data: LoginRequest):
    email = str(data.email).lower().strip()
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, email, hashed_password FROM users WHERE email = %s",
                (email,),
            )
            user = cur.fetchone()

    if user is None or not password_hash.verify(data.password, user[2]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    return {
        "message": "Login successful",
        "access_token": create_access_token(user[0]),
        "token_type": "bearer",
        "user": {"id": user[0], "email": user[1]},
    }


@app.get("/auth/me")
def get_me(current_user=Depends(get_current_user)):
    return {
        "user": {
            "id": current_user["id"],
            "email": current_user["email"],
            "created_at": current_user["created_at"].isoformat(),
        }
    }


@app.post("/auth/change-password")
def change_password(
    data: ChangePasswordRequest,
    current_user=Depends(get_current_user),
):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT hashed_password FROM users WHERE id = %s",
                (current_user["id"],),
            )
            row = cur.fetchone()

            if row is None or not password_hash.verify(data.current_password, row[0]):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Current password is incorrect",
                )

            if data.current_password == data.new_password:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="New password must be different from the current password",
                )

            new_hash = password_hash.hash(data.new_password)
            cur.execute(
                "UPDATE users SET hashed_password = %s WHERE id = %s",
                (new_hash, current_user["id"]),
            )

    return {"message": "Password changed successfully. Please log in again."}


@app.get("/expenses")
def get_expenses(current_user=Depends(get_current_user)):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, name, amount, category, date
                FROM expenses
                WHERE user_id = %s
                ORDER BY date DESC, id DESC
            """, (current_user["id"],))
            rows = cur.fetchall()
    return {"expenses": [format_expense(row) for row in rows]}


@app.post("/expenses")
def add_expense(expense: Expense, current_user=Depends(get_current_user)):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO expenses (name, amount, category, date, user_id)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id, name, amount, category, date
            """, (
                expense.name, expense.amount, expense.category,
                expense.date, current_user["id"]
            ))
            row = cur.fetchone()
    return {
        "message": "Expense added successfully!",
        "expense": format_expense(row),
    }


@app.put("/expenses/{expense_id}")
def update_expense(
    expense_id: int,
    expense: Expense,
    current_user=Depends(get_current_user),
):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                UPDATE expenses
                SET name = %s, amount = %s, category = %s, date = %s
                WHERE id = %s AND user_id = %s
                RETURNING id, name, amount, category, date
            """, (
                expense.name, expense.amount, expense.category, expense.date,
                expense_id, current_user["id"]
            ))
            row = cur.fetchone()

    if row is None:
        raise HTTPException(status_code=404, detail="Expense not found")
    return {
        "message": "Expense updated successfully!",
        "expense": format_expense(row),
    }


@app.delete("/expenses/{expense_id}")
def delete_expense(expense_id: int, current_user=Depends(get_current_user)):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                DELETE FROM expenses
                WHERE id = %s AND user_id = %s
                RETURNING id
            """, (expense_id, current_user["id"]))
            row = cur.fetchone()

    if row is None:
        raise HTTPException(status_code=404, detail="Expense not found")
    return {"message": "Expense deleted successfully!"}
