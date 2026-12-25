# Monetra — Personal Expense Tracker

A full-stack personal finance application built to help users track expenses, manage spending and understand their financial habits.

## Features

- Secure user registration and login
- JWT-based authentication
- Add, edit and delete expenses
- Categorise transactions
- Search and filter expenses
- Monthly spending overview
- Interactive spending analytics
- CSV expense export
- Dark and light themes
- Account profile and password management

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Styling | CSS |
| Icons | Lucide React |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| Authentication | JWT |
| Password Security | Argon2 |
| Version Control | Git, GitHub |

## Project Structure

```text
monetra-expense-tracker/
├── backend/
│   └── main.py
├── expense-tracker-react/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── App.jsx
│       ├── App.css
│       └── main.jsx
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/VivekAnil235/monetra-expense-tracker.git
cd monetra-expense-tracker
```

### 2. Configure the backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install fastapi uvicorn "psycopg[binary]" python-dotenv "python-jose[cryptography]" "pwdlib[argon2]" email-validator
```

Create a `.env` file with your own PostgreSQL credentials and secret key:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=expense_tracker
DB_USER=postgres
DB_PASSWORD=YOUR_PASSWORD
SECRET_KEY=YOUR_SECRET_KEY
```

Start the backend:

```bash
uvicorn main:app --reload
```

Backend documentation: `http://127.0.0.1:8000/docs`

### 3. Configure the frontend

Open another terminal:

```bash
cd expense-tracker-react
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Security

- Passwords are hashed using Argon2.
- API endpoints use JWT authentication.
- Environment variables and credentials are excluded from version control.
- User expense records are isolated by authenticated account.


## Application Screenshots

### Dashboard
![Monetra Dashboard](screenshots/dashboard.png)

### Transactions
![Monetra Transactions](screenshots/transactions.png)

### Analytics
![Monetra Analytics](screenshots/analytics.png)

### Account Settings
![Monetra Account](screenshots/account.png)

## System Architecture

![Monetra System Architecture](screenshots/architecture.png)


## Author

**Vivek Anil**

B.Tech — Artificial Intelligence and Data Science

GitHub: [@VivekAnil235](https://github.com/VivekAnil235)

---

Built as a full-stack project to explore modern web development, backend engineering, database integration and authentication.
