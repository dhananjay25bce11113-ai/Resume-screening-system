import re

role_keywords = {
    "Data Analyst": ["python", "sql", "excel", "data analysis", "statistics", "tableau", "power bi", "pandas", "numpy", "visualization"],
    "Web Developer": ["html", "css", "javascript", "react", "node.js", "bootstrap", "php", "jquery", "mongodb", "rest api"],
    "Java Developer": ["java", "spring", "spring boot", "mysql", "rest api", "hibernate", "maven", "oop", "microservices", "junit"],
    "Python Developer": ["python", "django", "flask", "rest api", "postgresql", "mysql", "git", "docker", "fastapi", "sqlalchemy"],
}

def clean_text(text):
    text = text.lower()
    text = re.sub(r'[^a-z0-9\s\.\+\#]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def get_matched_skills(resume_text, job_role):
    if job_role not in role_keywords:
        return []
    resume_lower = resume_text.lower()
    return [skill for skill in role_keywords[job_role] if skill in resume_lower]

def get_missing_skills(resume_text, job_role):
    if job_role not in role_keywords:
        return []
    resume_lower = resume_text.lower()
    return [skill for skill in role_keywords[job_role] if skill not in resume_lower]

def get_resume_strength(matched_count, total_keywords):
    if total_keywords == 0:
        return "Unknown"
    ratio = matched_count / total_keywords
    if ratio >= 0.7:
        return "Strong Resume"
    elif ratio >= 0.4:
        return "Moderate Resume"
    else:
        return "Needs Improvement"

def get_resume_tips(missing_skills):
    tips = []
    if len(missing_skills) >= 5:
        tips.append("Add more relevant technical skills to your resume.")
    if len(missing_skills) > 0:
        tips.append(f"Consider learning: {', '.join(missing_skills[:3])}.")
    tips.append("Include personal projects or assignments related to the role.")
    tips.append("Use clear keywords that match the job description.")
    if len(missing_skills) == 0:
        tips.append("Great skill coverage! Focus on adding project experience.")
    return tips

def get_word_count_label(resume_text):
    count = len(resume_text.split())
    if count < 50:
        return count, "Too Short"
    elif count <= 300:
        return count, "Good Length"
    else:
        return count, "Too Long"

def get_match_score(model, tfidf, resume_text, job_role, label_encoder):
    cleaned = clean_text(resume_text)
    vector = tfidf.transform([cleaned])
    proba = model.predict_proba(vector)[0]
    classes = list(label_encoder.classes_)
    if "Yes" in classes:
        yes_index = classes.index("Yes")
        return round(proba[yes_index] * 100, 2)
    return 0.0
