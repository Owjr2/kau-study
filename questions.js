const QUESTIONS = [];

const bankIdsByConcept = {
  A02:["32"],A03:["25","48"],A04:["7"],A09:["44"],
  B01:["23"],B03:["3","20"],B04:["63"],B05:["1"],B07:["21","33","58"],B08:["6","36"],B09:["11","47","49","54"],B10:["29","46"],
  C01:["2","17"],C02:["12","15","35","40"],C03:["14","41","51","55"],C04:["9","16","39","56","59"],C05:["27","28"],C06:["30","37"],C07:["52","64"],C09:["50","61"],C10:["5","60"],
  D02:["22"],D03:["26","65"],D04:["19","57"],D05:["38"],D06:["8","53"],
  E03:["45"],E04:["62"],F01:["43"],F02:["10"],F04:["13"],F05:["4","24"],G03:["18","31","34","42"]
};

function makeOption(id,text,why){ return {id,text,why}; }

for (const c of conceptMap.values()) {
  if (c.id === "H01") continue;
  const unitConcepts = [...conceptMap.values()].filter(x => x.unitId === c.unitId && x.id !== c.id);
  const d1 = unitConcepts[0];
  const d2 = unitConcepts[1];
  const d3 = unitConcepts[2];
  const baseWhy = "هذه العبارة تمثل جوهر المفهوم وتفصله عن المواضيع المجاورة.";
  const bank = bankIdsByConcept[c.id] || [];

  QUESTIONS.push({
    id:"q-"+c.id+"-1", conceptId:c.id, relatedConceptIds:[c.id],
    type:"mcq", prompt:"أي اختيار يعبّر بصورة أدق عن معنى «"+c.title+"»؟",
    options:[
      makeOption("a",c.summary,"الإجابة الصحيحة: "+c.summary),
      makeOption("b",d1 ? d1.commonMistakes : "تطبيق قاعدة لا تخص هذا المفهوم","هذا يصف خلطًا شائعًا أو المفهوم المجاور، لا المفهوم المطلوب."),
      makeOption("c",d2 ? d2.summary : "بناء اعتقادي عام غير مرتبط بالسياق","هذا بديل يختصر مفهومًا مجاورًا لا المفهوم المطلوب."),
      makeOption("d",d3 ? d3.distinction : "مقولة لا تستخدم معيار التمييز للمفهوم","لا يحقق التحديد والفارق المطلوبين للمفهوم.")
    ],
    correctOptionId:"a",
    explanation:c.summary+" "+c.distinction,
    difficulty:"recall", sourceBankIds:bank, source:c.sourceLabel==="textbook"? "من الصفحات المرفقة":"من بنك الأسئلة أو ملخص محدد في المقرر",
    variantGroup:c.id+"-meaning"
  });

  QUESTIONS.push({
    id:"q-"+c.id+"-2", conceptId:c.id, relatedConceptIds:[c.id],
    type:"mcq", prompt:"أي تمييز لازم عند فهم «"+c.title+"»؟",
    options:[
      makeOption("a",c.distinction,"الإجابة الصحيحة: "+c.distinction),
      makeOption("b",d1 ? d1.distinction : "اعتبار المفهوم مرادفًا لكل المفاهيم العامة في الوحدة","هذا الفارق ينتمي إلى مفهوم مجاور وليس للفارق المطلوب."),
      makeOption("c",d2 ? d2.summary : "لا فرق عملي بين المفاهيم","هذا وصف عام أو خلط مفاهيمي وليس التمييز المطلوب."),
      makeOption("d",d3 ? d3.commonMistakes : "استخدام الاسم فقط دون الاستدلال أو التطبيق","التمييز يحتاج مفهومًا ومعيارًا، لا الاسم منفردًا.")
    ],
    correctOptionId:"a",
    explanation:"الفارق المحوري هو: "+c.distinction,
    difficulty:"understand", sourceBankIds:bank, source:c.sourceLabel==="textbook"? "من الصفحات المرفقة":"من بنك الأسئلة أو ملخص محدد في المقرر",
    variantGroup:c.id+"-distinction"
  });

  QUESTIONS.push({
    id:"q-"+c.id+"-3", conceptId:c.id, relatedConceptIds:[c.id],
    type:"mcq", prompt:"في موقف تطبيقي، ما التصرف الأقرب لفهم «"+c.title+"»؟",
    options:[
      makeOption("a",c.keyPoints[0] || c.summary,"الإجابة الصحيحة تطبق القاعدة الأساسية للمفهوم."),
      makeOption("b",c.commonMistakes,"هذا هو موضع الخلط أو التعليل الذي ينبغي تجنبه."),
      makeOption("c",d3 ? d3.summary : "تطبيق قاعدة أخرى لا تنتمي لهذا السياق","هذا المفهوم مجاور ولا يستخدم هنا."),
      makeOption("d","الامتناع عن التفكير والتراجع إلى الذاكرة السطحية","لا يحقق فهمًا ولا تشخيصًا للموقف.")
    ],
    correctOptionId:"a",
    explanation:"في التطبيق نختار القاعدة الأساسية: "+(c.keyPoints[0]||c.summary)+" ونبتعد عن: "+c.commonMistakes,
    difficulty:"apply", sourceBankIds:bank, source:c.sourceLabel==="textbook"? "من الصفحات المرفقة":"من بنك الأسئلة أو ملخص محدد في المقرر",
    variantGroup:c.id+"-application"
  });
}
