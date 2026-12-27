// Dimensions in mm. ATmega328P-AU, Atmel 42735B pp 25,31,436: 32A TQFP 7x7x1, 9 across, pitch .8.
// Die 2.99x2.95, A. Zonenberg (CPU Graveyard). AVR core 32x8, separate Flash and SRAM.
// i7-5960X: Intel ARK 82930, LGA2011-v3 vol.1 §1.6-7: 52.5x45, 8 cores, 3GHz, 20MB LLC.
// من غير رفرنس: تكبير المقاطع، ترتيب البلوكات التوضيحي، سمك السيليكون، أسلاك الربط، المروحة والباب.
// The diagram zoom uses its own coordinates. Edges and spatial delays are illustrations, not timings.
const chapters=['الكهربا والمعلومات','دوائر الحساب','حفظ البيانات والتوقيت','من التعليمة للتنفيذ','تشغيل البرنامج','معالج الكمبيوتر'];
const story=`
الكهربا|اللمبة مطفية. إزاي أبعث معلومة بسلك؟|نوصل المفتاح، فيتغيّر الجهد عند اللمبة.|معانا بطارية ولمبة. عايزين نعرف من طرف السلك التاني إذا كان المفتاح مقفول ولا مفتوح. تابع الفجوة في المسار.|لما نقفل المفتاح الدائرة تكتمل. هنسمّي نطاق الجهد المنخفض صفر، والعالي واحد. اللمبة مؤشر للحالة، مش مكوّن جوه المعالج.|افتح واقفل المفتاح وراقب اللمبة.
الترانزستور|هفضل أحرّك المفتاح بإيدي مع كل إشارة؟|الجهد على البوابة بيتحكم في قناة التوصيل.|بص على مقطع السيليكون. عندنا طرفين بينهم فجوة في القناة. فيه فرق جهد بين المصرف والمصدر، لكن مسار التوصيل لسه مش متكوّن.|ده ترانزستور من نوع NMOS. لما جهد البوابة بالنسبة للمصدر يعدّي العتبة، بتتكوّن قناة تحت العازل. الإلكترونات تتحرك من المصدر للمصرف، من غير ما تعدّي في البوابة.|قرّب المقطع وشاور على طبقة العزل. غيّر الجهد.
البِت|مفتاح واحد له حالتين. هسجّل بيه خمس نقط إزاي؟|كل خانة زيادة بتضاعف عدد التركيبات.|البِت خانة واحدة تختار فيها بين صفر وواحد. بتّين يدّونا أربع تركيبات، لأن لكل احتمال في أول خانة اختيارين في التانية.|أربع خانات يدّونا ١٦ احتمال. تمانية، يعني بايت، يدّونا ٢٥٦ من صفر لحد ٢٥٥ من غير إشارة. و٣٢ بِت يدّونا ٤٬٢٩٤٬٩٦٧٬٢٩٦ نمط مختلف.|بدّل عدد الخانات وعدّ التركيبات في أول صف.
الثنائي|عندي تمن خانات. أنهي تركيبة معناها خمسة؟|شغّل خانة الأربعة وخانة الواحد. المجموع خمسة.|لو عدّينا اللمبات المنورة بس، هيبقى مستحيل نفرّق بين خمسة وتلاتة. الاتنين فيهم لمبتين منورين.|ابدأ من اليمين. قيمة كل خانة ضعف اللي قبلها. واحد، اتنين، أربعة، تمانية، لحد ١٢٨. اجمع قيم الخانات المنوّرة بس. بدّل بين خمسة وتلاتة وشوف الفرق.|غيّر الرقم وارجع للخمسة قبل الجمع.
البوابات|السلك بينقل قيمة. إزاي النتيجة تعتمد على مدخلين؟|ترتيب الترانزستورات بيحدد قاعدة اسمها بوابة منطقية.|العاكس NOT بيقلب القيمة. في بوابة NAND عندنا مسارين فوق على التوازي ومسار تحت فيه ترانزستورين ورا بعض. الخرج ينزل لصفر بس لو الاتنين واحد.|لو عكسنا NAND نحصل على AND، ودي تطلع واحد لو الاتنين واحد. OR يكفيها واحد منهم. XOR تطلع واحد لما المدخلين مختلفين. جرّب الأربع حالات وراقب الخرج.|اختار البوابة وبدّل المدخلات. اسحبها عشان تشوف التوصيلات.
نص جامع|واحد وواحد دخلوا، ليه خرج صفر؟|الصفر مكانه هنا، والواحد اتحمل للخانة اللي بعدها.|بوابة الاختلاف XOR بتطلع خانة الآحاد بس. لما الاتنين واحد، المدخلين زي بعض، فتطلع صفر. الرقم اتنين محتاج خانتين.|زودنا AND. لو الاتنين واحد تبعت حمل للخانة اللي على الشمال. اقرا الخرجين مع بعض، واحد صفر بالثنائي يعني اتنين بالعشري.|شاور على خرج الجمع وبعدين خرج الحمل.
جامع كامل|الخانة اللي بعدها تستقبل الحمل فين؟|زودنا مدخل تالت للحمل اللي جاي من اليمين.|نص الجامع عنده مكان لبتّين. لو موجود حمل من الجمع السابق، تجاهله يغيّر النتيجة بوزن الخانة دي.|نص جامع تاني يضيف الحمل لمجموع الأول. بوابة OR تجمع إشارتَي الحمل. جرّب تلات وحدات. الناتج تلاتة، يعني واحد هنا وواحد للخانة التالية.|بدّل حمل الدخول بين صفر وواحد.
وحدة الحساب|بنحسب خانة واحدة. هنجمع خمسة وتلاتة إزاي؟|نوصل تمن خانات. الحمل بيتنقل لحد ما تظهر التمانية.|لو حسبنا كل خانة لوحدها هنفقد الحمل. راقب الخانات من اليمين. في خمسة زائد تلاتة، الحمل بيعدّي على تلات خانات لحد خانة التمانية.|للطرح في المثال بنقلب كل بتات العدد التاني ونضيف واحد. ده المتمم الثنائي. ناخد أقل تمن بتات. مفتاح الاختيار يحدد الجمع أو الطرح أو نتيجة منطقية. دي وحدة الحساب والمنطق.|بدّل بين الجمع والطرح والعمليات المنطقية.
خلية الذاكرة|غيّرت المدخل، النتيجة القديمة راحت فين؟|رجّعنا الخرج للمدخل، فالدائرة قدرت تحتفظ ببت.|طول ما الخرج تابع للمدخل الحالي، تغيير المدخل بيشيل أي أثر للقيمة القديمة. محتاجين مسار يرجّع الحالة للدائرة نفسها.|دي خلية تخزين شفافة. طول ما التمكين مفتوح القيمة الجديدة تعدّي. لما نقفله، الاختيار يرجع للخرج القديم. القيمة تفضل محفوظة طول ما التغذية موجودة.|اقفل التمكين وراقب الفرق بين الدخل والخرج.
لحظة التخزين|لو الخلية مفتوحة، كل تغيير هيعدّي.|خليتين بالتبادل يثبتوا القيمة لحظة طلوع النبضة.|لو وصلنا خلايا مفتوحة ورا بعض، تغيير واحد ممكن يعدّي أكتر من مرحلة. محتاجين نفصل وقت الاستقبال عن وقت تسليم القيمة.|الأولى تستقبل والساعة منخفضة. عند الحافة الصاعدة الأولى تقفل والتانية تفتح. كده الخرج بياخد العينة مرة واحدة. الدخل لازم يثبت فترة قصيرة قبل الحافة وبعدها.|تابع العينة وهي بتتنقل بين الخليتين.
الساعة|لو سجّلنا بدري، الحمل لسه موصلش لآخر خانة.|بنسيب وقت للحساب بين حافتين متتاليتين.|الإشارات بتاخد وقت في كل بوابة. لو النبضة التالية وصلت قبل استقرار الناتج ممكن نسجّل قيمة غلط. شوف العلامة وهي بتسبق الإشارة.|الساعة بتنظم لحظة تحديث السجلات. تلاتة جيجاهرتز يعني تلات مليارات دورة في الثانية، حوالي تلت نانوثانية للدورة. عدد التعليمات اللي بتخلص في الدورة بيتغير حسب المعالج والشغل.|قارن وصول الإشارة بعلامة الحافة الصاعدة.
السجلات|خلية واحدة تفتكر بت. أخزّن الرقم كله فين؟|تمن خلايا جنب بعض بقت سجل واحد.|الخمسة محتاجة أكتر من بت. عايزين كل خانات الرقم تتسجل في نفس اللحظة، ويبقى عندنا أكتر من مكان نحتفظ فيه بالأرقام.|النواة اللي بنشرحها فيها ٣٢ سجل، كل واحد ٨ بت. اقرأ خمسة من سجل وتلاتة من سجل تاني. وحدة الحساب تجمعهم وترجع التمانية مكان الخمسة. التلاتة تفضل زي ما هي.|تتبّع مساري القراءة ومسار رجوع الناتج.
التعليمة|وحدة الحساب جاهزة. مين يختار العملية والأرقام؟|التعليمة نفسها بتات بتحدد العملية والسجلات.|خلي بالك من الفرق بين الرقم اللي عايز تحسبه وبين الأمر اللي بيقول احسب. الاتنين ممكن يتكتبوا بأصفار ووحدات، ومكان استخدامهم هو اللي بيفرق.|في تعليمة الجمع دي أول ست بتات للعملية. باقي البتات بيحددوا رقمي السجلين ١٦ و١٧. التعليمة طولها ١٦ بت رغم إن كل رقم هنا ٨ بت. النتيجة ترجع لسجل ١٦.|بدّل تمييز أجزاء الكلمة الثنائية.
ذاكرة البرنامج|هنقف ندخل كل تعليمة بإيدنا؟|هنخزّن التعليمات بالترتيب في ذاكرة البرنامج.|محتاجين الأول نحط خمسة وتلاتة في السجلات، بعدين نجمع ونخصم اتنين، وفي الآخر نقارن. كل خطوة ليها كود.|في المتحكم ده البرنامج موجود في ذاكرة فلاش بتحتفظ بمحتواها بعد فصل الكهرباء. كل صف في مثالنا تعليمة من كلمة واحدة. فيه تعليمات أطول برضه.|مرّر على صفوف البرنامج وشوف التعليمة المقابلة.
عدّاد البرنامج|التعليمات متخزّنة، بس بنقرأ نفس السطر كل مرة.|عدّاد البرنامج بيحدد عنوان التعليمة اللي هتتجاب.|الذاكرة محتاجة عنوان. لو سيبنا العنوان ثابت عند أول كلمة هنفضل نحمّل الخمسة ومش هنوصل للجمع.|هنا العداد بيتقدم كلمة في كل مرة عشان اخترنا تعليمات من كلمة واحدة. لو فيه قفزة، عنوان جديد يحل مكان العنوان التالي. الأرقام المعروضة نسبية لبداية المثال.|قارن العنوان الثابت بالعنوان المتحرك.
وحدة التحكم|التعليمة وصلت. إزاي البتات تحرّك الدوائر؟|فك الشفرة بيحوّل الأمر لإشارات تحكّم.|لو كلمة التعليمة فضلت في سجل التعليمات من غير فك، محدش هيختار السجلين أو يحدد العملية أو يسمح بتسجيل الناتج.|نتتبع تعليمة جمع واحدة. نجيبها، نفكها، نقرأ السجلين، نحسب، ونكتب النتيجة. دي وظائف منطقية. في نواة AVR القراءة والحساب والكتابة للجمع بتحصل في دورة تنفيذ واحدة.|تابع النبضة من الفلاش لحد رجوع الناتج.
ذاكرة البيانات|السجلات اتملت. هنحفظ باقي بيانات اللعبة فين؟|نخزّن البيانات في الذاكرة ونجيب المطلوب وقت الحساب.|تخيّل كل لاعب له نقاط ومكان وحالة. لو كل ده لازم يفضل في السجلات، عدد الأماكن المتاحة هيخلص بسرعة.|عندنا هنا اتنين كيلوبايت من ذاكرة البيانات السريعة المتطايرة. بننقل قيمة من عنوان لسجل، نحسب، وبعدين نرجع نخزّن. البرنامج نفسه موجود في الفلاش المنفصل.|شاور على الخانة اللي بتتحدد وقت القراءة.
المسارات|وصلنا الذاكرة، بس مين يحدد المكان واتجاه النقل؟|العنوان يختار الخانة والتحكم يحدد قراءة ولا كتابة.|لو بعتّ الرقم ستة لوحده، الذاكرة مش هتعرف تخزنه فين. ولو طلبت عنوان بس، محتاج تحدد عايز تقرأ ولا تكتب.|راقب التلات وظائف. عنوان يحدد الخانة، إشارة تحكم تختار الاتجاه، وبيانات تنتقل. في القراءة البيانات راجعة للنواة، وفي الكتابة خارجة منها. الفصل هنا للتوضيح.|بدّل الاتجاه واقرأ اسم المسار ولونه.
القرار|حسبنا ست نقط. إزاي ده يفتح باب اللعبة؟|نقارن بستة، ولو الفرق صفر ننط لأمر الفتح.|ابتدينا بخمسة، كسبنا تلاتة وخسرنا اتنين. الرصيد ستة. اللعبة هنا مشترطة ستة بالضبط. مجرد وجود الرقم في السجل مش هيغير مسار التنفيذ.|المقارنة بتحسب فرق مؤقت من غير ما تغيّر الرصيد. لو الفرق صفر علامة الصفر تبقى واحد، والقفزة المشروطة تنقلنا لكود فتح الباب. جرّب سبعة، الباب هيفضل مقفول.|بدّل الرصيد بين ستة وسبعة.
تداخل التنفيذ|ليه نستنى التنفيذ يخلص قبل ما نجيب التعليمة الجاية؟|وقت تنفيذ تعليمة نقدر نجيب اللي بعدها.|لو كل تعليمة استنت نهاية اللي قبلها عشان تبدأ الجلب، هنسيب مسار الجلب فاضي أثناء التنفيذ. راقب الفراغات بين الكلمتين.|النواة هنا بتجيب تعليمة وهي بتنفذ الحالية. لو القفزة اتاخدت، التعليمة اللي اتجابت من المسار القديم تتساب ونجيب من العنوان الجديد. التداخل بيزوّد معدل الإنجاز.|شغّل القفزة وشوف الكلمة اللي بتتلغي.
الكاش|انتقلنا لمعالج كمبيوتر. كل قراءة هتستنى الرام؟|الكاش بيحتفظ بنسخ قريبة من البيانات.|دلوقتي بنبص على مثال تاني بمعالج كمبيوتر. لو القيمة مش موجودة في أي مستوى قريب، الطلب يوصل للذاكرة الرئيسية، والتعليمات المحتاجة القيمة دي بتستنى.|ابدأ بالمستوى الأول، ثم التاني، ثم التالت المشترك هنا. لو البيانات موجودة نوقف البحث. الطلب التالي لنفس العنوان ممكن يلاقي نسخة قريبة. المسافات والزمن مرسومين للمقارنة بس.|بدّل مكان أول نسخة موجودة وراقب مسافة الرحلة.
الأنوية|عندنا شغل مستقل كتير. هننفذه كله بالدور؟|وزّعناه على تمن أنوية. طب لو النتائج مرتبطة؟|كل نواة عندها وسائلها لتنفيذ التعليمات. لو عندنا تمن مهام مستقلة ومتساوية، نقدر نوزعها. شوف الفرق لما ندي الشغل لنواة واحدة.|في معالج آي سبعة ٥٩٦٠ إكس فيه تمن أنوية وكاش تالت مشترك. لو كل مهمة محتاجة ناتج اللي قبلها هتستنى. عشان كده مضاعفة الأنوية مش شرط تضاعف السرعة.|بدّل بين مهام مستقلة ومهام مترابطة.
الأداء|اتنين بنفس التردد. ليه واحد خلّص الأول؟|عدّ التعليمات اللي خلصت فعليًا في كل دورة.|التجربة لنفس شغل من تمن تعليمات. الاتنين عندهم نفس عدد النبضات في الثانية. واحد بيخلّص تعليمة في المتوسط والتاني اتنين، لو الشغل يسمح.|عدد التعليمات المنجزة على عدد الدورات هو متوسط آي بي سي. لنفس عدد التعليمات، الزمن يساوي عددها مقسوم على التردد في المتوسط ده. انتظار البيانات بيقلل المتوسط.|قارن المسارين، وبعدها فعّل انتظار الذاكرة.
الحرارة|نزود التردد والجهد على طول؟ شوف الحرارة.|التبريد بينقل الحرارة، والمعالج يقدر يخفّض تردده.|مع كل تبديل بنشحن ونفرّغ سعات صغيرة. قدرة التبديل بتزيد مع النشاط والتردد ومربع الجهد. زيادة الجهد عشرة في المية لوحدها تزود الجزء ده حوالي ٢١ في المية.|الحرارة بتنتقل من السيليكون للغطاء ثم للمشتت والهوا. عند الحد الحراري المعالج ممكن يقلل التردد والجهد للحماية. مؤشر الحرارة توضيحي ومش قراءة حساس حقيقي.|ارفع الجهد في المثال، بعدين ركّب المشتت.
`.trim().split('\n').map(line=>line.split('|'));
const bin=(x,n=8)=>x.toString(2).padStart(n,'0'), loop=(t,d=1)=>t/d%1, ix=(t,n,d=1)=>Math.floor(t/d)%n;
const title='إزاي البروسيسور بيشتغل من جوّه؟';
const red='#ff9186', green='#80ffce', gold='#ffd182', blue='#8fe4ff';
const model={title,size:.46,info:{},infoTitles:[['what','الفكرة'],['why','جرّب بإيدك']],stepsName:['المراحل','مرحلة'],apartAll:true,
build(c){
 const T=c.THREE,V=(...a)=>new T.Vector3(...a), parts={}, actions={}, links=[], anim=[], records=[];
 const geo=(g,x,y,z=0)=>g.translate(x,y,z);
 const B=(x,y,w,h,d=1,z=0)=>geo(new T.BoxGeometry(w,h,d),x,y,z);
 const D=(x,y,r,z=0,h=1)=>geo(new T.CylinderGeometry(r,r,h,24).rotateX(Math.PI/2),x,y,z);
 const O=(x,y,r,z=0,w=.32)=>geo(new T.TorusGeometry(r,w,6,32),x,y,z);
 const S=(x,y,r,z=0)=>geo(new T.SphereGeometry(r,14,10),x,y,z);
 const seg=(a,b,r=.16)=>{let u=V(...a),v=V(...b),d=v.clone().sub(u);return new T.CylinderGeometry(r,r,d.length(),8).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize())).translate(...u.lerp(v,.5).toArray())};
 const wire=(p,r=.16)=>p.slice(1).map((v,i)=>seg(p[i],v,r));
 const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const frame=(x,y,w,h,z=0,t=.35)=>[B(x,y-h/2,w,t,t,z),B(x,y+h/2,w,t,t,z),B(x-w/2,y,t,h,t,z),B(x+w/2,y,t,h,t,z)];
 const slab=(x,y,w,h,d,z,b=.55)=>{let s=new T.Shape([[-w/2+b,h/2],[w/2-b,h/2],[w/2,h/2-b],[w/2,-h/2+b],[w/2-b,-h/2],[-w/2+b,-h/2],[-w/2,-h/2+b],[-w/2,h/2-b]].map(a=>new T.Vector2(...a)));return geo(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),x,y,z-d/2)};
 function mesh(gs,smooth=false){
  let a=[],n=[];for(let g of [gs].flat(Infinity)){if(!g)continue;let m=g.index?g.toNonIndexed():g;for(let v of m.attributes.position.array)a.push(v);for(let v of m.attributes.normal.array)n.push(v)}
  let G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(a,3));G.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  let M=new T.Mesh(G); M.userData.noEdges=smooth;return M
 }
 function add(k,gs,no=false,smooth=false){
  let m=gs.isObject3D?gs:mesh(gs,smooth), center=new T.Box3().setFromObject(m).getCenter(V(0,0,0));let g=new T.Group();g.position.copy(center);m.position.sub(center);g.add(m);g.userData.noSelect=no;parts[k]=c.part(k,g);return parts[k]
 }
 function group(k,gs){let g=new T.Group();for(let m of gs)g.add(m);return add(k,g)}
 function move(k,v){let p=parts[k];p.position.copy(V(...v)).sub(c.parts[k].home)}
 function travel(k,path,u){let j=Math.min(path.length-2,Math.floor(u*(path.length-1)));move(k,V(...path[j]).lerp(V(...path[j+1]),u*(path.length-1)-j).toArray())}
 function dot(k,r=.75){return add(k,S(0,0,r),true,true)}
 const top=(text,color=blue,y=-.012,size=.041)=>({text,at:[0,y,0],size,color});
 const mark=(part,text,dy=-.01,x=0,color=blue)=>({part,text,at:[x,dy,.015],size:.029,color});
 const names=s=>s?s.split(' '):[];
 function step(i,base,extra,bad,good,fail,read,fn,opts={}){
   let l=story[i-1], who=names(base), gain=names(extra), all=[...who,...gain], a=opts.act;
   const view={pitch:.05,yaw:.09,zoom:1.09,at:[0,0,0], ...opts.view};
   if(a)actions[i]=a;
   for(let f of [0,1]){
    let vis=f?all.filter(k=>!names(opts.drop).includes(k)):who,focus=f?good:bad;
    let about={name:(i)+' · '+l[0],what:l[3+f],why:f?l[5]:l[1]};
    let st={i,f,view,say:l[f+1],focus:focus?[focus]:[],about,vis,labels:[top(i+'   /   '+l[0],blue,.013,.035),top(f?()=>c.out||read:fail,f?green:red,-.029,.038),...(f?opts.labels||[]:opts.before||[])]};
    if(!f&&[3,12].includes(i))st.view={fit:0.44,maxZoom:4.8};if(!f){st.tag=i+' · '+l[0];st.explode=Object.fromEntries(gain.filter(k=>k===good&&!parts[k].userData.noSelect).map(k=>[k,[0,8,8]]))}
    if(good&&!parts[good].userData.noSelect&&f)model.info[good]=about;
    links.push(st)
   }
   anim[i]=fn;
 }
 const choice=(s,n)=>[s,n];
 const gateName=['NAND','NOT','AND','OR','XOR'],logic=(k,a,b)=>[1-(a&b),1-a,a&b,a|b,a^b][k];
 // Module at 1:1 in mm, with the functional cores enlarged above the die.
 const cx=i=>i%4*9-13.5,cy=i=>i<4?7.3:-7.3;
 add('carrier',[slab(0,0,52.5,45,1.2,-3,1.4),frame(0,0,49,41,-2.25),arr(4,j=>arr(12,i=>B(i*3.5-19.25,19.4-j*.54,2.1,.22,.2,-2.12).rotateZ(j>1?Math.PI:0))),arr(2,j=>arr(18,i=>B((j?1:-1)*22.2,i*1.85-15.7,1.8,.84,.45,-2.12)))]);
 add('silicon',[slab(0,0,38,32,1.35,-1.65),frame(0,0,37,31,-.8),arr(2,j=>arr(18,i=>B(i*2-17,(j?1:-1)*13.9,1.57,1.85,.34,-.72)))]);
 const core=i=>[slab(cx(i),cy(i),8.4,9.8,1.3,.02),frame(cx(i),cy(i),7.6,9,.75,.17),B(cx(i)-1.7,cy(i)+1.6,3.4,4.6,.65,1),arr(5,q=>B(cx(i)+1.85,cy(i)+q*.92,2.8,.57,.6,1)),arr(4,q=>B(cx(i)-2.6+q*1.77,cy(i)-2.65,1.44,2.3,.5,1))];
 arr(8,i=>add('core'+i,core(i)));
 const cores=arr(8,i=>'core'+i).join(' ');
 add('llc',arr(8,i=>B(i*4.45-15.58,0,4.12,3.65,1.85,.21)));
 add('lid',[slab(0,0,43,36,.8,2.35,2),slab(0,0,40,33,1.5,3.36,2.4),frame(0,0,36,29,4.15,.22)]);
 const pc='carrier silicon '+cores+' llc';
 // Eight-bit MCU package, dimensions scaled 5 times for the close-up.
 let leads=arr(4,j=>arr(8,i=>{let x=(i-3.5)*.8;return [B(x,3.74,.36,.49,.15,0),B(x,3.96,.36,.15,.61,-.23),B(x,4.2,.36,.60,.15,-.5)].map(g=>g.rotateZ(j*Math.PI/2).scale(5,5,5))}));
 add('pins',leads);add('plastic',[slab(0,0,35,35,2,-1.5,1.8),D(-14,14,1,-.4,.35)]);
 add('die',[slab(0,0,2.99*5,2.95*5,1.1,.1),B(0,1.55,9,5.4,.38,.89),arr(4,j=>arr(8,i=>seg([(i-3.5)*1.7,7,.72],[(i-3.5)*4,17.5,0],.09).rotateZ(j*Math.PI/2)))]);
 add('cover',slab(0,0,35,35,3,1,1.8));
 const start=(vis,focus,say,text,view,about)=>({vis:names(vis),focus:[focus],say,view,about,labels:[top(text,gold,-.008)]});
 links.push(start(pc+' lid','core1','إزاي قطعة سيليكون بتشغّل لعبة كاملة؟','CPU   /   8 CORES',{yaw:-.38,pitch:.41,zoom:.91},{name:'من جوّه المعالج',what:'هنفك معالج كمبيوتر ونكبّر جزء صغير، وبعد كده نبني نواة بسيطة من الصفر.',why:'اسحب الغطاء أو لفّ الشريحة بإيديك.'}));
 links.push(start('plastic pins die cover','die','عايز باب اللعبة يفتح عند ست نقط. نبدأ بالكهربا.','AVR   /   8 BIT',{yaw:.29,pitch:.27},{name:'الغرض',what:'هنستخدم نواة أبسط جوه المتحكم ATmega328P. تكسب تلاتة فوق الخمسة وتخسر اتنين. إزاي الشريحة تنفّذ الشرط؟',why:'شاور على مستطيل السيليكون في النص.'}));
 links[1].explode={cover:[0,0,11]};links[1].glass=true;

 // Circuit, channel and bit cells.
 add('battery',[geo(new T.CylinderGeometry(3.2,3.2,11,24),-17,0),geo(new T.CylinderGeometry(1.5,1.5,1,20),-17,6),arr(3,i=>O(-17,0,3,0,.18).rotateX(Math.PI/2).translate(0,i-4,0)),B(-17,2,2.5,.42,.4,3.15),B(-17,2,.42,2.5,.4,3.15)]);
 add('loop',[wire([[-17,6.5],[-17,11],[-6,11]],.31),wire([[6,11],[16,11],[16,7]],.31),wire([[16,-4],[16,-10],[-17,-10],[-17,-5.5]],.31),D(-6,11,.75),D(6,11,.75)]);
 add('bulb',[S(16,2,5),arr(4,i=>geo(new T.CylinderGeometry(2.5,2.5,.52,18),16,-2.1-i*.75)),wire([[14,-1,3],[14,2,4.8],[16,1,5],[18,2,4.8],[18,-1,3]])]);
 add('lever',B(0,11,12,.85,.82,.6));add('light',arr(12,i=>B(0,7.6,.52,2.45,.45,1).rotateZ(i*Math.PI/6).translate(16,2,0)),true);dot('pulse');
 step(1,'battery loop bulb lever','light pulse','lever','light','الدائرة مفتوحة','',(t,f,a)=>{
  let on=f&&(a<0?t%4<2.85:a);parts.lever.rotation.z=on?0:.64;parts.lever.position.set(on?0:-1.19,on?0:3.58,0);
  parts.light.visible=parts.pulse.visible=!!on;travel('pulse',[[-17,6,1],[-17,11,1],[6,11,1],[16,11,1],[16,-10,1],[-17,-10,1],[-17,-5,1]],loop(t,2));return on?'1  •  جهد عالي':'0  •  جهد منخفض'
 },{act:[choice('غيّر المفتاح',2)]});
 add('substrate',[slab(0,-6,40,12,12,0),B(0,-12.6,11,1,6),frame(0,-6,37,9,6.1,.1)]);
 add('source',[B(-13,-1,10,4,12,0),B(-13,4,4,6,6),B(-13,7.5,8,1.2,7)]);
 add('drain',[B(13,-1,10,4,12),B(13,4,4,6,6),B(13,7.5,8,1.2,7)]);
 add('oxide',B(0,.45,16,.9,12));add('gate',[B(0,2.6,15.7,3.4,11.8),B(0,6,3,3.5,5),B(0,8,7,1,6)]);
 add('channel',B(0,-.62,16,1.12,1,6.48));add('electrons',arr(8,i=>S(-14+i*3.5,-.6,.56,7.4)),true,true);
 step(2,'substrate source drain oxide','gate channel electrons','oxide','gate','مفيش قناة توصيل','',(t,f,a)=>{
  let on=f&&(a<0?t%4>1:a);parts.channel.visible=parts.electrons.visible=!!on;parts.electrons.position.x=3.5*loop(t,.55);return on?'القناة موصّلة':'تحت العتبة'
 },{act:[choice('غيّر الجهد',2)],labels:[mark('source','Source'),mark('gate','Gate',-.01,0,gold),mark('drain','Drain')],view:{yaw:-.28,pitch:.24}});
 const bitX=i=>(i%8-3.5)*5.45,bitY=i=>Math.floor(i/8)*-5.4;
 add('cell',frame(0,0,4.6,4.6,0,.48));
 const cells=arr(32,i=>mesh([frame(bitX(i),bitY(i),4.55,4.55,0,.26),O(bitX(i),bitY(i),1.48,.2,.14)]));
 const lamps=arr(32,i=>mesh(D(bitX(i),bitY(i),1.23,.48,.72),true));
 group('row',cells);group('ones',lamps).userData.noSelect=true;
 function bits(n,x){let y=(Math.ceil(n/8)-1)*2.7;for(let i=0;i<32;i++){
  cells[i].visible=i<n;lamps[i].visible=i<n&&!!(x&(1<<(n-1-i)));cells[i].position.set(n<8?(8-n)*2.725:0,y,0);lamps[i].position.copy(cells[i].position)
 }}
 step(3,'cell','row ones','cell','ones','0   /   1','',(t,f,a)=>{let n=[1,2,4,8,32][a<0?ix(t,5,2):a];bits(n,Math.floor(t*3)+1);return n+' bit  •  '+(2**n).toLocaleString('en-US')},{act:[choice('عدد الخانات',5)],drop:'cell',view:{yaw:0,pitch:0,at:[0,0,0]}});
 add('weights',arr(8,i=>[B(bitX(i),-5,3.4,.19,.2),B(bitX(i),-3.76,.14,2.2,.2)]));
 step(4,'row ones','weights','ones','ones','نفس عدد اللمبات','',(t,f,a)=>{let x=f?[5,3,8,6,255][a<0?0:a]:[5,3][ix(t,2)];bits(8,x);return bin(x)+'  =  '+x},{act:[choice('غيّر الرقم',5)],view:{yaw:0,pitch:0,at:[0,0,0]},labels:arr(8,i=>({text:String(128>>i),at:[bitX(i)*.00876,-.31,.03],size:.024,color:gold}))});
 // Logic symbols and a transistor-level switch network. Upper pull-up, lower pull-down.
 function symbol(kind,x,y,k=1){
  const s=new T.Shape();if(kind==='NOT'){s.moveTo(-3,-3);s.lineTo(-3,3);s.lineTo(3,0)}
  else if(kind==='AND'||kind==='NAND'){s.moveTo(-3,-3);s.lineTo(0,-3);s.absarc(0,0,3,-Math.PI/2,Math.PI/2,false);s.lineTo(-3,3)}
  else{s.moveTo(-3,-3);s.quadraticCurveTo(1,-3,3,0);s.quadraticCurveTo(1,3,-3,3);s.quadraticCurveTo(-.8,0,-3,-3)}s.closePath();
  return [new T.ExtrudeGeometry(s,{depth:1.4,bevelEnabled:false,curveSegments:10}).translate(0,0,-.7),...(['NAND','NOT'].includes(kind)?[O(3.58,0,.55,0,.16)]:kind==='XOR'?wire([[-4,-3],[-3.25,-1.5],[-3,0],[-3.25,1.5],[-4,3]],.2):[])].map(g=>g.scale(k,k,k).translate(x,y,0))
 }
 const node=(x,y,r=1.5)=>[O(x,y,r),D(x,y,r*.47,0,.76)];
 add('input',[node(-19,4),node(-19,-4),wire([[-17.5,4],[-13,4]]),wire([[-17.5,-4],[-13,-4]])]);
 add('out',node(19,0,2));add('plain',wire([[-13,4],[0,4],[0,0],[17,0]]));
 // CMOS networks generated as complementary pull paths. Each switch has a gate bar, p devices a bubble.
 const fet=(x,y,p)=>[B(x,y,.42,2.1,.56),B(x-1,y,.28,2.2,.42),B(x-2.1,y,2,.23,.28),p?O(x-1.48,y,.36,0,.12):null];
 
 function network(k){
  let nand=k===0||k===2, inv=k===1, xor=k===4,gs=[wire([[-6,12],[6,12]]),wire([[-6,-12],[6,-12]]),wire([[0,0],[7,0]])];
  // The two input nets run at separate depths. No junction at geometric crossings.
  for(let p of [1,-1]){
   let parallel=(p===1)===nand, xs=xor||(!inv&&parallel)?[-4,4]:[0],ys=inv||parallel&&!xor?[6]:[3,9];
   for(let x of xs){
    if(x)gs.push(wire([[0,0],[x,0]]));let last=0;
    ys.forEach((y,h)=>{
     gs.push(wire([[x,last*p],[x,(y-1)*p]]),fet(x,y*p,p===1));last=y+1;
     const b=xor?h:inv?0:parallel?Number(x>0):h, z=b?-2.1:2.1,net=b?-11:-9;
     // Pull up XOR on 01,10 and down on 00,11. Generate complements locally.
     const neg=xor&&(p>0?(x<0?b:!b):(x<0)), ty=y*p, tx=x-3;
     gs.push(wire([[-13,b?-4:4,0],[net,b?-4:4,z],[net,ty,z],[tx,ty,z],[tx,ty,0]],.115));
     if(neg)gs.push(symbol('NOT',tx-1,ty,.22).map(g=>g.translate(0,0,z)))
    });
    gs.push(wire([[x,last*p],[x,12*p]]))
   }
  }
  gs.push(symbol(gateName[k],12,8,.94));
  if(k===2||k===3)gs.push(symbol('NOT',9,0,.68),wire([[11.8,0],[17,0]]));else gs.push(wire([[7,0],[17,0]]));
  return gs
 }
 let networks=gateName.map((_,i)=>mesh(network(i)));group('gates',networks);
 add('high',D(19,0,1.5,1,1),true);const bulbs=[4,-4].map(y=>mesh(D(-19,y,1.28,1,1)));group('ab',bulbs).userData.noSelect=true;
 step(5,'input plain out','gates ab high','plain','gates','مجرد سلك','',(t,f,a,b)=>{
 let k=a<0?ix(t,5,5):a,v=b<0?ix(t,4,1.25):b,A=v>>1,B=v&1;networks.forEach((m,i)=>m.visible=i===k);bulbs[0].visible=!!A;bulbs[1].visible=k!==1&&!!B;let r=logic(k,A,B);parts.high.visible=!!r;return gateName[k]+'  ('+A+(k===1?'':', '+B)+')  =  '+r
 },{drop:'plain',act:[choice('البوابة',5),choice('المدخلات',4)],labels:[mark('input',()=>c.out?.split('  ')[1]||''),mark('out',()=>c.out?.slice(-1)||'',-.01,0,gold)]});
 add('xor',[symbol('XOR',0,4),wire([[-13,4],[-9,4],[-9,5.3],[-2.3,5.3]]),wire([[-13,-4],[-12,-4],[-12,2.7],[-2.3,2.7]]),wire([[3,4],[17,4]]),node(19,4)]);
 add('carry',[symbol('AND',0,-6),wire([[-9,4],[-9,-4.7],[-3,-4.7]]),wire([[-13,-4],[-13,-7.3],[-3,-7.3]]),wire([[3,-6],[17,-6]]),node(19,-6)]);
 add('sumLed',D(19,4,1.25,1),true);add('carryLed',D(19,-6,1.25,1),true);
 step(6,'input ab xor sumLed','carry carryLed','xor','carry','1 + 1 → 0 ?','',(t,f,a)=>{let n=!f||a<0?3:a,x=n>>1,y=n&1;bulbs[0].visible=!!x;bulbs[1].visible=!!y;parts.sumLed.visible=!!(x^y);parts.carryLed.visible=!!(x&y);return x+' + '+y+'  →  '+bin(x+y,2)},{act:[choice('المدخلات',4)],labels:[mark('xor','XOR',.007,.023),mark('carry','AND',-.094,.017,gold),mark('sumLed','المجموع'),mark('carryLed','الحمل')]});
 add('ha1',[slab(-8,4,8,9,2,0),symbol('XOR',-8,6,.45).map(g=>g.translate(0,0,1.3)),symbol('AND',-8,2,.45).map(g=>g.translate(0,0,1.3)),wire([[-13,4],[-12,4]]),wire([[-13,-4],[-13,1],[-12,1]])]);
 add('cin',[node(-19,12),wire([[-17.5,12],[1,12],[1,8]])]);
 add('ha2',[slab(3,4,8,9,2,0),symbol('XOR',3,6,.45).map(g=>g.translate(0,0,1.3)),symbol('AND',3,2,.45).map(g=>g.translate(0,0,1.3)),wire([[-4,5],[-1,5]]),wire([[7,5],[19,5]]),node(19,5)]);
 add('or',[symbol('OR',12,-6),wire([[-8,-.5],[-8,-7.4],[10,-7.4]]),wire([[3,-.5],[3,-4.6],[10,-4.6]]),wire([[15,-6],[18,-6]]),node(19,-6)]);
 dot('cinbit');step(7,'input ha1 cin','ha2 or cinbit','cin','ha2','حمل بدون مدخل','',(t,f,a)=>{let m=a<0?1:a;parts.cinbit.visible=!!m;travel('cinbit',[[-19,12,1],[1,12,1],[1,6,1],[5,5,1],[19,5,1]],loop(t,2.6));return '1 + 1 + '+m+'  →  '+bin(2+m,2)},{act:[choice('حمل الدخول',2)],labels:[mark('cin','Cin',-.007,-.052),mark('or','OR',-.093),mark('ha2','نص جامع',.007,.015)]});
 add('units',arr(8,i=>[slab(bitX(i),0,4.9,6,1.6,0),B(bitX(i),6,.24,6,.32),B(bitX(i),-6,.24,6,.32),node(bitX(i),9,.85),node(bitX(i),-9,.85)]));
 add('chain',arr(7,i=>wire([[bitX(i),0,1.2],[bitX(i+1),0,1.2]],.24)));
 add('mux',[slab(0,-13,15,3,1.5,0),arr(8,i=>seg([bitX(i),-10,0],[bitX(i)*.35,-11.5,0]))]);
 let vals=arr(8,i=>mesh(D(bitX(i),-9,.8,1)));group('result',vals).userData.noSelect=true;
 dot('carrybit',.94);
 step(8,'units','chain mux carrybit result','units','carrybit','الحمل مقطوع','',(t,f,a)=>{let k=a<0?0:a,r=[8,6,1,7,6][k],p=loop(t,3);vals.forEach((v,i)=>v.visible=!!(r&(128>>i))&&(k!==0||p>.53));parts.carrybit.visible=k===0&&p<.55;if(f)links[c.step].focus=[parts.carrybit.visible?'carrybit':'result'];move('carrybit',[bitX(7)-3*5.45*Math.min(1,p/.53),0,1.5]);return ['5 + 3','8 − 2','5 AND 3','5 OR 3','5 XOR 3'][k]+' = '+r},{act:[choice('العملية',5)],labels:[mark('mux','ALU',-.066,0,gold)]});

 // Storage. D latch as a feedback mux, opposite enables on a master/slave pair.
 const block=(x,y,w=10,h=8)=>[slab(x,y,w,h,2,0),frame(x,y,w-1.1,h-1.1,1.1,.16),arr(4,i=>B(x+(i-1.5)*w/5,y, .5,h*.54,.4,1.33))];
 add('data',[node(-20,1),wire([[-18.5,1],[-6,1]]),node(20,1),wire([[6,1],[18.5,1]])]);
 add('direct',wire([[-6,1],[6,1]]));
 add('latch',[block(0,1,12,9),wire([[0,-3.5],[0,-10]]),node(0,-11)]);
 add('feedback',wire([[14,1],[14,10],[-10,10],[-10,3],[-6,3]],.33));
 dot('held',.96);
 step(9,'data direct','latch feedback held','direct','feedback','القيمة بتتغير','',(t,f,a)=>{
 if(f)links[c.step].focus=['held'];let en=a<0?ix(t,2,3)===0:!a,d=ix(t,2,.75);if(!f||en)c.q=d;travel('held',en||!f?[[-20,1,2],[20,1,2]]:[[6,1,2],[14,1,2],[14,10,2],[-10,10,2],[-10,3,2],[-6,3,2]],loop(t,2));return 'D '+d+'   EN '+Number(en)+'   Q '+c.q
 },{drop:'direct',act:[choice('التمكين',2)],labels:[mark('latch','D LATCH',-.006)]});
 add('master',block(-9,1,10,9));add('slave',block(9,1,10,9));
 add('pathD',[wire([[-21,1],[-14,1]]),wire([[-4,1],[4,1]]),wire([[14,1],[21,1]]),wire([[-9,-3.5],[-9,-9],[9,-9],[9,-3.5]]),node(0,-9)]);
 add('invert',symbol('NOT',0,0,.74).map(g=>g.rotateZ(Math.PI/2).translate(-9,-6,1.4)));
 dot('sample',1.12);
 step(10,'master pathD sample','slave invert','master','slave','الدخل بيعدّي','',(t,f)=>{
 if(f)links[c.step].focus=['sample'];let u=loop(t,4),d=ix(t,2,4),hi=u>=.5;move('sample',[!f?-21+42*u:hi?-9+18*Math.min(1,(u-.5)*6):-20+11*Math.min(1,u*5),1,2.65]);return 'D '+d+'   CLK '+(+hi)+'   Q '+(hi?d:1-d)
 },{labels:[mark('master','الأولى'),mark('slave','التانية',-.01,0,gold)]});
 const wave=wire([[-20,5],[-20,10],[0,10],[0,5],[20,5],[20,10],[23,10]],.33);
 add('wave',wave);add('delay',arr(8,i=>block(bitX(i),-5,4.65,4.7)));add('cursor',B(-20,0,.45,22,.5,2),true);dot('value',1.1);
 add('edges',arr(2,i=>B(-20+40*i,0,.29,24,.28,-1.45)));
 step(11,'wave delay cursor value','edges','cursor','edges','تسجيل بدري','',(t,f)=>{let u=loop(t,3.5);if(f)links[c.step].focus=['value'];move('cursor',[-20+40*u,0,2]);move('value',[-20+40*Math.min(1,u/(f?.76:1.35)),-5,2.3]);return '3 GHz   ≈   0.33 ns'},{view:{yaw:0,pitch:0}});
 const bank=(x,y,w,h,n,m)=>[frame(x,y,w+.6,h+.6,0,.25),arr(n,i=>arr(m,j=>B(x+((j+.5)/m-.5)*w,y+(.5-(i+.5)/n)*h,w/m*.89,h/n*.78,1)))];
 add('reg',bank(-10,6,17,16,16,2));add('oneBit',block(-10,6,3,3));
 const alu=(x,y,k=1)=>{let sh=new T.Shape([[-8,3],[-1,3],[0,1.8],[1,3],[8,3],[4,-3],[-4,-3]].map(v=>new T.Vector2(...v)));return geo(new T.ExtrudeGeometry(sh,{depth:2,bevelEnabled:false}).scale(k,k,k),x,y,-1)};
 add('alu',alu(-10,-9));add('read',[wire([[-14,-2],[-14,-6]],.31),wire([[-6,-2],[-6,-6]],.31)]);
 add('wb',wire([[-10,-12],[-10,-15],[-22,-15],[-22,6],[-19,6]],.3));
 dot('rA');dot('rB');dot('write',.96);
 function runALU(u){parts.rA.visible=parts.rB.visible=u<.45;parts.write.visible=u>=.45;for(let [k,x] of [['rA',-14],['rB',-6]])move(k,[x,6-15*Math.min(1,u/.45),1.6]);travel('write',[[-10,-9,1.4],[-10,-15,1],[-22,-15,1],[-22,6,1],[-15,6,1]],Math.min(.999,Math.max(0,(u-.45)/.55)))}
 const file='reg alu read wb rA rB write';
 step(12,'oneBit',file,'oneBit','reg','خانة واحدة','',t=>{let u=loop(t,4);if(c.step%2)links[c.step].focus=[u<.45?'rA':'write'];runALU(u);return u<.45?'R16 = 5    R17 = 3':'R16 ← 8'},{drop:'oneBit',view:{at:[-12,0,0],zoom:1.12},labels:[mark('reg','32 × 8 bit'),mark('alu','ALU',-.065)]});
 const instr='0000111100000001',ox=i=>(i-7.5)*2.86;
 add('word',arr(16,i=>[frame(ox(i),0,2.6,5),instr[i]==='1'?B(ox(i),0,.46,3,.56):frame(ox(i),0,1.34,3,.25,.32)]));
 const fields=[[0,1,2,3,4,5],[7,8,9,10,11],[6,12,13,14,15]];
 add('op',arr(6,i=>B(ox(i),4,2.55,.48,.6)));add('dest',fields[1].map(i=>B(ox(i),-4,2.55,.48,.6)));add('src',fields[2].map(i=>B(ox(i),-6,2.55,.48,.6)));
 step(13,'word','op dest src','word','op','0000 1111 0000 0001','',(t,f,a)=>{let k=a<0?ix(t,3,2):a;if(f)links[c.step].focus=[['op','dest','src'][k]];['op','dest','src'].forEach((v,i)=>parts[v].visible=k===i);return ['000011  →  ADD','10000  →  R16','10001  →  R17'][k]},{act:[choice('حقل التعليمة',3)],view:{yaw:0,pitch:0},labels:[mark('word','ADD R16, R17',.032)]});
 const program=['LDI R16, 5','LDI R17, 3','ADD R16, R17','SUBI R16, 2','CPI R16, 6','BREQ OPEN'];
 add('flash',bank(11,5,15,11,6,16));add('pc',block(11,14,10,3.5));add('address',wire([[11,12.25],[11,10.6]],.36));add('line',frame(11,9.58,16,1.78,1.5,.35),true);
 const row=i=>move('line',[11,9.58-i*11/6,1.5]);
 add('ir',bank(11,-4,14,3.3,1,16));add('decoder',[block(11,-11,11,5),wire([[11,-.5],[11,-2.4]]),wire([[11,-5.7],[11,-8.5]]),wire([[5.5,-11],[2,-11],[2,6],[-1,6]]),wire([[2,-9],[-2,-9]])]);
 step(14,'ir','flash line','ir','flash','تعليمة واحدة','',(t,f,a)=>{if(c.step%2)links[c.step].focus=['line'];let i=a<0?ix(t,6,1.4):a;row(i);return program[i]},{act:[choice('السطر',6)],view:{at:[11,2,0],zoom:1.5},labels:[mark('flash','FLASH'),mark('ir','IR',-.093)]});
 step(15,'flash line','pc address','line','pc','PC = 0','',(t,f)=>{let i=f?ix(t,6,1.4):0;row(i);return i+'  •  '+program[i]},{view:{at:[11,7,0],zoom:1.3},labels:[mark('pc','PC'),mark('flash','FLASH',-.193)]});
 const unit=file+' pc address flash ir line'; dot('command',.87);
 const cpu=unit+' decoder command';
 function processor(t,f){let u=loop(t,6);row(2);if(f)links[c.step].focus=[u<.52?'command':u<.736?'rA':'write'];parts.command.visible=f&&u<.52;travel('command',[[11,6,1.6],[11,-4,1.6],[11,-11,1.6],[2,-11,1.6],[2,-9,1.6],[-10,-9,1.6]],Math.min(.999,u/.52));runALU(Math.max(0,(u-.52)/.48));if(u<.52||!f)parts.rA.visible=parts.rB.visible=parts.write.visible=false;return ['FETCH','DECODE','EXECUTE','WRITE BACK'][Math.floor(u*4)]}
 step(16,unit,'decoder command','ir','decoder','مفيش تحكّم','',processor,{labels:[mark('reg','R16 + R17'),mark('decoder','Decoder',-.081,.017),mark('alu','ALU',-.051)]});
 add('ram',bank(13,1,13,23,12,8));add('addrRow',frame(13,1.96,14,1.94,1.4,.28),true);dot('payload',.92);
 add('full',arr(32,i=>D(-14.25+(i%2)*8.5,13.5-Math.floor(i/2),.43,1,.32)));
 step(17,'reg full','ram addrRow payload','full','ram','32 / 32','',t=>{let u=loop(t,3);if(c.step%2)links[c.step].focus=['payload'];move('payload',[13-22*u,1.96+4*u,1.87]);return 'SRAM  •  2 KB'},{labels:[mark('reg','السجلات'),mark('ram','SRAM',-.01,0,gold)]});
 add('addrBus',wire([[-1.2,9],[6.48,9]],.3));add('ctrlBus',wire([[-1.2,6],[6.48,6]],.3));add('dataBus',arr(4,i=>wire([[-1.2,1.2+i*.44],[6.48,1.2+i*.44]],.13)));
 dot('addrDot');dot('ctrlDot');
 step(18,'reg ram','addrBus ctrlBus dataBus addrDot ctrlDot payload addrRow','ram','dataBus','مكان غير محدد','',(t,f,a)=>{
 if(f)links[c.step].focus=[['addrDot','ctrlDot','payload'][ix(t,3,4/3)]];let wr=a<0?ix(t,2,4):a,u=loop(t,4);for(let [i,n] of ['addrDot','ctrlDot','payload'].entries()){parts[n].visible=u>=i/3&&u<(i+1)/3;let p=u*3%1;move(n,[-1.2+7.68*(i===2&&!wr?1-p:p),[9,6,1.93][i],1.6])}parts.addrRow.visible=u>.32;return ['0x0105',wr?'WRITE':'READ',wr?'R16 → RAM':'RAM → R16'][Math.floor(3*u)]
 },{act:[choice('قراءة أو كتابة',2)],labels:[mark('addrBus','عنوان',-.003,0,blue),mark('ctrlBus','تحكّم',-.026,0,green),mark('dataBus','بيانات',-.056,0,gold)]});
 // Door leaves slide inside the side pockets of the illuminated portal.
 add('portal',[frame(10,0,15,22,0,1.15),frame(10,0,17,24,-1,.66),B(10,-12,26,1,5),arr(2,i=>B(10+(i?1:-1)*8.8,0,1.2,24,3,-1))]);
 for(let i of [-1,1])add(i<0?'left':'right',[slab(10+i*3.52,0,6.94,20.6,.93,0),frame(10+i*3.52,0,5.8,18.7,.5,.21),arr(5,j=>B(10+i*3.52,j*3-6,4.3,.27,.28,.58)),D(10+i*1,0,.54,1)]);
 add('compare',[alu(-12,4,.95),node(-12,-6,2.4),wire([[-12,1],[-12,-3.6]]),wire([[-9.6,-6],[-3,-6],[-3,0],[1.5,0]])]);dot('flag',1.4);
 const door='portal left right';
 function open(p){parts.left.position.x=-6.9*p;parts.right.position.x=6.9*p}
 step(19,door,'compare flag','left','flag','الرصيد ٦','',(t,f,a)=>{let n=a===1?7:6,p=f&&n===6?Math.min(1,Math.max(0,t-1)):0;open(p);parts.flag.visible=!!p;move('flag',[-12,-6,1.5]);return n+' − 6 = '+(n-6)+'   Z = '+ +(n===6)},{act:[choice('٦ أو ٧ نقط',2)],labels:[mark('compare','CPI'),mark('portal',()=>c.out?.endsWith('1')?'OPEN':'CLOSED')]});
 const slots=y=>arr(5,i=>frame(-16+i*8,y,7.6,5.5,0,.18));
 add('tracks',[slots(5),slots(-5),arr(5,i=>B(-20+i*8,0,.16,16,.18,-1))]);
 const packets=arr(8,i=>mesh([slab(0,0,6,4,1,0),arr(1+Math.floor(i/2),j=>B(j-1.5,0,.4,2,.32,.65))]));
 group('prefetch',packets).userData.noSelect=true;add('jump',wire([[-8,-5],[-4,0],[0,5]],.35));
 step(20,'tracks prefetch','jump','prefetch','prefetch','جلب ثم تنفيذ','',(t,f,a)=>{let p=loop(t,5)*5,br=f&&a===1;parts.jump.visible=br;packets.forEach((m,i)=>{let j=i>>1,s=i%2,x=f?j+s+(br&&j>=2?1:0):2*j+s;m.visible=x<5&&p>=x;m.position.set(-16+8*x-1.5,s?-5:5,1)});return br?'إلغاء الجلب القديم':'جلب وتنفيذ معًا'},{act:[choice('تبديل القفزة',2)],labels:[mark('tracks','FETCH',-.004),mark('tracks','EXECUTE',-.204)]});

 add('worker',block(-19,0,6,8));add('dram',bank(19,0,6,25,12,3));add('bus',wire([[-16,0],[16,0]],.23));dot('request',1);
 for(let i=0;i<3;i++)add('L'+(i+1),bank(-10+i*9,0,4+i,7+i*5,4+i*2,3));
 step(21,'worker dram bus request','L1 L2 L3','request','request','انتظار الرام','',(t,f,a)=>{let k=f?(a<0?[3,0,1,2][ix(t,4,3)]:a):3;let u=loop(t,3),d=[9,18,27,38][k];move('request',[-19+Math.max(0,d-Math.abs(76*u-d)),0,1.6]);return ['L1','L2','L3','RAM'][k]+'  •  '+(u<d/76?'طلب':'رجوع')},{act:[choice('مكان البيانات',4)],labels:[mark('worker','CPU'),...arr(3,i=>mark('L'+(i+1),'L'+(i+1))),mark('dram','RAM')]});
 const jobs=arr(8,i=>mesh(D(cx(i),cy(i),1.45,2.1,1.2)));group('jobs',jobs).userData.noSelect=true;
 step(22,'carrier silicon core0 llc jobs',arr(7,i=>'core'+(i+1)).join(' '),'core0','jobs','نواة واحدة','',(t,f,a)=>{let serial=!f||a===1,j=ix(t,8,.63);jobs.forEach((m,i)=>{m.visible=serial?i===(f?j:0):true;m.position.z=Math.sin(loop(t,.63)*Math.PI)*1.6});return serial?'1 / 8   •   بالتتابع':'8 / 8   •   بالتوازي'},{act:[choice('نوع المهام',2)],labels:[mark('llc','L3  •  20 MB',-.045)],view:{pitch:.14,yaw:-.20,zoom:.78}});
 add('lanes',[arr(8,i=>[frame(bitX(i),6,4.9,4),frame(bitX(i),-6,4.9,4)]),wire([[-21,0],[21,0]])]);
 const bricks=arr(16,i=>mesh(slab(bitX(i%8),i<8?6:-6,4,3,1.5,.8)));group('done',bricks).userData.noSelect=true;
 add('wait',arr(2,i=>B(-5+i*2,-11,1,4,1)));
 step(23,'lanes done','wait','done','done','نفس التردد','',(t,f,a)=>{let n=1+ix(t,10,.58),wait=f&&a===1,v=Math.min(8,n),w=Math.min(8,2*(wait&&n>1?Math.max(1,n-3):n));parts.wait.visible=wait&&n>1&&n<=4;bricks.forEach((m,i)=>m.visible=i<8?i<v:i-8<w);return 'A   '+v+' / 8      B   '+w+' / 8'},{act:[choice('انتظار الذاكرة',2)],labels:[mark('lanes','A  •  IPC 1',.009),mark('lanes',()=>c.opt[0]===1?'B  •  STALL':'B  •  IPC 2',-.237)]});
 add('sink',[slab(0,0,38,32,1,5),arr(19,i=>B((i-9)*2,0,.76,31,6.5,8.75))]);
 const rotor=arr(9,i=>{let sh=new T.Shape();sh.moveTo(2,0);sh.quadraticCurveTo(6,-3,12,-2);sh.lineTo(12,2);sh.quadraticCurveTo(6,0,2,1);return new T.ExtrudeGeometry(sh,{depth:.64,bevelEnabled:false,curveSegments:6}).rotateZ(i*Math.PI*2/9).translate(0,0,14)});
 add('fan',[D(0,0,3.3,14,1.7),rotor]);add('rim',[O(0,0,13.2,14,.76),frame(0,0,28,28,14,.93),arr(4,i=>D(i%2?12.5:-12.5,i<2?12.5:-12.5,.75,14))]);
 const heat=arr(6,i=>mesh(wire(arr(10,j=>[-14+i*5.6+Math.sin(j*1.4)*.6,9+j*1.38,5+i*.4]),.23),true));group('hot',heat).userData.noSelect=true;
 step(24,pc+' lid hot','sink rim fan','hot','fan','سخونة متزايدة','',(t,f,a)=>{let u=loop(t,5);parts.fan.rotation.z=t*3;heat.forEach((m,i)=>{m.visible=!f||i%3===0;m.position.y=loop(t+i,.94)*2;m.position.z=f?11:0});return a===1?'V × 1.1   →   P × 1.21':u<.45?'تبديد الحرارة':'خفض التردد عند الحدّ'},{act:[choice('تغيير الجهد',2)],view:{yaw:-.37,pitch:.26,zoom:.72}});
 // Replay the construction in reverse scale before returning to the game's door.
 const outro=[['source drain substrate oxide gate channel','gate','MOSFET'],['input xor carry','carry','1 + 1 = 10'],['units chain mux','mux','ALU'],[cpu,'decoder','AVR'],[pc,'core1','CPU'],[door+' compare flag','flag','5 + 3 − 2 = 6']];
 const end=start(door+' compare flag','flag','من إشارة كهربا، لعملية حساب، لأمر فتح باب اللعبة.','5 + 3 − 2 = 6',{pitch:.1,yaw:-.14},{name:'من البت للباب',what:'الإشارات مثّلت الأرقام. التعليمات اختارت العمليات. المقارنة غيّرت مسار التنفيذ. كود اللعبة فتح الباب.',why:'ارجع لمرحلة القرار وجرّب رصيد مختلف.'});end.i=25;links.push(end);end.labels=[top(()=>c.out||'5 + 3 − 2 = 6',gold,-.005)];
 // Use the engine's built-in instance colour for independent bus lines and signal lamps.
 function tint(k,col){
   let g=parts[k],old=g.children[0],m=new T.InstancedMesh(old.geometry,undefined,1);m.setColorAt(0,new T.Color(col));m.position.copy(old.position);g.remove(old);g.add(m)
 }
 for(let k of ['payload','pulse','rA','rB','command','write','sample','electrons','flag','high','carryLed','sumLed','value','addrRow','line'])tint(k,green);
 for(let [k,color] of [['addrBus',blue],['ctrlBus',green],['dataBus',gold],['addrDot',blue],['ctrlDot',green]])tint(k,color);
 const keys=Object.keys(parts);
 for(let st of links){st.hide=keys.filter(k=>!st.vis.includes(k));if(st.i>=1&&st.i<=24)st.about.name=chapters[(st.i-1)>>2]+' · '+story[st.i-1][0]}
 const openCase=links[0].hide,closed=[...openCase,'lid'];outro.forEach(rec=>{rec.push(keys.filter(k=>!names(rec[0]).includes(k)))});
 model.steps=links;model.apartSkip=keys.filter(k=>!names(pc+' lid').includes(k));
 model.actions=ctx=>{let s=links[ctx.step];if(!s?.f||!actions[s.i])return [];return actions[s.i].map(([text,count],i)=>({text,act:()=>{ctx.opt[i]=(ctx.opt[i]<0&&[3,4,5,8,13,14,19,20,22,23,24].includes(s.i)?1:(ctx.opt[i]+1)%count);ctx.stepT=0}})).concat([{text:'تلقائي',act:()=>{ctx.opt=[-1,-1];ctx.stepT=0}}])};
 model.onStep=(ctx,j)=>{if(j===0){links[0].hide=openCase;links[0].explode={}}ctx.opt=[-1,-1];ctx.out='';ctx.q=1;for(let k of links[j]?.vis||[]){let g=parts[k];g.visible=true;g.position.set(0,0,0);g.rotation.set(0,0,0)}};
 model.tick=ctx=>{
  let j=ctx.step,s=links[j];if(!s)return;let t=ctx.stepT;
  if(j===0){parts.lid.position.set(0,0,0);parts.lid.visible=true;links[0].explode=t>1.32?{lid:[0,33,9]}:{};links[0].hide=t>2.04?closed:openCase;return}
  if(j===1){parts.cover.visible=t<1.55;parts.cover.position.y=Math.min(37,t*23);return}
  if(s.i===25){let k=Math.min(5,Math.floor(t/1.32)),rec=outro[k];s.hide=rec[3];s.focus=[rec[1]];ctx.out=rec[2];if(k===3){row(2);parts.rA.visible=parts.rB.visible=parts.write.visible=parts.command.visible=false;}if(k===5){open(Math.min(1,Math.max(0,t-7.2)));move('flag',[-12,-6,1.5])}return}
  ctx.out=anim[s.i](t,s.f,...ctx.opt)||'';
 };
}};
export default model;
