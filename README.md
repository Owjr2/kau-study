# University Final Exam Study Platform

Offline-first four-subject study platform: ISLS101, STAT110, MATH100, and CPIT110.

## التشغيل
Open `index.html` directly in Safari or Chrome on macOS. No server, package install, CDN, or network connection is required.

Progress is stored independently per subject in the versioned `university-study-platform-v2` localStorage container. The original `isls101-study-v1` key is retained as a legacy backup and is migrated without deleting existing ISLS101 data.

## ملفات المشروع
- `index.html`: واجهة التطبيق والوصول والمعالم الدلالية.
- `styles.css`: Fixed navy/sky/white academic theme, RTL Arabic and English LTR layouts.
- `content.js`: Original ISLS101 concept data and unit structure.
- `questions.js`: Original ISLS101 questions preserved unchanged.
- `course-data.js`: Prepared offline bundle for STAT110, MATH100, and CPIT110.
- `app.js`: Shared course registry, lesson, practice, exam, results, adaptive review, migration, and tools engine.
- `coverage.md`: خريطة الصفحات والبنك ونطاق المصدر.
- `validate.js`: فحص معرفات البيانات وربط المفاهيم وصحة الاختبارات؛ يعمل بـ Node.

## Imported course counts
- STAT110: 45 concepts and 209 original questions.
- MATH100: 39 concepts and 195 original questions.
- CPIT110: 51 concepts and 201 original questions.
- Combined new import: 135 concepts and 605 questions.
- ISLS101: preserved separately from the existing legacy dataset and question bank.

## حدود المصدر
لم تتوفر في مساحة العمل نسخة PDF أو بنك PDF فعلي. بنيت المنصة باستخدام الخطة البشرية في الموجه المرفق فقط. لذلك لا تُدعى أية صفحات ناقصة مفحوصة بصريًا. مادة بنك الأسئلة عولجت كقوائم محددة وبعبارات جديدة؛ لا تنسخ الأسئلة الأصلية.

القضايا المصححة في المنصة:
- لا تُعطى لسؤال صلاة الجماعة إجابة «أجرًا عظيمًا» بدل «نزلًا في الجنة»؛ المقطع المصحح مرتبط بص 146.
- الفارق بين الإسراء والإسراء/المعراج له سؤالان مستقلان.
- شمول العبادة يذكر الأنعام 162–164 ولا يدعي أن الآية 164 وحدها أثبتت كل التصنيف.

## الخصوصية والبيانات
لا توجد حسابات أو تحليلات أو اتصالات شبكية أو بيانات شخصية. زر التصدير ينشئ JSON على الجهاز، والاستيراد يتحقق من الإصدار والبنية الأساسية. يمكن الاستعادة بعناية من زر إعادة الضبط.

## اختبار البيانات
من الطرفية:

```bash
node validate.js
python3 validate_bundle.py
```

## Validation status
- Prepared bundle structural validation passed: 135 concepts and 605 questions; 45/209 STAT110, 39/195 MATH100, and 51/201 CPIT110.
- Existing ISLS101 content and question files remain in place and unchanged.
- The legacy `isls101-study-v1` key is not deleted and is migrated into a subject-specific ISLS101 record on first load.
- Browser automation was not available in this environment, so visual and interactive desktop/mobile smoke tests remain a manual launch check.

## Public hosting preparation
The website is static and uses only relative asset paths. GitHub Pages project-site deployment does not require a build step.

1. Create a public GitHub repository.
2. Copy only this project folder, excluding `.DS_Store`, ZIP packages, private files, and backups.
3. Confirm `.nojekyll` is committed.
4. In GitHub, open **Settings → Pages**.
5. Under **Build and deployment**, select **Deploy from a branch**.
6. Select the `main` branch and `/ (root)` folder, then save.
7. Wait for the Pages URL to appear under **GitHub Pages**.

Do not publish automatically. Test the generated Pages URL before approving public release.

### Student-project disclaimer
This is an independent student study project. It is not an official King Abdulaziz University or KAU platform, is not affiliated with KAU, and is not an official final-exam scope or official past-exam bank.

### Privacy and repository safety
- Progress is stored only in each visitor's browser `localStorage`.
- No accounts, analytics, APIs, passwords, payment systems, or subscriptions are used.
- Do not commit source PDFs, copyrighted textbooks, private backups, ZIP archives, API keys, or personal information.

## Language support
- An Arabic / English selector is included in the sidebar and saved in `localStorage`.
- Arabic and English navigation, dashboards, lesson headings, practice labels, exam controls, results, and review labels use local bundles.
- The Dhikr banner is always Arabic and RTL.
- Mathematical formulas and Python code remain unchanged.
- Stable course concept IDs and question IDs are preserved across both language modes.

## Validation commands
- `node validate.js` validates ISLS101 plus all three imported courses and all 785 question records.
- `python3 validate_bundle.py` validates the offline course-data bundle.

## Testing and remaining limitations
- Actual full-record Node validation passed with 196 concepts and 785 questions.
- Browser smoke tests executed on the local `file://` entry point: dashboard rendering, English/Arabic switching, 20-question exam preservation across language switches, practice feedback, and Dhikr stability during answer selection.
- Desktop and 390px mobile layout checks passed for no horizontal overflow; the mobile sidebar is off-canvas until opened.
- ISLS101 content remains Arabic. STAT110, MATH100, and CPIT110 remain English. The interface switch changes navigation and interface labels only; no academic text translation bundle is retained.
