# CIN & LLPIN Checker

A responsive, offline **CIN & LLPIN format validator and decoder** built with **React**, **FastAPI**, and plain **CSS**.

> **Important — Format Validation vs. Live MCA Verification:**
> This tool validates syntax, dates, and predefined MCA code mappings locally using Python regular expressions. It does **not** connect to the Ministry of Corporate Affairs (MCA21) database, and therefore does **not** verify whether a company or LLP actually exists, is active/struck off, or matches a legal name.

## Features

- **Batch validation:** Paste multiple CINs and LLPINs (one per line). Blank lines are ignored; lowercase input is normalized to uppercase automatically with a warning note.
- **Automatic identification & pinpoint errors:** Detects whether each line is a CIN, LLPIN, or unknown format, reporting exact positional and rule-based errors (e.g., invalid listing flag, unknown state/UT code, out-of-range incorporation year, unknown company type, all-zero serial/registration number, missing LLPIN hyphen, internal whitespace, invalid characters, or wrong length).
- **CIN decoding:** Extracts Listing Status (`Listed`/`Unlisted`), State/UT code and name (including legacy/updated aliases such as `UR`/`UT`, `TG`/`TS`, `OR`/`OD`), Incorporation Year, 5-digit Industry Code with NIC-2004 division mapping, Company Type code and name, and 6-digit Registration Number.
- **LLPIN handling:** Identified separately (`^[A-Z]{3}-\d{4}$`). Company-specific fields are marked **N/A**, and the 4-digit serial is shown under Registration Number as LLP sequential.
- **Summary counts & filtering:** Interactive cards display **Total, Valid Format, Invalid, Companies, LLPs, Listed, and Unlisted**. Click any card or filter pill (plus live text search) to slice the table.
- **Results table:** Responsive horizontally scrollable table with sticky Identifier column on larger screens, clear status badges, and exact error/warning lists per row.
- **Clear & Download CSV:** Clear input/results in one click, or export all or filtered rows to an RFC-4180 CSV with spreadsheet formula-injection protection.
- **Format & Code Guide:** Collapsible reference panel showing CIN/LLPIN anatomy and searchable State, Company Type, and NIC-2004 division tables served directly from `/api/reference`.
- **Zero database, authentication, or AI:** Completely stateless and local.

## Project Structure

```text
File_Sure_Project/
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py         # FastAPI endpoints (/api/health, /api/reference, /api/validate)
│   │   ├── mappings.py     # Predefined MCA state, company type, and NIC-2004 mappings
│   │   ├── schemas.py      # Pydantic request/response models
│   │   └── validator.py    # Regex validation, positional diagnostics, and batch summary
│   └── tests/
│       └── test_validator.py
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js      # Proxies /api to http://127.0.0.1:8000 in dev
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api.js
        ├── index.css
        ├── utils/csv.js
        └── components/
            ├── Header.jsx
            ├── NoticeBanner.jsx
            ├── InputPanel.jsx
            ├── SummaryCards.jsx
            ├── ResultsTable.jsx
            └── ReferenceGuide.jsx
```

## Quick Setup

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** (with `npm`)

### 1. Start the FastAPI Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API runs at `http://127.0.0.1:8000` (interactive OpenAPI docs at `http://127.0.0.1:8000/docs`).

Run the backend test suite:

```bash
cd backend
python -m unittest discover -s tests -t . -v
```

### 2. Start the React Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. In development, Vite proxies all `/api/*` requests directly to `http://127.0.0.1:8000`.

### Optional: Production Build

```bash
cd frontend
npm run build
```

If hosting the frontend on a different origin from the backend, set `VITE_API_BASE_URL` (e.g. `https://api.example.com`) before running `npm run build`, and update `allow_origins` in `backend/app/main.py`.
