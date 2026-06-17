# 🛡️ UrduGuard Moderation Suite (Mutakallim Edition)

An advanced, production-grade Urdu NLP moderation system specialized in **violence-incitation detection** for social media feeds. The system combines a **FastAPI + Python** backend carrying the hierarchical NLP analysis pipeline with a **Vite + React** frontend styled as a classic Windows 95/98 desktop application.

Inspired by retro Urdu computing frameworks like **Mutakallim**, this suite includes an interactive touchscreen-style **On-Screen Urdu Keyboard (`اردو کی بورڈ`)** and an interactive **Microsoft Agent Genie Assistant** to assist human-in-the-loop audit actions.

---

## 🚀 Key Features

* **11-Phase NLP Pipeline**: Complete production workflow spanning input validation, script verification (Nastaliq, Roman, Mixed), entity/target tagging, Level-1 binary classification, Verification exclusions (for news reports or scripture quotes), Level-2 fine-grained categorization, LIME attribution, confidence scoring, and human escalation.
* **Classic Windows 98 GUI**: A retro skeuomorphic frame environment with beveled window edges, menu dropdown lists (`File`, `Action`, `Options`, `Help`), and bottom status bars tracking processing rates.
* **On-Screen Urdu Keypad (`اردو کی بورڈ`)**: An interactive virtual keypad that supports insertion of Urdu characters directly at the cursor selection point inside the text box, including Space, Backspace, and quick-inputs for common moderation test phrases.
* **Genie Audit Agent (`🧞`)**: An interactive assistant that details processing steps and warns moderators about threat levels via retro speech balloons.
* **LIME Feature Heatmaps**: Displays token-level classification influence weights dynamically on hover (Red highlights represent threat triggers; green highlights represent report exclusions).
* **Interactive SVG Charts**: Renders active Daily scan volume trends and Level-2 motivational spreads using grid-aligned SVG graphs.
* **Human-in-the-Loop Moderation Queue**: Triage cases flagged for review, submit resolution notes, and apply direct label overrides.

---

## 🛠️ Tech Stack

### Backend
* **Python 3.8+**
* **FastAPI** (API routing)
* **Uvicorn** (Asynchronous backend server hosting)
* **Pydantic** (Output JSON schema validation checks)

### Frontend
* **React 18**
* **Vite** (Module bundling and dev server)
* **Lucide React** (Retro-style pixelated icon mappings)
* **Canvas Confetti** (Audit completion feedback)
* **Vanilla CSS** (Windows Classic skeuomorphic design rules)

---

## ⚙️ Installation & Booting

### Windows (Quick Boot)
Simply double-click the **`run_servers.bat`** file in the root workspace directory. It will:
1. Create a Python virtual environment (`.venv`) inside the `backend` folder.
2. Install pip dependencies listed in `requirements.txt`.
3. Start the FastAPI backend on `http://127.0.0.1:8000`.
4. Launch the Vite dev server and automatically open your browser to **`http://localhost:3000`**.

### Manual Boot

#### 1. Start the Backend API Server
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows use: .venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

#### 2. Start the Frontend React UI
```bash
npm install
npm run dev
```
Open **`http://localhost:3000`** in your browser.
