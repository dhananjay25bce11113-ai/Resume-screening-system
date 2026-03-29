import json
import pickle
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from utils import (clean_text, get_missing_skills, get_matched_skills,
                   get_match_score, get_resume_strength, get_resume_tips,
                   get_word_count_label, role_keywords)

with open("model.pkl", "rb") as f:
    model = pickle.load(f)

with open("tfidf.pkl", "rb") as f:
    tfidf = pickle.load(f)

with open("label_encoder.pkl", "rb") as f:
    label_encoder = pickle.load(f)


def run_prediction(resume_text, job_role):
    cleaned = clean_text(resume_text)
    combined = cleaned + " " + job_role.lower()
    vector = tfidf.transform([combined])

    prediction_encoded = model.predict(vector)[0]
    prediction = label_encoder.inverse_transform([prediction_encoded])[0]

    match_score = get_match_score(model, tfidf, combined, job_role, label_encoder)
    matched = get_matched_skills(resume_text, job_role)
    missing = get_missing_skills(resume_text, job_role)
    total = len(role_keywords.get(job_role, []))
    strength = get_resume_strength(len(matched), total)
    tips = get_resume_tips(missing)
    word_count, length_label = get_word_count_label(resume_text)

    feedback = (
        "Your resume matches the job role well."
        if prediction == "Yes"
        else "Your resume lacks some required skills for this role."
    )

    return {
        "decision": prediction,
        "match_score": match_score,
        "feedback": feedback,
        "matched_skills": matched,
        "missing_skills": missing,
        "strength": strength,
        "tips": tips,
        "word_count": word_count,
        "length_label": length_label
    }


class Handler(BaseHTTPRequestHandler):

    def log_message(self, format, *args):
        print(f"  {self.address_string()} - {args[0]} {args[1]}")

    def send_json(self, data, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def serve_file(self, filepath, content_type):
        if not os.path.exists(filepath):
            self.send_response(404)
            self.end_headers()
            return
        with open(filepath, "rb") as f:
            body = f.read()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length)
        return json.loads(body)

    def do_GET(self):
        routes = {
            "/": ("templates/index.html", "text/html; charset=utf-8"),
            "/index.html": ("templates/index.html", "text/html; charset=utf-8"),
            "/static/style.css": ("static/style.css", "text/css"),
            "/static/script.js": ("static/script.js", "application/javascript"),
        }
        if self.path in routes:
            self.serve_file(*routes[self.path])
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        try:
            data = self.read_json_body()
        except (json.JSONDecodeError, ValueError):
            self.send_json({"error": "Invalid JSON."}, 400)
            return

        if self.path == "/predict":
            resume_text = data.get("resume_text", "").strip()
            job_role = data.get("job_role", "").strip()

            if not resume_text or not job_role:
                self.send_json({"error": "Please provide both resume text and job role."}, 400)
                return

            self.send_json(run_prediction(resume_text, job_role))

        elif self.path == "/compare":
            resume_text = data.get("resume_text", "").strip()
            role1 = data.get("role1", "").strip()
            role2 = data.get("role2", "").strip()

            if not resume_text or not role1 or not role2:
                self.send_json({"error": "Please provide resume text and two job roles."}, 400)
                return

            if role1 == role2:
                self.send_json({"error": "Please select two different job roles to compare."}, 400)
                return

            result1 = run_prediction(resume_text, role1)
            result2 = run_prediction(resume_text, role2)

            self.send_json({
                "role1": {"name": role1, **result1},
                "role2": {"name": role2, **result2}
            })

        else:
            self.send_response(404)
            self.end_headers()


if __name__ == "__main__":
    server = HTTPServer(("localhost", 5000), Handler)
    print("Server running at http://localhost:5000")
    print("Press Ctrl+C to stop.\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
