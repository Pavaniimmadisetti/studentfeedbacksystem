from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from typing import List, Dict
from database import get_db
from models.models import StudentFeedback, Forms
from schemas.schemas import FeedbackSubmit
from core.dependencies import get_current_user
from models.models import Login
import os

router = APIRouter(prefix="/feedback", tags=["Feedback"])

COURSE_Q_NUMERIC  = list(range(1, 11))   # Q1–Q10
COURSE_Q_TEXT     = [11, 12, 13]
FACULTY_Q_NUMERIC = list(range(14, 32))  # Q14–Q31
FACULTY_Q_TEXT    = [32, 33, 34]

TEXT_QUESTION_LABELS = {
    11: "Usefulness",
    12: "Contents",
    13: "Suggestions",
    32: "Strengths",
    33: "Weaknesses",
    34: "Suggestions",
}


# ── SUBMIT — atomic ───────────────────────────────────────────────────────────

@router.post("/submit")
def submit_feedback(
    payload: FeedbackSubmit,
    db: Session = Depends(get_db),
    current_user: Login = Depends(get_current_user),
):
    if current_user.UserType == "Student" and current_user.UserID != payload.StudentID:
        raise HTTPException(403, "Cannot submit feedback for another student")

    existing = db.query(StudentFeedback).filter(
        StudentFeedback.FormID    == payload.FormID,
        StudentFeedback.StudentID == payload.StudentID,
    ).first()
    if existing:
        raise HTTPException(400, "Feedback already submitted")

    try:
        db.add(StudentFeedback(**payload.dict()))
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Feedback submission failed and was rolled back. Reason: {exc}")

    return {"message": "Feedback submitted"}


# ── ANALYTICS ─────────────────────────────────────────────────────────────────

