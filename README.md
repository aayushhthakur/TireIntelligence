# TyreAI — Multi-Agent Recommendation Engine

AI-powered tyre recommendations built on 6 analytical dimensions: Geography, Behaviour, Climate, Vehicle Dynamics, Infrastructure, and Tyre DNA.

## Stack

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: FastAPI (Python)
- **AI**: Google Gemini + Groq (fallback)

## Project Structure

```
tire-recommendation/
├── frontend/        # React/Vite app
│   ├── src/
│   └── vercel.json  # Vercel deployment config
├── backend/         # FastAPI server
│   ├── main.py
│   ├── agents/
│   ├── models.py
│   ├── database.py
│   └── requirements.txt
└── render.yaml      # Render deployment config
```

## Local Development

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # then fill in your API keys
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev                # runs on http://localhost:5176
```

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Google Gemini API key |
| `GROQ_API_KEY` | Groq API key (optional fallback) |

## Deployment

- **Backend** → [Render](https://render.com) (uses `render.yaml`)
- **Frontend** → [Vercel](https://vercel.com) (uses `frontend/vercel.json`, set root to `frontend/`)
