import json
from pathlib import Path

root = Path(__file__).resolve().parent
course = root / "course-data.js"
errors = []

if not course.exists():
    errors.append("course-data.js is missing")
else:
    source = course.read_text(encoding="utf-8")
    marker = "globalThis.STUDY_IMPORTED_COURSES = "
    if marker not in source:
        errors.append("STUDY_IMPORTED_COURSES bundle marker is missing")
    else:
        raw = source.split(marker, 1)[1].strip().removesuffix(";")
        data = json.loads(raw)
        expected = {"stat110": (45, 209), "math100": (39, 195), "cpit110": (51, 201)}
        total_concepts = 0
        total_questions = 0
        for course_id, counts in expected.items():
            item = data.get(course_id)
            if not item:
                errors.append(f"{course_id}: missing")
                continue
            concepts = item["concepts"]
            questions = item["questions"]
            total_concepts += len(concepts)
            total_questions += len(questions)
            if (len(concepts), len(questions)) != counts:
                errors.append(f"{course_id}: expected {counts}, found {(len(concepts), len(questions))}")
            concept_ids = {concept["id"] for concept in concepts}
            question_ids = set()
            for question in questions:
                if question["id"] in question_ids:
                    errors.append(f"{course_id}: duplicate question {question['id']}")
                question_ids.add(question["id"])
                if question["conceptId"] not in concept_ids:
                    errors.append(f"{course_id}: unknown concept {question['conceptId']}")
                if not question.get("explanation"):
                    errors.append(f"{course_id}: missing explanation {question['id']}")
        print(json.dumps({"imported_concepts": total_concepts, "imported_questions": total_questions, "errors": errors}, ensure_ascii=False, indent=2))

raise SystemExit(1 if errors else 0)
