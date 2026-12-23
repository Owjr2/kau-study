"use strict";

const fs = require("fs");
const vm = require("vm");

function fail(errors, message) {
  errors.push(message);
}

function validateMCQ(question, errors) {
  if (!Array.isArray(question.options) || question.options.length < 2) {
    fail(errors, `MCQ ${question.id}: missing options`);
    return;
  }
  const ids = question.options.map(option => option.id);
  if (new Set(ids).size !== ids.length) fail(errors, `MCQ ${question.id}: duplicate option IDs`);
  if (!ids.includes(question.correctOptionId)) fail(errors, `MCQ ${question.id}: invalid correctOptionId`);
  if (ids.filter(id => id === question.correctOptionId).length !== 1) {
    fail(errors, `MCQ ${question.id}: correct option is not unique`);
  }
  if (!question.explanation) fail(errors, `MCQ ${question.id}: missing explanation`);
}

function validateNumeric(question, errors) {
  if (!Number.isFinite(Number(question.answer))) fail(errors, `Numeric ${question.id}: invalid answer`);
  if (!(Number(question.absoluteTolerance) >= 0)) fail(errors, `Numeric ${question.id}: invalid tolerance`);
  if (!question.explanation) fail(errors, `Numeric ${question.id}: missing explanation`);
}

const context = {console, Map, Set, Date, Math, JSON, globalThis:null};
context.globalThis = context;
vm.createContext(context);

vm.runInContext(fs.readFileSync("content.js", "utf8"), context);
vm.runInContext(fs.readFileSync("questions.js", "utf8"), context);
vm.runInContext(fs.readFileSync("course-data.js", "utf8"), context);
vm.runInContext("globalThis.__ISLS_DATA={conceptMap,QUESTIONS,UNITS};", context);

const islsConceptMap = context.__ISLS_DATA.conceptMap;
const islsQuestions = context.__ISLS_DATA.QUESTIONS;
const imported = context.STUDY_IMPORTED_COURSES;
const errors = [];

if (!islsConceptMap || islsConceptMap.size !== 61) {
  fail(errors, `ISLS101 concepts: expected 61, found ${islsConceptMap ? islsConceptMap.size : 0}`);
}
if (!Array.isArray(islsQuestions) || islsQuestions.length !== 180) {
  fail(errors, `ISLS101 questions: expected 180, found ${islsQuestions ? islsQuestions.length : 0}`);
}

for (const question of islsQuestions || []) {
  if (!islsConceptMap.has(question.conceptId)) fail(errors, `ISLS101 ${question.id}: unknown concept ${question.conceptId}`);
  validateMCQ(question, errors);
}

const expected = {
  stat110:{concepts:45,questions:209},
  math100:{concepts:39,questions:195},
  cpit110:{concepts:51,questions:201}
};
let importedConceptCount = 0;
let importedQuestionCount = 0;

for (const [courseId, counts] of Object.entries(expected)) {
  const course = imported && imported[courseId];
  if (!course) {
    fail(errors, `${courseId}: missing course data`);
    continue;
  }
  if (!Array.isArray(course.concepts) || course.concepts.length !== counts.concepts) {
    fail(errors, `${courseId}: expected ${counts.concepts} concepts`);
  }
  if (!Array.isArray(course.questions) || course.questions.length !== counts.questions) {
    fail(errors, `${courseId}: expected ${counts.questions} questions`);
  }

  const conceptIds = new Set((course.concepts || []).map(concept => concept.id));
  const questionIds = new Set();
  importedConceptCount += (course.concepts || []).length;
  importedQuestionCount += (course.questions || []).length;

  for (const concept of course.concepts || []) {
    if (!concept.id || !concept.title || !concept.lesson || !concept.workedExample) {
      fail(errors, `${courseId}: incomplete concept ${concept.id || "(missing id)"}`);
    }
  }
  for (const question of course.questions || []) {
    if (questionIds.has(question.id)) fail(errors, `${courseId}: duplicate question ${question.id}`);
    questionIds.add(question.id);
    if (!conceptIds.has(question.conceptId)) fail(errors, `${courseId} ${question.id}: unknown concept ${question.conceptId}`);
    if (!question.prompt || !question.explanation) fail(errors, `${courseId} ${question.id}: missing prompt or explanation`);
    if (question.type === "mcq") validateMCQ(question, errors);
    if (question.type === "numeric") validateNumeric(question, errors);
  }
}

const report = {
  isls101:{concepts:islsConceptMap ? islsConceptMap.size : 0,questions:(islsQuestions||[]).length},
  imported:{stat110:imported?.stat110?.questions?.length||0,math100:imported?.math100?.questions?.length||0,cpit110:imported?.cpit110?.questions?.length||0},
  totals:{concepts:(islsConceptMap ? islsConceptMap.size : 0)+importedConceptCount,questions:(islsQuestions||[]).length+importedQuestionCount},
  errors
};

console.log(JSON.stringify(report,null,2));
process.exit(errors.length ? 1 : 0);
