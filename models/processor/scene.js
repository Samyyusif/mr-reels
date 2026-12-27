// i7-5960X: Intel ARK 82930, LGA2011-v3 vol.1 §1.6-7: 52.5x45, 8 cores, 3GHz, 20MB LLC.
// من غير رفرنس: تكبير المقاطع، ترتيب البلوكات التوضيحي، سمك السيليكون، أسلاك الربط، المروحة والباب.
// The diagram zoom uses its own coordinates. Edges and spatial delays are illustrations, not timings.
// من غير رفرنس: أشكال النجوم واللمبات والمفاتيح وبطاقات التعليمات. كل الأطوال عدا الغلاف بمقياس تعليمي.
const title='إزاي البروسيسور بيشتغل؟';
const chapters=['نعدّ بالنور','نعلّم الآلة تشتغل لوحدها','نخلّيها أسرع','جولة جوّه المعالج'];
const story=`
نعدّ بالنور|لمبة واحدة تقولّي فيه نجمة. طب لو لقطت اتنين؟|اللمبة اليمين بواحد، والشمال باتنين. نوّرهم سوا يبقوا تلاتة.|لو اللمبة مطفية يبقى معايا صفر. لما تنور يبقى معايا واحد. لو لقطت نجمة تانية، اللمبة منوّرة أصلًا. إيه اللي هيتغيّر؟|هنحط لمبة تانية جنبها ونديها قيمة اتنين. عشان نكتب اتنين، نطفي بتاعة الواحد وننوّر بتاعة الاتنين. جرّب تلاتة. كده إنت قريت رقم بالنظام الثنائي.|اضغط «زوّد نجمة» لحد تلاتة، وبعدين ابدأ من الصفر.|كل لمبة بتمثّل خانة اسمها بِت. جوّه الجهاز فيه مستويين للجهد الكهربائي. اللمبة وسيلة عشان نشوف الحالة.
الجمع|أنا اللي بنوّر الإجابة. إزاي السلك يعملها لوحده؟|مفتاح واحد ينوّر الواحد. الاتنين سوا ينوّروا الاتنين.|هنفصل المفتاحين اللي بيمثّلوا النجمتين عن لمبات النتيجة. لو وصلنا أي مفتاح بلمبة الواحد، هتنور مع الأول وتفضل منوّرة مع التاني. ضاعت مننا نجمة.|خلّينا مسار الواحد يشتغل لما مفتاح واحد بس يبقى شغّال. ومسار الاتنين يشتغل لما الاتنين يشتغلوا سوا. شايف لمبة الواحد طفيت إزاي؟ دي أول دايرة جمع بنيناها.|اطفي مفتاح ورجّعه. جرّب التاني وراقب اللمبتين.|في الدائرة البسيطة دي بوابة الاختلاف XOR بتحسب الآحاد، وبوابة AND بتحسب الحمل للخانة التالية. اسم الدائرة نص جامع.
المفتاح|كل ما ألمس نجمة، حد لازم يحرّك المفتاح؟|إشارة كهربا صغيرة بتتحكم في المفتاح. ده الترانزستور.|تخيّل إنك بتجري في اللعبة. لحظة ما تلمس النجمة فيه إشارة بتوصل للدائرة. المفتاح اليدوي مش هيستجيب للإشارة دي لوحده.|بدّلناه بمفتاح إلكتروني. بص على الخط اللي نازل من فوق. لما الإشارة تتغيّر، بيتفتح مسار للتوصيل بين الطرفين من غير ما قطعة معدن تتحرك. يعني الكهربا بتتحكم في الكهربا.|بدّل الإشارة وشاور على المسار اللي ظهر بين الطرفين.|المقطع بيمثّل ترانزستور من نوع NMOS. الجهد على البوابة بالنسبة للمصدر بيتحكم في تكوين قناة تحت العازل.
نفتكر النجمة|النجمة الأولى عدّت. التانية وصلت لقت مفيش حاجة تتجمع عليها.|حفظنا الأولى في خانة صغيرة لحد ما وصلت التانية.|بص على الومضتين. كل واحدة بتمثّل نجمة. مفيش لحظة الاتنين موجودين فيها مع بعض، فعمر الدائرة اللي عملناها ما هتطلع اتنين لوحدها.|هنا بنكتب قيمة النجمة الأولى في خانة، والإشارة تعدّي والخانة تفضل محتفظة بالقيمة. لما توصل النجمة التانية، نقدر نجمعها على الرصيد القديم. مكان الحفظ الصغير ده اسمه سجل.|استنى لحد ما الومضة الأولى تختفي، وشاور على الرقم اللي فضِل.|السجل مجموعة خلايا تحتفظ ببتات. النتيجة الجديدة بتتحفظ مكان القيمة القديمة مع إشارة الكتابة.
أكتر من عملية|وصلنا لاتنين. لو فضلنا نجمع، هندفع تمن الدخول إزاي؟|نقارن الأول. لو معانا اتنين، نخصمهم ونفتح الباب.|سعر الدخول نجمتين. لو الآلة مبتعرفش غير الجمع وحطّينا السعر على الرصيد، النتيجة هتبقى أربعة. كده زوّدنا نجمتين بدل ما ندفعهم.|نفس الأرقام قدامنا. مرة نجمع، ومرة نقارن، ومرة نطرح. اللي اتغيّر هو العملية اللي اخترناها. الجزء اللي بيعمل الحساب والمقارنة ده اسمه وحدة الحساب والمنطق.|بدّل العملية على نفس الرقمين، وشاور على النتيجة.|المقارنة تقدر تستخدم الفرق بين عددين من غير ما تمسح الرصيد. لما الفرق يساوي صفر نعرف إنهم متساويين.
مين يختار؟|دلوقتي أنا اللي بختار أجمع ولا أطرح.|خلّينا لكل عملية علامة. الدائرة تقراها وتشغّل المسار المناسب.|تخيّل إني غطّيت العلامة اللي بين الرقمين. قدامك اتنين واتنين. تقدر تقوللي الإجابة؟ الأرقام لوحدها مش كفاية.|هندخل كارت عليه علامة العملية. الدائرة بتترجم العلامة لإشارات بتختار مسار واحد. ده جزء من شغل وحدة التحكم. جوه الشريحة الكارت ده بيتكتب بإشارات كهربا.|غيّر الكارت، واتبع الخط المنوّر من العلامة للحساب.|الكارت بيمثّل تعليمة. جزء منها بيحدد العملية وأجزاء تانية ممكن تحدد السجلات أو قيمة ثابتة.
نظبط الوقت|حفظنا الإجابة بدري. ليه لسه مكتوب واحد؟|نستنى الحساب يستقر، وبعدين نسجّل مع الدقّة.|هنا عندنا خانة فيها واحد، وعايزين نزوّد واحد. بص على العلامة اللي ماشية. لو خدنا صورة للنتيجة قبل ما تتغيّر، هنحفظ الرقم القديم.|خلّينا بين الدقّتين وقت يكفي الإشارة توصل والحساب يخلص. الدقة التالية تثبّت الإجابة الجديدة في السجل. النبضات المنتظمة دي اسمها ساعة المعالج.|تابع النقطة لحد ما توصل. قارن وقتها بالدقّة.|الإشارة محتاجة وقت تعدّي في البوابات. لازم الدخل يثبت حوالين لحظة التخزين. عدد الدقات في الثانية هو التردد.
البرنامج|كل دقّة مستنياني أحط الكارت اللي بعده.|رتّبنا الكروت. مؤشر بيقول نقرأ أنهي كارت دلوقتي.|لو أنا اللي بدي للآلة كل أمر، هفضل واقف جنبها طول اللعبة. عايز أسيبها تشتغل حتى لو مشيت.|هنخزّن الأوامر بالترتيب. زوّد الرصيد، قارنه باتنين، ولو وصلنا للسعر اخصم وافتح. لو لسه معانا واحدة نرجع نستنى. ترتيب الأوامر ده برنامج، والمؤشر اسمه عدّاد البرنامج.|جرّب نجمة واحدة، وبعدين جرّب نجمتين. تابع المؤشر والباب.|المثال بيلخّص مجموعة تعليمات. القفزة المشروطة بتغيّر عنوان التعليمة التالية حسب نتيجة المقارنة.
المشوار الطويل|كل مرة أحتاج سعر الباب، أروح أجيبه من بعيد؟|نحتفظ بنسخة قريبة. تاني مرة المشوار يقصر.|تخيّل كل مرة هتحسب فيها محتاج تجيب ورقة من آخر الأوضة. راقب الطلب وهو رايح للذاكرة الرئيسية وراجع بالبيانات. اللي محتاج الإجابة بيستنى.|بعد أول مشوار سيبنا نسخة قريبة. المرة الجاية لو النسخة لسه موجودة، هنلاقيها أسرع. المكان السريع ده اسمه الكاش. ولو ملقيناش القيمة بنكمّل البحث أبعد.|بدّل مكان النسخة وقارن طول الرحلتين.|الكاش بيحتفظ بنسخ من مجموعات بيانات. في المعالج اللي هنفتحه فيه مستويات أول وتاني وتالت، والتالت مشترك بين الأنوية.
نوفر وقت|اللي بيجيب الكارت واقف مستني الحساب يخلص.|وإحنا بنحسب، نقدر نجيب الكارت اللي بعده.|تخيّل واحد شغله يجيب الكروت وواحد شغله ينفّذ. لو كل واحد وقّف التاني لحد ما يخلص، هتلاقي خانات فاضية كتير. كل عمود هنا دقّة.|دلوقتي وإحنا بننفّذ أول كارت، بنجيب التاني. تلات كروت خلصوا في أربع دقات بدل ستة في مثالنا. الفكرة اسمها تداخل مراحل التنفيذ.|عدّ الأعمدة قبل وبعد. شاور على كارتين في نفس العمود.|ده مثال مبسّط بمرحلتين. لو البرنامج غيّر المسار، ممكن نحتاج نسيب الكارت اللي جبناه ونجيب غيره.
نقسم الشغل|تمن لاعبين وصلوا. ليه كل واحد مستني دوره؟|كل نواة تمسك حساب لاعب، لو الحسابات مستقلة.|كل نجمة هنا مهمة حساب رصيد لاعب مختلف. خلّي نواة واحدة تخلصهم واحدة واحدة وشوف آخر لاعب استنى قد إيه.|نقدر نوزّع الرصيد بتاع كل لاعب على نواة. لكن لو الخطوة التانية مستنية نتيجة الأولى، لازم تستنى حتى لو باقي الأنوية فاضية. عشان كده تمن أنوية مش ضمان لسرعة تمن أضعاف.|بدّل بين شغل مستقل وشغل مرتبط. راقب عدد النجوم اللي بتتحرك سوا.|النواة فيها دوائر لتنفيذ التعليمات. توزيع الشغل يتوقف على البرنامج وعلى البيانات المشتركة بين المهام.
السخونة|كل المفاتيح دي بتشتغل. الحرارة هتروح فين؟|المشتّت ينقل الحرارة، والمروحة تعدّي هوا بين زعانفه.|مع كل تبديل فيه طاقة بتتصرف. مفتاح صغير لوحده تأثيره قليل، لكن مع عدد كبير وتبديل سريع الحرارة بتتجمع. لو التبريد مش كفاية، المعالج ممكن يبطّأ.|المعدن بيوزّع الحرارة على زعانف كتير بتزوّد مساحة ملامسة الهوا. المروحة تحرّك الهوا السخن بعيد فييجي مكانه هوا أبرد. المعالج لسه بيطلع حرارة وهو شغال.|لفّ الموديل على جنبه عشان تشوف الزعانف تحت المروحة.|القدرة المستهلكة في التبديل بتزيد مع النشاط والتردد ومربع الجهد لو باقي العوامل ثابتة. الخطوط بتمثّل انتقال الحرارة.
`.trim().split('\n').map(l=>l.split('|'));
const green='#86ffd8',gold='#ffd181',blue='#96deff',red='#ffa18f';
const loop=(t,d=1)=>t/d%1,ix=(t,n,d=1)=>Math.floor(t/d)%n,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>cl(x)**2*(3-2*cl(x));
const model={title,size:.46,info:{},infoTitles:[['what','تابع التجربة'],['why','حركة الإيد']],stepsName:['المراحل','مرحلة'],apartAll:true,build(c){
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
 add('substrate',[slab(0,-6,40,12,12,0),B(0,-12.6,11,1,6),frame(0,-6,37,9,6.1,.1)]);
 add('source',[B(-13,-1,10,4,12,0),B(-13,4,4,6,6),B(-13,7.5,8,1.2,7)]);
 add('drain',[B(13,-1,10,4,12),B(13,4,4,6,6),B(13,7.5,8,1.2,7)]);
 add('oxide',B(0,.45,16,.9,12));add('gate',[B(0,2.6,15.7,3.4,11.8),B(0,6,3,3.5,5),B(0,8,7,1,6)]);
 const block=(x,y,w=10,h=8)=>[slab(x,y,w,h,2,0),frame(x,y,w-1.1,h-1.1,1.1,.16),arr(4,i=>B(x+(i-1.5)*w/5,y, .5,h*.54,.4,1.33))];
 const bank=(x,y,w,h,n,m)=>[frame(x,y,w+.6,h+.6,0,.25),arr(n,i=>arr(m,j=>B(x+((j+.5)/m-.5)*w,y+(.5-(i+.5)/n)*h,w/m*.89,h/n*.78,1)))];
 const alu=(x,y,k=1)=>{let sh=new T.Shape([[-8,3],[-1,3],[0,1.8],[1,3],[8,3],[4,-3],[-4,-3]].map(v=>new T.Vector2(...v)));return geo(new T.ExtrudeGeometry(sh,{depth:2,bevelEnabled:false}).scale(k,k,k),x,y,-1)};
 add('portal',[frame(10,0,15,22,0,1.15),frame(10,0,17,24,-1,.66),B(10,-12,26,1,5),arr(2,i=>B(10+(i?1:-1)*8.8,0,1.2,24,3,-1))]);
 for(let i of [-1,1])add(i<0?'left':'right',[slab(10+i*3.52,0,6.94,20.6,.93,0),frame(10+i*3.52,0,5.8,18.7,.5,.21),arr(5,j=>B(10+i*3.52,j*3-6,4.3,.27,.28,.58)),D(10+i*1,0,.54,1)]);
 const door='portal left right';
 function open(p){parts.left.position.x=-6.9*p;parts.right.position.x=6.9*p}
 add('sink',[slab(0,0,38,32,1,5),arr(19,i=>B((i-9)*2,0,.76,31,6.5,8.75))]);
 const rotor=arr(9,i=>{let sh=new T.Shape();sh.moveTo(2,0);sh.quadraticCurveTo(6,-3,12,-2);sh.lineTo(12,2);sh.quadraticCurveTo(6,0,2,1);return new T.ExtrudeGeometry(sh,{depth:.64,bevelEnabled:false,curveSegments:6}).rotateZ(i*Math.PI*2/9).translate(0,0,14)});
 add('fan',[D(0,0,3.3,14,1.7),rotor]);add('rim',[O(0,0,13.2,14,.76),frame(0,0,28,28,14,.93),arr(4,i=>D(i%2?12.5:-12.5,i<2?12.5:-12.5,.75,14))]);
 const heat=arr(6,i=>mesh(wire(arr(10,j=>[-14+i*5.6+Math.sin(j*1.4)*.6,9+j*1.38,5+i*.4]),.23),true));group('hot',heat).userData.noSelect=true;
 function tint(k,col){
   let g=parts[k],old=g.children[0],m=new T.InstancedMesh(old.geometry,undefined,1);m.setColorAt(0,new T.Color(col));m.position.copy(old.position);g.remove(old);g.add(m)
 }
 add('channel',B(0,-.62,16,1.12,1,6.48));add('electrons',arr(8,i=>S(-14+i*3.5,-.6,.56,7.4)),true,true);
 const star=(x,y,r=3,z=1)=>{let sh=new T.Shape(arr(10,i=>{let a=i*Math.PI/5,d=i%2?r*.48:r;return new T.Vector2(Math.sin(a)*d,Math.cos(a)*d)}));return new T.ExtrudeGeometry(sh,{depth:.8,bevelEnabled:true,bevelSize:.14,bevelThickness:.2,bevelSegments:1}).translate(x,y,z)};
 const signal=(name,gs,col=green)=>{add(name,gs,true,true);tint(name,col)};
 const lit=k=>{links[c.step].focus=k?[k]:[]};
 const baseView={at:[0,0,0],pitch:.03,yaw:.08,zoom:1.13};
 const closeView={at:[0,0,0],pitch:.12,yaw:-.21,zoom:.78};
 const lamp=(x,y,r=4)=>[O(x,y,r,0,.35),O(x,y,r*.82,.45,.18),D(x,y,r*.73,0,.45),B(x,y-r-1,3,1.65,2),B(x,y-r-2.4,2,.65,1)];
 function display(k,x,y,n=1){
   let segs=arr(7,i=>mesh(B(x+[0,1.65,1.65,0,-1.65,-1.65,0][i]*n,y+[3.35,1.67,-1.67,-3.35,-1.67,1.67,0][i]*n,[0,3,6].includes(i)?2.8*n:.64*n,[0,3,6].includes(i)?.64*n:2.84*n,.65,1.8)));
   group(k,segs).userData.noSelect=true;
   return v=>segs.forEach((m,i)=>m.visible=!!(['012345','12','01643','01623','5612','05623','054326','012','0123456','015623'][v]||'').includes(String(i)))
 }
 function scene(vis,focus,say,name,what,why,draw,view=baseView,labels=[],opt=[]){
   let s={vis:names(vis),focus:focus?[focus]:[],say,view,about:{name,what,why},draw,opt,labels:[top(name,blue,.014,.037),top(()=>c.out,green,-.03,.044),...labels]};
   links.push(s);return s
 }
 const LINKS=[];
 function lesson(i,base,add,bad,good,fn,o={}){
  const l=story[i-1], v=o.view||baseView, joint=names(base).filter(k=>!names(o.drop).includes(k)).concat(names(add)).join(' ');
  const A=scene(base,bad,l[1],l[0],l[3],o.hint||'شاور على المكان اللي وقفت عنده الحركة.',t=>fn(t,0,-1),v,o.pre||[]);
  A.labels[1].color=red;A.tag=i+' · '+l[0];A.i=i;A.f=0;
  const F=scene(joint,good,l[2],l[0],l[4],l[5],t=>fn(t,1,c.choice),v,o.labels||[],o.act||[]);F.i=i;F.f=1;
  if(names(add).includes(good)&&!parts[good].userData.noSelect)A.explode={[good]:[0,8,10]};
  LINKS.push({i,base,add,drop:o.drop,problem:A,fix:F});
 }
 function change(text,n,initial=0){return [[text,()=>{c.choice=(c.choice<0?initial:(c.choice+1)%n);c.stepT=0}]]}
 const again=['من الأول',()=>{c.stepT=0;c.choice=-1}];
 add('badge',[O(-12,0,8.2,0,.54),O(-12,0,9,0,.16),arr(12,i=>B(0,7,.44,1,.4,.15).rotateZ(i*Math.PI/6).translate(-12,0,0))]);
 const count=display('count',-12,0,1.25);
 add('starA',star(-16,12,2.9));add('starB',star(-8,12,2.9));
 add('seal',[O(10,0,3.52,2,.47),O(10,0,2.78,2,.19),B(10,0,.61,2,1,2.5),D(10,.76,.68,2.6)]);
 const entrance=door+' badge count starA starB seal';
 function gateOpen(t){open(ease(t/1.15));parts.seal.visible=t<.1}
 let opening=scene(pc,'core1','إزاي الحتة دي تعرف إنك كسبت نجمة؟','من جوّه المعالج','خلّينا نبني آلة صغيرة نقدر نشوف كل خطوة بتعملها. في الآخر هنفتح المعالج ونشوف كل خطوة مكانها فين.','لفّ الشريحة وبعدين انتقل للعبة.',t=>{lit('core'+ix(t,8,1.3));return 'لعبة النجمتين'},closeView);
 opening.tag='البداية';
 scene(entrance,'starA','الباب ده تمنه نجمتين. هنجمعهم واحدة واحدة.','باب اللعبة','محصّلتش ولا نجمة لسه. كل ما تلمس نجمة، عايزين الآلة تعدّها. ولما نوصل لاتنين، ندفعهم والباب يفتح.','شاور على العداد والقفل.',t=>{count(0);parts.starA.rotation.y=.45*Math.sin(t*2);parts.starB.rotation.y=.45*Math.cos(t*2);return 'مطلوب نجمتين'},baseView,[mark('badge','الرصيد',-.23)]);
 // A single bulb and a pair of place-value bulbs.
 for(let i=1;i<=2;i++){
  let x=i===1?9:-9;add('bulb'+i,lamp(x,5,5));signal('glow'+i,[D(x,5,3.7,1,.8),arr(8,j=>B(0,6.3,.34,1.22,.38,1).rotateZ(j*Math.PI/4).translate(x,5,0))]);
  add('button'+i,[O(x,-11,3.1),D(x,-11,2.7,.4,1.1),star(x,-11,1.86,1.1)]);
  signal('press'+i,star(x,-11,1.9,2.1),gold);
 }
 const signals=n=>{parts.glow1.visible=!!(n&1);parts.glow2.visible=!!(n&2)};
 const lamps='bulb1 glow1 bulb2 glow2',controls='button1 button2 press1 press2';
 const lm=[mark('bulb1','١',.015,0,gold),mark('bulb2','٢',.015,0,gold)];
 add('lampBase',[B(0,-7,33,1,3),wire([[-9,-2],[-9,-7]]),wire([[9,-2],[9,-7]])]);
 lesson(1,'bulb1 glow1','bulb2 glow2 lampBase','bulb1','bulb2',(t,f,a)=>{
 let n=f?(a<0?2:a):Math.min(2,Math.floor(t/1.1));signals(f?n:Math.min(1,n));if(f)lit(null);
 return f?['صفر','واحد','اتنين','اتنين وواحد = ٣'][n]:['مطفية','نجمة واحدة','لسه نفس النور'][n]
 },{labels:lm,act:change('زوّد نجمة',4,3),hint:'استنى النجمة التانية. النور هيفضل زي ما هو.'});
 add('badwire',[wire([[-9,-8],[-9,-5],[9,-5],[9,-2.45]],.28),wire([[9,-8],[9,-5]],.28)]);
 add('split',[wire([[-9,-8],[-9,-6],[-4,-6],[-4,-4],[-9,-4],[-9,-2.4]],.26),wire([[9,-8],[9,-6],[4,-6],[4,-4],[9,-4],[9,-2.4]],.26),wire([[-9,-6,0],[-9,-6,-1.2],[4,-6,-1.2],[4,-5,0]],.18),wire([[9,-6,0],[9,-7.1,1.1],[-4,-7.1,1.1],[-4,-5,0]],.18),slab(4,-5,4,3,2,0),slab(-4,-5,4,3,2,0)]);
 const switches=[['المفتاح اليمين',()=>{c.choice=(c.choice<0?3:c.choice)^1}],['المفتاح الشمال',()=>{c.choice=(c.choice<0?3:c.choice)^2}]];
 lesson(2,lamps+' '+controls+' badwire','split','badwire','split',(t,f,a)=>{
 let n=f?(a<0?3:a):t<1?1:3,A=n&1,H=n>>1;parts.press1.visible=!!A;parts.press2.visible=!!H;signals(f?A+H:+!!n);
 return f?A+' + '+H+' = '+(A+H):n===3?'نجمتين والنتيجة ١':'أول نجمة'
 },{drop:'badwire',labels:lm,pre:lm,act:switches});
 add('finger',[D(-8,0,1),D(8,0,1),B(-1,3.9,16,.91,1.55,1).rotateZ(.50),wire([[-21,0],[-8,0]],.42),wire([[8,0],[21,0]],.42)]);
 signal('blocked',S(-9,0,1,1));const mos='substrate source drain oxide gate channel electrons';
 tint('electrons',green);
 function channel(t,a){let enabled=a<0?t%5>1.2:!!a;parts.channel.visible=parts.electrons.visible=enabled;parts.electrons.position.x=loop(t,.57)*3.5;return enabled?'الإشارة فتحت مسار':'المسار مقفول'}
 const contacts=[mark('gate','التحكّم',.008,0,gold)];
 lesson(3,'finger blocked',mos,'finger','gate',(t,f,a)=>{if(!f){move('blocked',[-21+12*cl(t%3),0,1]);return 'مستني إيدك'}return channel(t,a)},{drop:'finger blocked',labels:contacts,act:change('بدّل الإشارة',2),view:{yaw:-.19,pitch:.22,zoom:1.04,at:[0,0,0]}});
 // A storage pocket in the middle of the signal path.
 add('rail',[wire([[-21,0],[20,0]],.35),O(-21,0,1.1),O(20,0,1.1)]);
 add('pocket',[slab(0,0,10,12,2,0),frame(0,0,8.5,10.5,1.1),arr(4,i=>[B(-5.7,3-i*2,1.6,.65,.45),B(5.7,3-i*2,1.6,.65,.45)])]);
 const memory=display('memory',0,0);signal('token',star(-20,0,2.2,3.1),gold);
 lesson(4,'rail token','pocket memory','token','pocket',(t,f)=>{
 let p=t%6,phase=p%3;parts.token.visible=phase<1.62;move('token',[-20+(f?20:40)*ease(phase/1.6),0,3.4]);let total=+(p>=1.6)+ +(p>=4.6);memory(total);if(f)lit('memory');
 return !f?(phase>1.62?'الإشارة راحت':p<3?'الأولى':'التانية لوحدها'):['أول نجمة','الواحد محفوظ','الرصيد اتنين'][total]
 },{act:[again],labels:[mark('pocket','سجل',.01)]});
 // Three operation cards, selected by hand and then by a decoder.
 const sign=(i,x,y,z=1.2)=>i===1?[B(x,y-.78,4,.5,.62,z),B(x,y+.78,4,.5,.62,z)]:[B(x,y,4,.62,.62,z),i===0?B(x,y,.62,4,.62,z):null];
 const card=(i,x,y)=>[slab(x,y,6.7,6.7,1,0),frame(x,y,5.9,5.9,.55,.18),sign(i,x,y)];
 add('operands',[O(-16,5,5),O(16,5,5),wire([[-11,5],[-5,5]]),wire([[11,5],[5,5]])]);const lhs=display('lhs',-16,5),rhs=display('rhs',16,5);
 arr(3,i=>add('op'+i,card(i,0,5)));
 add('calculator',[alu(0,-6),wire([[0,1.5],[0,-3]])]);add('choose',arr(3,i=>card(i,-10+i*10,-12)));signal('pick',frame(0,-12,7.5,7.5,1.8,.47));
 const ops='op0 op1 op2',nums='operands lhs rhs',eq=['2 + 2 = 4','2 = 2','2 − 2 = 0'];
 function choose(k){lhs(2);rhs(2);arr(3,i=>parts['op'+i].visible=k===i);lit('op'+k);return eq[k]}
 lesson(5,nums+' op0','op1 op2 calculator','op0','calculator',(t,f,a)=>{let k=f?(a<0? [1,2,0][ix(t,3,2.55)]:a):0;return choose(k)},{labels:[mark('calculator','وحدة الحساب',-.083)],act:change('غيّر العملية',3,2)});
 add('control',[slab(0,-3,10,4,1.4,0),wire([[0,-1],[0,1.6]]),arr(3,i=>wire([[i*10-10,-8.6],[i*10-10,-7],[i*3-3,-5]],.25))]);
 signal('decode',S(0,0,.79));
 lesson(6,nums+' choose','control pick decode '+ops,'choose','control',(t,f,a)=>{
 lhs(2);rhs(2);if(!f)return 'العلامة ناقصة';let k=a<0?ix(t,3,3.1):a,x=k*10-10;move('pick',[x,-12,2]);travel('decode',[[x,-9,2],[x,-7,2],[0,-4,2],[0,2,2]],cl((t%3.1)/1.15)*.999);return choose(k)
 },{act:change('غيّر الكارت',3,1),labels:[mark('control','التحكّم',-.043,.094)]});
 add('timeRail',[wire([[-19,-3],[-5,-3],[0,-8],[6,-8],[11,-3],[16,-3]],.33),O(16,-3,5.4),O(-19,-3,2)]);
 const clockNumber=display('answer',16,-3);
 add('watch',[O(0,9,5),D(0,9,.65),arr(12,i=>B(0,4,.41,.91,.45).rotateZ(i*Math.PI/6).translate(0,9,0))]);
 add('hand',B(0,10.8,.47,3.66,.67,1));signal('runner',S(-18,-3,.95,1));
 lesson(7,'timeRail runner answer','watch hand','answer','watch',(t,f)=>{
 let u=t%4,angle=2*Math.PI*cl(u/2.05);parts.hand.rotation.z=-angle;parts.hand.position.set(Math.sin(angle)*1.8,(Math.cos(angle)-1)*1.8,0);travel('runner',[[-19,-3,1],[-5,-3,1],[0,-8,1],[6,-8,1],[11,-3,1]],cl(u/1.68)*.999);clockNumber(f&&u>=2.05?2:1);
 return f?(u>=2.05?'سجّلنا اتنين':'الحساب شغّال'):(u>.85?'سجّلنا بدري':'1 + 1')
 },{act:[again],hint:'بص على الرقم وقت وصول النقطة.'});

 // A four-card program. One-star attempts branch back to the start.
 const deck=arr(4,i=>card(i<3?i:2,-16,12-i*8));deck[3]=[slab(-16,-12,6.7,6.7,1,0),frame(-16,-12,3.4,5,.7),D(-15.2,-12,.39,1.1)];
 add('deck',deck);signal('index',frame(-16,12,7.5,7.5,1.45,.45),gold);
 add('meter',O(-6,0,4.8));const balance=display('balance',-6,0,.86);
 add('stuck',card(0,-16,12));
 const routine=door+' seal meter balance';
 function runProgram(t,a){
  let paid=a!==0,u=t%(paid?9:5.5),j=Math.min(paid?3:1,Math.floor(u/1.8)),b=paid?2:1;
  move('index',[-16,12-8*j,1.5]);balance(j<2?b:0);gateOpen(paid?u-5.4:-1);
  return paid?['الرصيد اتنين','ينفع ندخل','دفعنا نجمتين','الباب اتفتح'][j]:j?'ناقص نجمة':'الرصيد واحد'
 }
 const tryDoor=[['نجمة واحدة',()=>{c.choice=0;c.stepT=0}],['نجمتين',()=>{c.choice=1;c.stepT=0}]];
 lesson(8,routine+' stuck','deck index','stuck','deck',(t,f,a)=>{if(!f){balance(1);return 'مستني أمر'}lit('index');return runProgram(t,a)},{drop:'stuck',act:tryDoor,labels:[mark('meter','الرصيد')],hint:'شاور على الكارت الوحيد. لسه محتاجين باقي الأوامر.'});
 // One request, two journeys. The first miss fills the local copy.
 add('store',[bank(17,0,10,23,6,3),slab(17,0,11,24,.6,-1)]);
 add('reader',block(-18,0,8,10));add('road',[wire([[-14,-2],[12,-2]],.25),wire([[-14,2],[12,2]],.25)]);
 add('near',[slab(-6,0,6.3,8,1.6,0),frame(-6,0,5.6,7,.9,.24)]);
 signal('parcel',star(-14,2,1.45,2),gold);signal('saved',star(-6,0,1.8,2));
 const journey=[mark('store','الذاكرة'),mark('reader','المعالج')];
 lesson(9,'reader store road parcel','near saved','parcel','near',(t,f,a)=>{
 let local=f&&(a<0?t%8>3.5:!!a),u=local?(t%1.5)/1.5:(t%3.5)/3.5,x=local?-6:12;
 parts.saved.visible=!!local;travel('parcel',[[-14,2,2],[x,2,2],[x,-2,2],[-14,-2,2]],u);return local?'النسخة قريبة':'رحلة كاملة'
 },{act:change('بعيد أو قريب',2,1),pre:journey,labels:[...journey,mark('near','الكاش',-.135,0,gold)]});
 // Six discrete ticks versus four, same three cards and identical tick duration.
 add('lanes',arr(6,i=>[frame((i-2.5)*7,5,6.7,6.7,0,.19),frame((i-2.5)*7,-5,6.7,6.7,0,.19)]));
 let pair=arr(6,i=>mesh(card(i>>1,0,0).flat(Infinity).filter(Boolean).map(g=>g.scale(.76,.76,.76))));
 group('packets',pair).userData.noSelect=true;
 signal('cursor',frame(0,0,6.8,18,1.7,.29),gold);
 const laneLabels=[mark('lanes','نجيب',.004),mark('lanes','ننفّذ',-.211)];
 lesson(10,'lanes packets','cursor','packets','packets',(t,f)=>{
 let last=f?4:6,n=1+Math.min(last-1,Math.floor((t%(last*.88+1.7))/.88));
 pair.forEach((m,i)=>{let x=f?(i>>1)+i%2:i;m.visible=x<n;m.position.set((x-2.5)*7,i%2?-5:5,0)});move('cursor',[(n-3.5)*7,0,1.7]);
 return n===last?(f?'خلصنا في ٤ دقّات':'خلصنا في ٦ دقّات'):'دقّة '+n+' من '+last
 },{pre:laneLabels,labels:laneLabels,act:[again],hint:'عدّ الدقّات لحد ما التلات كروت يخلصوا.'});
 // Independent player balances can run in parallel, dependent tasks wait.
 const work=arr(8,i=>mesh(star(0,0,1.65,1.7)));group('tasks',work).userData.noSelect=true;
 const allButFirst=arr(7,i=>'core'+(i+1)).join(' ');
 lesson(11,'carrier silicon core0 tasks',allButFirst+' llc','core0','tasks',(t,f,a)=>{
 let seq=!f||a===1,slot=ix(t,8,1.14),u=ease(loop(t,1.14));
 work.forEach((m,i)=>{let q=seq?cl(slot+u-i):u,j=f?i:0;m.position.set((i-3.5)*5.3*(1-q)+cx(j)*q,17*(1-q)+cy(j)*q,1.5+Math.sin(q*Math.PI)*3);m.visible=!seq||i>=slot});
 return !f?'واحد ورا التاني':seq?'كل خطوة مستنيّة اللي قبلها':'تمن حسابات مع بعض'
 },{view:closeView,act:change('مستقلة أو مرتبطة',2,1),hint:'كل نجمة هنا بتمثّل حساب لاعب واحد.'});
 lesson(12,pc+' lid hot','sink fan rim','hot','fan',(t,f)=>{
 parts.fan.rotation.z=t*3.2;heat.forEach((m,i)=>{m.position.z=f?12:0;m.position.y=loop(t+i*.17,f?.78:2.25)*3;m.visible=f?i%2===0:true});
 return f?'الهوا بيشيل الحرارة':'حرارة بتتجمّع'
 },{view:{yaw:-.48,pitch:.24,zoom:.74,at:[0,0,3]},hint:'اتبع الخطوط الطالعة من سطح المعالج.'});
 // A walk from the package to a functional view of one core and an individual switching device.
 const tour=[];
 function visit(tag,vis,focus,say,what,why,draw,view=baseView,labels=[],act=[]){
 const s=scene(vis,focus,say,tag,what,why,draw,view,labels,act);s.tag=tag;tour.push(s);return s
 }
 const shell=visit('تحت الغطا',pc+' lid','lid','دلوقتي نفكّ المعالج ونشوف فين الحاجات اللي بنيناها.','ده نموذج تعليمي لمعالج كمبيوتر بثماني أنوية. الغطا المعدني بيوزّع الحرارة. تحته قطعة السيليكون اللي عليها الدواير.','لفّ الشريحة على جنب عشان تشوف الطبقات.',t=>'غطا ومجموعة دواير',{pitch:.16,yaw:-.62,zoom:.73,at:[0,0,5]});
 shell.explode={lid:[0,6,15]};shell.glass=true;
 visit('الأنوية',pc,'core1','كل مربع من دول نواة، وفي النص كاش مشترك.','الثمانية بيشتغلوا على مهام مختلفة. في المثال ده كل نواة عندها كاش قريب، والمستوى التالت مشترك بينهم.','اضغط «النواة التالية» أو «الكاش» وشاور على الجزء البرتقالي.',t=>{let i=c.choice<0?1:c.choice;lit(i===8?'llc':'core'+i);return i===8?'الكاش المشترك':'نواة '+(i+1)+' من ٨'},closeView,[],[['النواة التالية',()=>{c.choice=c.choice<0?2:(c.choice+1)%8}],['الكاش',()=>{c.choice=8}]]);
 add('registers',bank(-13,7,13,11,4,2));add('decoder',block(12,7,12,10));add('math',alu(0,-8,1.32));
 add('paths',[wire([[-16,1.5],[-16,-2],[-6,-2],[-6,-4.1]],.29),wire([[-10,1.5],[-10,0],[-2,0],[-2,-4.1]],.29),wire([[12,2],[12,-2],[5,-2],[5,-4.1]],.29),wire([[0,-12],[0,-15],[-22,-15],[-22,7],[-19.5,7]],.29)]);
 signal('spark',S(0,0,.95,2));
 const inside='registers decoder math paths spark';
 const blocks=[mark('registers','السجل'),mark('decoder','التحكّم'),mark('math','الحساب',-.098)];
 visit('جوه النواة',inside,'decoder','الكارت اختار الجمع. هنجيب الواحد المحفوظ ونزوّد عليه واحد.','دي خريطة مبسّطة للوظايف. وحدة التحكم تختار العملية، والسجل يطلع الرقم، ووحدة الحساب تجمع، والإجابة ترجع للسجل.','اتبع النقطة لحد ما ترجع للِّي حفظ النجمة الأولى.',t=>{
 let k=c.choice<0?ix(t,4,1.85):c.choice;
 let routes=[[[12,7,2],[12,-2,2],[5,-2,2],[5,-4,2]],[[-16,7,2],[-16,-2,2],[-6,-2,2],[-6,-5,2]],[[-6,-5,2],[0,-9,2],[0,-12,2]],[[0,-12,2],[0,-15,2],[-22,-15,2],[-22,7,2],[-16,7,2]]];
 travel('spark',routes[k],loop(t,1.85));lit(['decoder','registers','math','registers'][k]);return ['اختار الجمع','هات الواحد','1 + 1 = 2','احفظ الاتنين'][k]
 },baseView,blocks,[...change('الخطوة التالية',4,1),again]);
 visit('جوه الحساب',lamps+' '+controls+' split','split','فاكر اللمبتين؟ نفس فكرة الجمع موجودة هنا.','هنا بنكبّر خانة واحدة من الجمع. مكان المفاتيح اليدوية فيه ترانزستورات، ومكان اللمبات إشارات. تكرار الفكرة مع نقل الحمل بيسمح بجمع أرقام أكبر.','اقفل المفتاحين مع بعض وشوف إشارة الاتنين.',t=>{
 let n=c.choice<0?3:c.choice,A=n&1,H=n>>1;parts.press1.visible=!!A;parts.press2.visible=!!H;signals(A+H);return A+' + '+H+' = '+(A+H)
 },baseView,lm,switches);
 visit('أصغر مفتاح',mos,'gate','وتحت البوابة دي بتتكوّن قناة، من غير حركة ميكانيكية.','البوابة معزولة عن السيليكون. لما الجهد يبقى كفاية، يظهر مسار توصيل بين الطرفين. ده مقطع مبسّط عشان نشوف الفكرة.','بدّل الإشارة وراقب النقط تحت طبقة العزل.',t=>channel(t,c.choice),{pitch:.17,yaw:-.23,zoom:1.12,at:[0,0,0]},[mark('source','المصدر'),...contacts,mark('drain','المصرف')],change('بدّل الإشارة',2));
 const finish=visit('جرّب اللعبة',entrance,'count','لمّ نجمتين بنفسك. ادفعهم وشوف الباب هيفتح إزاي.','كل ضغطة بتزوّد العداد. لو دفعت بنجمة واحدة، الرصيد بيفضل زي ما هو والباب يفضل مقفول. بنجمتين، الرصيد يرجع صفر والباب يفتح.','اضغط «خد نجمة» وبعدين «ادفع». كرّر لحد ما الباب يفتح.',t=>{
 let demo=c.choice<0,now=demo?Math.min(2,Math.floor(t/1.35)):c.choice,paid=demo?t>=4.1:now===3;
 count(paid?0:now);parts.starA.visible=now<1;parts.starB.visible=now<2;gateOpen(paid?(demo?t-4.1:t):-1);
 return paid?'اتخصموا والباب اتفتح':c.denied?'لسه ناقص '+(2-now):now===2?'جاهز للدفع':'الرصيد '+now
 },baseView,[],[['خد نجمة',()=>{c.choice=c.choice<0||c.choice===3?1:Math.min(2,c.choice+1);c.denied=false;c.stepT=0}],['ادفع',()=>{if(c.choice===3)return;if(c.choice<0)c.choice=Math.min(2,Math.floor(c.stepT/1.35));c.denied=c.choice<2;if(!c.denied)c.choice=3;c.stepT=0}],['إعادة',()=>{c.choice=0;c.denied=false;c.stepT=0}]]);
 const keys=Object.keys(parts);
 for(const s of links)s.hide=keys.filter(k=>!s.vis.includes(k));
 model.steps=links;model.apartSkip=keys.filter(k=>!names(pc+' lid').includes(k));
 model.actions=ctx=>(links[ctx.step]?.opt||[]).map(([text,act])=>({text,act}));
 model.onStep=(ctx,j)=>{
 ctx.choice=-1;ctx.out='';ctx.denied=false;
 if(j<0){for(let k of keys)if(!links[ctx.prev]?.vis.includes(k))parts[k].visible=false;return}
 for(let k of keys){let g=parts[k];g.visible=true;g.position.set(0,0,0);g.rotation.set(0,0,0)}
 };
 model.tick=ctx=>{let s=links[ctx.step];if(s)ctx.out=s.draw(ctx.stepT)};
}};
export default model;
