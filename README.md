# Resume Screening System (Basic ATS)

A simple AI/ML web application that analyzes resume text against a job role and predicts whether the candidate is a good fit. Built as a college-level project using Python, scikit-learn, and plain HTML/CSS/JS.

---

## What It Does

- Predicts **Selected / Not Selected** for a given job role
- Shows a **match score** (0–100%) with an animated progress bar
- Lists **matched skills** and **missing skills** as tags
- Rates **resume strength** — Strong, Moderate, or Needs Improvement
- Checks **resume length** — Too Short, Good Length, or Too Long
- Highlights **matched keywords** directly in the resume preview
- Gives **personalized suggestions** based on missing skills
- Lets you **compare two job roles** side by side
- Supports **dark mode** with preference saved in the browser

---

## Project Structure

```
resume-screening/
│
├── dataset.csv           # Training data (resume text, job role, selected label)
├── train_model.py        # Trains and saves the ML model
├── app.py                # Pure Python HTTP server (no Flask)
├── utils.py              # All ML helper functions
│
├── templates/
│   └── index.html        # Main frontend page
│
├── static/
│   ├── style.css         # Styling with light/dark theme support
│   └── script.js         # Frontend logic (fetch, render, dark mode)
│
├── model.pkl             # Saved Logistic Regression model
├── tfidf.pkl             # Saved TF-IDF vectorizer
├── label_encoder.pkl     # Saved label encoder
│
└── README.md
```

---

## Tech Stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Backend  | Python 3 — `http.server` (stdlib) |
| ML       | scikit-learn, pandas, numpy       |
| Frontend | HTML, CSS, JavaScript (vanilla)   |

No Flask, no React, no external web frameworks.

---

## Supported Job Roles

| Role             | Key Skills Checked                                                    |
|------------------|-----------------------------------------------------------------------|
| Data Analyst     | Python, SQL, Excel, Statistics, Tableau, Power BI, Pandas, NumPy     |
| Web Developer    | HTML, CSS, JavaScript, React, Node.js, Bootstrap, PHP, MongoDB       |
| Java Developer   | Java, Spring Boot, MySQL, REST API, Hibernate, Maven, OOP            |
| Python Developer | Python, Django, Flask, REST API, PostgreSQL, Docker, Git, FastAPI    |

---

## How to Run

### Step 1 — Install dependencies

```bash
pip install pandas scikit-learn numpy
```

### Step 2 — Train the model

Run this once to generate the three `.pkl` files:

```bash
python train_model.py
```

Expected output:
```
Accuracy: 100.0 %

Classification Report:
              precision    recall  f1-score   support
          No       1.00      1.00      1.00         6
         Yes       1.00      1.00      1.00        10

Model saved successfully!
```

### Step 3 — Start the server

```bash
python app.py
```

Then open your browser and go to:

```
http://localhost:5000
```

Press `Ctrl+C` to stop the server.

---

## API Endpoints

### `POST /predict`

Analyzes a resume against a single job role.

**Request body:**
```json
{
  "resume_text": "Python, SQL, Data Analysis, Pandas, Tableau",
  "job_role": "Data Analyst"
}
```

**Response:**
```json
{
  "decision": "Yes",
  "match_score": 87.45,
  "feedback": "Your resume matches the job role well.",
  "matched_skills": ["python", "sql", "pandas", "tableau", "data analysis"],
  "missing_skills": ["statistics", "power bi", "numpy", "visualization", "excel"],
  "strength": "Moderate Resume",
  "tips": ["Consider learning: statistics, power bi, numpy.", "Include personal projects or assignments related to the role."],
  "word_count": 8,
  "length_label": "Too Short"
}
```

---

### `POST /compare`

Compares a resume against two job roles side by side.

**Request body:**
```json
{
  "resume_text": "Python, SQL, Data Analysis, Pandas",
  "role1": "Data Analyst",
  "role2": "Python Developer"
}
```

**Response:**
```json
{
  "role1": { "name": "Data Analyst", "match_score": 82.1, "decision": "Yes", ... },
  "role2": { "name": "Python Developer", "match_score": 54.3, "decision": "No", ... }
}
```

---

## How the ML Pipeline Works

```
Resume Text + Job Role
        ↓
   Text Cleaning (lowercase, remove special chars)
        ↓
   Combined Input = cleaned_resume + " " + job_role
        ↓
   TF-IDF Vectorizer (max 500 features)
        ↓
   Logistic Regression Model
        ↓
   predict()  →  Selected / Not Selected
   predict_proba()  →  Match Score %
```

The dataset has 80 rows covering 4 job roles with both matching and non-matching resumes. The model is trained with an 80/20 train-test split.

---

## Example Usage

### Matching Resume

```
Resume:  Python, SQL, Data Analysis, Pandas, Tableau, Excel
Role:    Data Analyst

Decision     : ✅ Selected
Match Score  : 87.45%
Strength     : Strong Resume
Length       : Too Short (8 words)

Matched Skills : python, sql, excel, data analysis, tableau, pandas
Missing Skills : statistics, power bi, numpy, visualization

Suggestions:
  - Consider learning: statistics, power bi, numpy.
  - Include personal projects or assignments related to the role.
  - Use clear keywords that match the job description.
```

### Non-Matching Resume

```
Resume:  Cooking, Painting, Dancing, Gardening
Role:    Web Developer

Decision     : ❌ Not Selected
Match Score  : 12.30%
Strength     : Needs Improvement

Matched Skills : (none)
Missing Skills : html, css, javascript, react, node.js

Suggestions:
  - Add more relevant technical skills to your resume.
  - Consider learning: html, css, javascript.
  - Include personal projects or assignments related to the role.
```

---

## Frontend Features

- Two-column layout on desktop, single column on mobile
- Dark mode toggle (top-right) — preference saved in `localStorage`
- Animated match score progress bar
- Color-coded skill tags (green = matched, red = missing)
- Keyword highlighting in resume preview
- Side-by-side role comparison with a "Better Match" badge

---

## Notes

- The dataset is small and manually created for demonstration purposes
- The model is trained on a simple dataset — accuracy may vary on real-world resumes
- This project is meant for learning and is not production-ready
- No external web framework is used — the server runs entirely on Python's built-in `http.server`