@router.get("/analytics/{form_id}")
def get_form_analytics(
    form_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    form = db.query(Forms).filter(Forms.FormID == form_id).first()
    if not form:
        raise HTTPException(404, "Form not found")

    records = db.query(StudentFeedback).filter(StudentFeedback.FormID == form_id).all()
    total   = len(records)

    # Count total enrolled students for this form via CoursesTaken
    from models.models import CoursesTaken
    total_enrolled = db.query(CoursesTaken).filter(
        CoursesTaken.AssignFacultyID == form.AssignFacultyID
    ).count()
    not_responded = max(0, total_enrolled - total)

    def avg_q(q_num):
        attr = f"Question{q_num}"
        vals = [getattr(r, attr) for r in records if getattr(r, attr) is not None]
        return round(sum(vals) / len(vals), 2) if vals else None

    def dist_q(q_num):
        attr = f"Question{q_num}"
        vals = [getattr(r, attr) for r in records if getattr(r, attr) is not None]
        dist = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
        for v in vals:
            dist[v] = dist.get(v, 0) + 1
        return dist

    def text_q(q_num):
        attr = f"Question{q_num}"
        return [getattr(r, attr) for r in records if getattr(r, attr)]

    course_numeric  = {f"Q{q}": {"avg": avg_q(q), "dist": dist_q(q)} for q in COURSE_Q_NUMERIC}
    faculty_numeric = {f"Q{q}": {"avg": avg_q(q), "dist": dist_q(q)} for q in FACULTY_Q_NUMERIC}

    course_avgs  = [v["avg"] for v in course_numeric.values()  if v["avg"] is not None]
    faculty_avgs = [v["avg"] for v in faculty_numeric.values() if v["avg"] is not None]

    return {
        "form_id":         form_id,
        "total_responses": total,
        "total_enrolled":  total_enrolled,
        "not_responded":   not_responded,
        "course": {
            "questions":   course_numeric,
            "overall_avg": round(sum(course_avgs)  / len(course_avgs),  2) if course_avgs  else None,
            "text_responses": {
                "Q11": text_q(11),
                "Q12": text_q(12),
                "Q13": text_q(13),
            },
        },
        "faculty": {
            "questions":   faculty_numeric,
            "overall_avg": round(sum(faculty_avgs) / len(faculty_avgs), 2) if faculty_avgs else None,
            "text_responses": {
                "Q32": text_q(32),
                "Q33": text_q(33),
                "Q34": text_q(34),
            },
        },
    }

# ── SUMMARIZE ALL TEXT QUESTIONS IN ONE API CALL ──────────────────────────────


@router.post("/summarize")
def summarize_all_text_feedback(
    payload: Dict[str, List[str]] = Body(...),
    _=Depends(get_current_user),
):
    """
    Accepts all text question responses at once and returns summaries
    for all of them in a single Mistral API call.

    Payload format:
    {
      "Q11": ["response1", "response2", ...],
      "Q12": [...],
      "Q13": [...],
      "Q32": [...],
      "Q33": [...],
      "Q34": [...]
    }

    Returns:
    {
      "Q11": "summary text or No Feedback Has Given",
      "Q12": ...,
      ...
    }
    """
    api_key = os.getenv("MISTRAL_API_KEY")
    if not api_key:
        raise HTTPException(500, "MISTRAL_API_KEY not configured in .env")

    # Separate questions that have responses from those that don't
    has_data   = {k: v for k, v in payload.items() if v and any(t.strip() for t in v)}
    no_data    = {k: "No Feedback Has Given" for k, v in payload.items() if not v or not any(t.strip() for t in v)}

    # If nothing to summarize, return early — zero API calls
    if not has_data:
        return {k: "No Feedback Has Given" for k in payload}

    # Build one single prompt covering ALL questions with data
    sections = []
    q_order  = []
    for q_key, responses in has_data.items():
        q_num   = int(q_key.replace("Q", ""))
        label   = TEXT_QUESTION_LABELS.get(q_num, q_key)
        joined  = "\n".join(f"- {r.strip()}" for r in responses if r.strip())
        sections.append(f"### {q_key} — {label}\n{joined}")
        q_order.append(q_key)

    combined_prompt = (
        "You are analyzing student feedback for a college course. "
        "For each section below, write a 2-3 sentence summary that captures the overall sentiment. "
        "Be objective and constructive. "
        "Respond ONLY in this exact format with absolutely no extra text, no tags, no markdown:\n"
        + "\n".join(f"{q}: write summary here" for q in q_order)
        + "\n\n---\n\n"
        + "\n\n".join(sections)
    )

    try:
        from langchain_mistralai import ChatMistralAI
        from langchain_core.messages import HumanMessage

        llm = ChatMistralAI(
            model="mistral-small",
            mistral_api_key=api_key,
            temperature=0.3,
        )

        response = llm.invoke([HumanMessage(content=combined_prompt)])
        raw_text = response.content.strip()

        # Parse the structured response — each line is "Qxx: summary"
        # Also handles cases where model wraps output in <summary>...</summary> tags
        import re

        # Strip any XML/HTML-like wrapper tags the model may add
        raw_text = re.sub(r"<[^>]+>", "", raw_text).strip()

        summaries = {}
        for line in raw_text.splitlines():
            line = line.strip()
            if not line:
                continue
            for q_key in q_order:
                if line.startswith(f"{q_key}:"):
                    summaries[q_key] = line[len(q_key) + 1:].strip()
                    break

        # If parsing still failed (model ignored format), split by q_order keys
        if not summaries:
            for i, q_key in enumerate(q_order):
                next_key = q_order[i + 1] if i + 1 < len(q_order) else None
                pattern = (
                    rf"{re.escape(q_key)}:(.*?){re.escape(next_key)}:"
                    if next_key
                    else rf"{re.escape(q_key)}:(.*)"
                )
                match = re.search(pattern, raw_text, re.DOTALL)
                if match:
                    summaries[q_key] = match.group(1).strip()
        # Fill in any keys the model may have skipped
        for q_key in q_order:
            if q_key not in summaries:
                summaries[q_key] = "Summary not available."

        # Merge with no-data keys
        summaries.update(no_data)
        return summaries

    except Exception as exc:
        raise HTTPException(500, f"Summarization failed: {str(exc)}")