// ── Dark mode ──────────────────────────────────────────
(function () {
    const saved = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", saved);
    document.addEventListener("DOMContentLoaded", () => syncThemeIcon(saved));
})();

function toggleTheme() {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    syncThemeIcon(next);
}

function syncThemeIcon(theme) {
    const icon = document.getElementById("themeIcon");
    if (icon) icon.textContent = theme === "dark" ? "☀️" : "🌙";
}

// ── Analyze resume ─────────────────────────────────────
async function checkResume() {
    const resumeText = document.getElementById("resume").value.trim();
    const jobRole    = document.getElementById("role").value;
    const btn        = document.getElementById("checkBtn");

    clearError(btn);

    if (!resumeText) { showError(btn, "Please enter your resume text or skills."); return; }
    if (!jobRole)    { showError(btn, "Please select a job role."); return; }

    btn.disabled    = true;
    btn.textContent = "Analyzing...";

    try {
        const res  = await fetch("/predict", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ resume_text: resumeText, job_role: jobRole })
        });
        const data = await res.json();
        if (data.error) { showError(btn, data.error); return; }
        displayResult(data, jobRole, resumeText);
    } catch {
        showError(btn, "Something went wrong. Make sure the server is running.");
    } finally {
        btn.disabled    = false;
        btn.textContent = "Analyze Resume";
    }
}

function displayResult(data, jobRole, resumeText) {
    const selected = data.decision === "Yes";

    // Decision banner
    const banner = document.getElementById("decisionBanner");
    banner.className = "decision-banner " + (selected ? "banner-selected" : "banner-rejected");
    document.getElementById("decisionIcon").textContent = selected ? "✅" : "❌";
    document.getElementById("resDecision").textContent  = selected ? "Selected" : "Not Selected";
    document.getElementById("resRole").textContent      = jobRole;

    // Score + progress bar
    document.getElementById("resScore").textContent = data.match_score + "%";
    const bar = document.getElementById("progressBar");
    bar.style.width = "0%";
    setTimeout(() => { bar.style.width = data.match_score + "%"; }, 60);

    // Stats
    const strengthEl = document.getElementById("resStrength");
    strengthEl.textContent = data.strength;
    strengthEl.className   = "stat-value " + strengthClass(data.strength);

    const lengthEl = document.getElementById("resLength");
    lengthEl.textContent = data.length_label;
    lengthEl.className   = "stat-value " + lengthClass(data.length_label);

    document.getElementById("resWordCount").textContent = data.word_count + " words";

    // Feedback
    document.getElementById("resFeedback").textContent = data.feedback;

    // Skill tags
    renderTags("matchedSkills", data.matched_skills, "tag-matched");
    renderTags("missingSkills", data.missing_skills, "tag-missing");

    // Highlighted preview
    if (resumeText) {
        document.getElementById("highlightedResume").innerHTML =
            highlightKeywords(resumeText, data.matched_skills);
        document.getElementById("highlightSection").style.display = "block";
    }

    // Tips
    const tipsList = document.getElementById("tipsList");
    tipsList.innerHTML = "";
    data.tips.forEach(tip => {
        const li = document.createElement("li");
        li.textContent = tip;
        tipsList.appendChild(li);
    });
    document.getElementById("tipsSection").style.display = "block";

    // Show result, hide placeholder
    document.getElementById("placeholderCard").style.display = "none";
    const section = document.getElementById("resultSection");
    section.style.display = "block";
    section.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ── Compare roles ──────────────────────────────────────
async function compareRoles() {
    const resumeText = document.getElementById("resume").value.trim();
    const role1      = document.getElementById("role1").value;
    const role2      = document.getElementById("role2").value;
    const btn        = document.getElementById("compareBtn");

    clearError(btn);

    if (!resumeText)      { showError(btn, "Please enter resume text in the input above first."); return; }
    if (!role1 || !role2) { showError(btn, "Please select both roles to compare."); return; }
    if (role1 === role2)  { showError(btn, "Please select two different roles."); return; }

    btn.disabled    = true;
    btn.textContent = "Comparing...";

    try {
        const res  = await fetch("/compare", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ resume_text: resumeText, role1, role2 })
        });
        const data = await res.json();
        if (data.error) { showError(btn, data.error); return; }
        displayCompare(data);
    } catch {
        showError(btn, "Something went wrong. Make sure the server is running.");
    } finally {
        btn.disabled    = false;
        btn.textContent = "Compare Roles";
    }
}

function displayCompare(data) {
    const winner = data.role1.match_score >= data.role2.match_score ? "role1" : "role2";
    renderCompareCard("compareCard1", data.role1, winner === "role1");
    renderCompareCard("compareCard2", data.role2, winner === "role2");
    const section = document.getElementById("compareResult");
    section.style.display = "block";
    section.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderCompareCard(cardId, roleData, isWinner) {
    const card = document.getElementById(cardId);
    const total = roleData.matched_skills.length + roleData.missing_skills.length;
    card.innerHTML = `
        <h4>${roleData.name}</h4>
        <div class="compare-row">
            <span class="c-label">Decision</span>
            <span class="c-value ${roleData.decision === "Yes" ? "strength-strong" : "strength-weak"}">
                ${roleData.decision === "Yes" ? "✅ Selected" : "❌ Not Selected"}
            </span>
        </div>
        <div class="compare-row">
            <span class="c-label">Match Score</span>
            <span class="c-value">${roleData.match_score}%</span>
        </div>
        <div class="compare-bar-track">
            <div class="compare-bar-fill" style="width:0%" data-w="${roleData.match_score}%"></div>
        </div>
        <div class="compare-row">
            <span class="c-label">Strength</span>
            <span class="c-value ${strengthClass(roleData.strength)}">${roleData.strength}</span>
        </div>
        <div class="compare-row">
            <span class="c-label">Skills Matched</span>
            <span class="c-value">${roleData.matched_skills.length} / ${total}</span>
        </div>
        ${isWinner ? '<span class="winner-badge">🏆 Better Match</span>' : ""}
    `;
    setTimeout(() => {
        const fill = card.querySelector(".compare-bar-fill");
        if (fill) fill.style.width = fill.dataset.w;
    }, 60);
}

// ── Helpers ────────────────────────────────────────────
function renderTags(containerId, skills, tagClass) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";
    if (!skills || skills.length === 0) {
        container.innerHTML = `<span class="tag tag-none">${tagClass === "tag-matched" ? "None matched" : "None missing ✓"}</span>`;
        return;
    }
    skills.forEach(skill => {
        const span = document.createElement("span");
        span.className   = `tag ${tagClass}`;
        span.textContent = skill;
        container.appendChild(span);
    });
}

function highlightKeywords(text, keywords) {
    if (!keywords || keywords.length === 0) return escapeHtml(text);
    let result = escapeHtml(text);
    keywords.forEach(kw => {
        const safe  = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(`(${safe})`, "gi");
        result = result.replace(regex, "<mark>$1</mark>");
    });
    return result;
}

function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function strengthClass(s) {
    if (s === "Strong Resume")   return "strength-strong";
    if (s === "Moderate Resume") return "strength-moderate";
    return "strength-weak";
}

function lengthClass(l) {
    if (l === "Good Length") return "length-good";
    if (l === "Too Short")   return "length-short";
    return "length-long";
}

function showError(btn, msg) {
    const p = document.createElement("p");
    p.className   = "error-msg";
    p.textContent = msg;
    btn.insertAdjacentElement("afterend", p);
}

function clearError(btn) {
    const next = btn.nextElementSibling;
    if (next && next.classList.contains("error-msg")) next.remove();
}
