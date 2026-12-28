// نموذج تعليمي. الأبعاد بالمليمتر. دليل DHL Express Easy Korea 2026، صفحة ٢، علبة ٣.
const BOX = [337,92,322]; // x,y,z. Dimensions and source are in models.json.
// من غير رفرنس: أحجام رموز الأقسام وأزمنة الانتقال. النظام والأرقام التجارية افتراضية.
// مثالان لنفس الفترة بعد انتهاء مهلة الاستبدال، مرجع الحساب عدد القطع المبيعة.
const sold=[1000,100], exchanges=[50,20], rates=sold.map((v,i)=>100*exchanges[i]/v);
const title='إزاي الذكاء الاصطناعي يبقى جزء من شغل الشركة؟';
const red='#ff9680', green='#8ef7c6', cream='#faeeda';
const label=(part,text,dy=0,color=cream,dx=0,size=.032)=>({part,text,at:[dx,dy,0],color,size});
const top=(t,c)=>label(null,t,-.009,c,0,.039);
const note=(name,what,cause)=>({name,what,cause});
const wide={pitch:.065,yaw:-.09,zoom:.91}, close={pitch:0,yaw:-.04,at:[-390,0,0],zoom:1.48};
const data={pitch:.045,yaw:-.09,at:[0,160,-130],zoom:1};
const floor={pitch:.06,yaw:-.045,at:[0,-210,200],zoom:1};
const boxLabel=(txt,color)=>label('rack',txt,0,color);
const card=(say,focus,labels,fx='',extra={})=>({say,focus:focus?[focus]:[],labels,fx,...extra});
const initial=['core','mail','api','rack','parcel','ask','answer'];
const LINKS=[
 {tag:'الاتصال',start:initial,view:floor,drop:['rack','parcel'],
  problem:card('قال حجزنا، طب إزاي آخر جاكيت اتباع لحد تاني؟','parcel',[top('تأكيد بلا حجز',red),label('mail','حجزنا'),boxLabel(c=>c.phase<1.5?'متاح ١':'اتباع لغيره',red)],'sold'),
  fix:card('بعتنا رسالة عبر الـ API، ورجع لنا نص بس.','api',[label('mail','رسالة العميل'),label('api','API',.006),label('core','مسوّدة')],'draft',{view:close}),
  info:note('الاتصال بالنموذج','التطبيق يبعت رسالة العميل ويرجّع اقتراح للموظف.','الرد لوحده ما بيغيّرش أي سجل في المخزن. في المثال ده وصلة النموذج بتفضل موجودة طول الحلقة.')},
 {tag:'السياسة',add:['books','extract','readPolicy'],view:{...data,at:[-170,250,-140],zoom:1.14},
  problem:card('قال تلاتين يوم. مين قال له إن دي سياستنا؟','core',[label('core','٣٠ يوم؟',0,red),label('mail','المعتمد ١٤')],'wrong'),
  fix:card('خلّيناه يفتح دليل الشركة ويجيب بند الاستبدال.','books',[label('books','سياسة الاستبدال'),label('mail','١٤ يوم',0,green)],'policy'),
  info:note('استرجاع المعلومات · RAG','البحث بيجيب فقرة من النسخة المعتمدة ويبعتها للنموذج مع السؤال.','تغيير السياسة محتاج تحديث المصدر وفهرسه. مهلة الأسبوعين هنا مثال لشركة افتراضية.')},
 {tag:'البيانات',add:['orders','stock','readOrder','readStock','rack','parcel'],view:data,
  problem:card('عرفنا المهلة، بس العميل استلم إمتى؟ والمقاس موجود؟','books',[label('books','١٤ يوم'),label('core','تاريخ الاستلام؟',0,red)],'missing'),
  fix:card('استلم من تلات أيام، وفاضل قطعة واحدة بالمقاس المطلوب.','stock',[label('orders','استلم من ٣ أيام'),label('stock','متاح ١'),boxLabel('المقاس الأكبر')],'read'),
  info:note('قراءة الطلب والمخزون','بعد التحقق من هوية العميل وملكية الطلب، بنسأل عن الاستلام وتوافر الموديل واللون والمقاس.','قراءة المخزون بتقول إيه المتاح لحظة السؤال، ومش بتضمن إنه هيفضل موجود.')},
 {tag:'الحجز',add:['gate','stamp','write','receipt','lock'],view:{...floor,at:[280,0,0],zoom:1.07},
  problem:card('إيه اللي يمنع عميل تاني يشتريها دلوقتي؟','parcel',[boxLabel(c=>c.phase<1.5?'متاح للبيع':'سبقنا عميل',red),label('core','قراءة فقط')],'race'),
  fix:card('الموظف وافق، والمخزن حجز القطعة ورجّع رقم الحجز.','gate',[boxLabel(c=>c.denied?'متاح ١':c.phase<1.4?'مراجعة':'محجوز ١'),top(c=>c.denied?'الموظف رفض':c.phase<1?'موافقة الموظف':c.phase<1.4?'تنفيذ':'حجز ٤١٨')],'reserve'),
  info:note('أداة حجز محدودة','الاختيار هنا يحاكي قرار الموظف. نظام المخزن بيفحص المتاح وبيخصّص القطعة في عملية واحدة.','ما نبعتش تأكيد من غير رقم حجز ناجح. لو العملية مرفوضة، القطعة تفضل متاحة.')},
 {tag:'الشحن',add:['lift','belt','van'],view:floor,
  problem:card('اتحجزت، بس مين هيبلّغ المخزن والشحن؟','rack',[boxLabel('في انتظار التجهيز',red)],'stuck'),
  fix:card('الحجز يفتح مهمة تجهيز، وبعد المسح الطلب يروح للشحن.','parcel',[label('van','الشحن'),boxLabel(c=>c.phase<1.4?'تجهيز':c.phase<4?'اتمسح الباركود':'خرج للشحن',green)],'ship'),
  info:note('طلب واحد بين الفرق','رقم ٤١٨ بيربط خدمة العملاء بالتجهيز والشحن. جرّب إعادة الحركة وشوف الطرد نفسه بيتنقل.','تسليم مهمة بعد إتمام اللي قبلها قاعدة ثابتة، ما بتحتاجش قرار من النموذج كل مرة.')},
 {tag:'الوكيل',add:['fork','choice','branch','alternative','human'],view:{...floor,at:[0,-345,335]},
  problem:card('طب لو القطعة خلصت قبل ما الحجز يتم؟','rack',[boxLabel('نفد المقاس',red),label('belt','المسار وقف',0,red)],'empty',{without:['parcel','receipt','stamp','write']}),
  fix:card('الوكيل يختار فرع تاني أو بديل أو يحوّلها لموظف.','choice',[label('branch','فرع تاني'),label('alternative','بديل'),label('human','موظف'),top(c=>['بحث في فرع','عرض بديل','تحويل لموظف'][c.route])],'route',{without:['parcel','receipt','stamp','write']}),
  info:note('اختيار الخطوة التالية','غيّر حالة الفرع من الأزرار. لو فيه نفس القطعة، نطلب حجزها. لو مفيش، نعرض بديل أو نحوّل الطلب.','حدود الصلاحية ثابتة. اختيار مسار مش موافقة على تغيير المنتج أو تأكيد حجزه.')},
 {tag:'التحليل',add:['chart','bars','ruler'],view:{...floor,at:[0,-450,400],zoom:.92},
  problem:card('خمسين استبدال ولا عشرين؟ أنهي موديل عنده مشكلة أكبر؟','fork',[label('branch','٥٠ استبدال',0,red),label('human','٢٠ استبدال',0,red)],'counts'),
  fix:card('لما قسمنا على المبيعات، الموديل التاني طلع أربع أضعاف.','bars',[label('bars','٥٪',-.073,cream,-.040),label('bars','٢٠٪',-.010,cream,.04),label('ruler','جدول المقاسات',-.011)],'chart'),
  info:note('المقارنة بالنسبة','النموذج يجمع أسباب الشكاوى. التقارير تحسب ٥٠ من ١٠٠٠ و٢٠ من ١٠٠ لنفس الفترة.','٥٪ مقابل ٢٠٪. في مثالنا راجع فريق المنتج القياسات واكتشف جدول مقاسات غلط. النسبة لوحدها ما تثبتش السبب.')},
 {tag:'الاختبار',add:['raceTrack','pair','winner'],view:floor,
  problem:card('طلبين وصلوا مع بعض، والاتنين شافوا نفس القطعة.','pair',[top('طلبين على قطعة',red),boxLabel('متاح ١')],'double',{with:['pair','raceTrack','winner'],without:['receipt','stamp','write']}),
  fix:card('بنعيد السباق قبل كل تحديث. تأكيد واحد بس يطلع.','winner',[top(c=>c.stockLeft?'اختبار الحجز':'فاز الطلب '+c.claims[0],green),boxLabel(c=>c.stockLeft?'متاح ١':'متاح ٠'),label('van',c=>c.phase<1.25?'أ       ب':'تأكيد واحد',0,green)],'test',{without:['receipt','stamp','write']}),
  info:note('اختبار التزامن','شغّل السباق بالعكس. أول عملية ناجحة تخصم القطعة، والتانية تعيد فحص المتاح وتوقف التأكيد.','نجاح الاختبار معناه حجز واحد وتأكيد واحد ومخزون صفر، بغض النظر عن مين وصل الأول.')},
 {tag:'التكامل',drop:['raceTrack','pair','winner'],view:wide,
  problem:card('لو فكّينا كل ده، إيه اللي هيفضل؟','core',[top('نفس النموذج')],'strip'),
  fix:card('نفس النموذج، بس دلوقتي الشركة تقدر تنفّذ وتراجع النتيجة.','core',[top('من الرسالة للشحن')],'whole'),
  info:note('منظومة واحدة','جرّب تفك المجسّم أو تمسك جزء وتبعده وتشوف وظيفته. ارجع خطوة علشان تعزل المكعب.','الواجهة لسه موجودة. زوّدنا مصادر وأدوات بصلاحيات، وربطنا فرق الشركة بنتيجة نقدر نقيسها.')}
];
const all=[...new Set(LINKS.flatMap(l=>[...l.start||[],...l.add||[]]))];
const complete=all.filter(n=>!['raceTrack','pair','winner'].includes(n));
const hide=names=>all.filter(n=>!names.includes(n));
const info={}, steps=[{tag:'البداية',say:'العميل عايز مقاس أكبر. إزاي نضمن إنه يوصله؟',view:wide,fx:'whole',hide:hide(complete),focus:['core'],labels:[top('آخر جاكيت')],about:note('طلب استبدال','عميل عايز مقاس أكبر. اتبع القطعة من الرسالة للشحن.','البيانات افتراضية. كل مرحلة بتضيف حاجة محتاجينها لحل مشكلة جديدة.')}];
const active=new Set();
for(const l of LINKS){
 for(const n of [...l.start||[],...l.add||[]])info[n]=l.info;
 for(const n of l.start||[])active.add(n);
 for(const [i,d] of [l.problem,l.fix].entries()){
  if(i){for(const n of l.drop||[])active.delete(n);for(const n of l.add||[])active.add(n)}
  let show=[...active,...d.with||[]].filter(n=>!d.without?.includes(n));
  if(d.fx==='strip')show=complete;
  const explode={};if(!i)for(const n of l.add||[])if(!show.includes(n))explode[n]=[0,460,-180];
  const {with:added,without,...s}=d;
  steps.push({view:l.view,...s,about:l.info,hide:hide(show),explode,...i?{}:{tag:l.tag}});
 }
}
steps.push({tag:'النتيجة',say:'البديل اتشحن، وفريق المنتج صحّح جدول المقاسات.',fx:'end',focus:['parcel'],hide:hide(complete),view:wide,labels:[top('اتشحن البديل',green)],about:note('الطلب ٤١٨','الطرد اتسلّم للشحن وجدول المقاسات اتصلّح.','نقيس وقت الحل ونسبة الاستبدال بعد اكتمال المهلة للطلبات الجديدة.')});
const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
function build(c){
 const T=c.THREE, vec=a=>new T.Vector3(...a), pi=Math.PI;
 // Batch the static solids of each movable object into one geometry for the headset.
 let bucket=[];
 function solid(g,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);bucket.push(g);
 }
 const box=(x,y,z,w,h,d,rz=0,ry=0)=>solid(new T.BoxGeometry(w,h,d),x,y,z,0,ry,rz);
 const cyl=(x,y,z,r,h,rx=0,rz=0,n=20)=>solid(new T.CylinderGeometry(r,r,h,n),x,y,z,rx,0,rz);
 function rod(a,b,r=9){
  let v=vec(b).sub(vec(a)),p=vec(a).lerp(vec(b),.5);
  solid(new T.CylinderGeometry(r,r,v.length(),8).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())),...p.toArray());
 }
 function flush(name,x,y,z,passive=false){
  const v=[],n=[];
  for(const g of bucket){const b=g.index?g.toNonIndexed():g;v.push(...b.attributes.position.array);n.push(...b.attributes.normal.array);if(b!==g)b.dispose();g.dispose()}
  bucket=[];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  const m=new T.Mesh(g);m.position.set(x,y,z);if(passive)m.userData.noSelect=true;
  return c.part(name,m);
 }
 const rail=(x,y,z,w,d)=>{box(x,y,z,w,22,d);box(x,y-23,z,w-38,19,d-38)};
 const hoop=(x,y,z,r,t=8,rx=0)=>solid(new T.TorusGeometry(r,t,6,36),x,y,z,rx);
 const tick=(x,y,z)=>{rod([x-60,y,z],[x-18,y-41,z],14);rod([x-18,y-41,z],[x+64,y+56,z],14)};
 const paper=(x,y,z,w=200)=>{box(x,y,z,w,w*1.18,12);for(let i=0;i<3;i++)box(x,y+0.24*w-i*w*.215,z+11,w*(i===2?.41:.68),10,9)};
 const flow=(key,points,count=5,r=19)=>{const f=c.flow(key,{points,count,radius:r});f.userData.ignoreSize=true;c.streams.push(f)};
 c.streams=[];
 // Microprocessor with the two letters constructed as raised strokes.
 box(0,0,0,354,354,354);box(0,0,184,284,284,14);
 for(const side of [-1,1])for(let j=-2;j<=2;j++){box(192*side,j*55,0,30,18,196);box(j*55,192*side,0,18,30,196)}
 for(let k of [-1,1])rod([-46+55*k,-66,205],[-46,72,205],14);
 box(-46,-16,206,72,22,19);box(70,0,206,23,144,23);for(const y of [-64,64])box(70,y,206,67,19,23);
 c.core=flush('core',0,0,0);
 box(0,0,0,358,231,58);
 for(let k of [-1,1]){rod([0,-20,39],[175*k,110,39],10);rod([171*k,-110,36],[43*k,5,36],7)}
 rail(0,-154,0,433,245);flush('mail',-843,0,0);
 for(let y of [-52,52]){rod([-114,y,0],[114,y,0],9);for(let k of [-1,1])rod([Math.sign(y)*114,y,0],[Math.sign(y)*73,y+k*32,0],9)}
 flush('api',-435,0,0);
 flow('ask',[[-655,52,0],[-445,52,0],[-215,52,0]],3,20);flow('answer',[[-215,-52,0],[-445,-52,0],[-655,-52,0]],3,20);
 // Reference shelf, order history and stock, on the tier behind the cube.
 rail(0,-152,0,485,243);
 for(let i=-3;i<=3;i++){let h=218+(i*i%5)*15;box(i*57,h/2-140,0,48,h,175);box(i*57,-89,94,49,13,10)}
 flush('books',0,525,-420);paper(0,0,0,144);c.page=flush('extract',0,465,-284,true);
 flow('readPolicy',[[0,383,-305],[0,284,-183],[0,205,-105]],3,14);
 for(const [key,x] of [['orders',-832],['stock',832]]){
  for(let k=-1;k<=1;k++)cyl(0,k*94,0,161,75,0,0,32);
  cyl(0,148,0,136,12);rail(0,-163,0,392,345);flush(key,x,520,-420);
  flow(x>0?'readStock':'readOrder',[[x,405,-320],[x*.82,291,-274],[x*.42,262,-202],[Math.sign(x)*160,181,-92]]);
 }
 // Warehouse, box and approval gate.
 rail(0,-121,0,503,395);for(let k of [-1,1])box(k*226,2,-178,28,233,30);
 for(let k of [-1,1])rod([k*241,108,-178],[0,198,-178],15);
 box(0,101,-176,459,20,24);flush('rack',821,0,0);
 box(0,0,0,...BOX);box(0,47,0,55,4,322);box(0,0,161,55,92,4);box(86,48,10,88,4,115);
 for(let i=0;i<6;i++)box(60+i*10,52,10,4+i%2*3,4,70);
 c.parcel=flush('parcel',821,-64,0);
 for(let k of [-1,1])box(0,-54,120*k,54,182,30);box(0,54,0,57,37,272);hoop(0,139,0,94,14);flush('gate',410,0,0);
 tick(0,0,0);c.stamp=flush('stamp',410,139,20,true);
 flow('write',[[208,0,0],[357,0,0],[556,0,0],[623,0,0]],4);
 flow('receipt',[[637,-80,72],[385,-80,74],[200,-80,72]],3,14);
 // A stock allocation is visible on the shelf even before the box moves.
 hoop(0,46,0,41,10);box(0,0,0,118,71,24);c.lock=flush('lock',821,-66,188,true);
 // Goods lift, belt, dispatch van. The same package travels on all three.
 for(let k of [-1,1])box(k*208,0,0,24,427,26);
 box(0,-201,0,436,23,34);flush('lift',821,-316,224);
 for(let k of [-1,1])box(0,-10,k*178,1480,44,22);
 for(let j=0;j<14;j++)cyl(-646+100*j,0,0,34,334,pi/2,0,12);
 for(let x of [-588,588])box(x,-61,0,30,83,300);
 flush('belt',336,-551,449);
 box(36,-84,0,456,30,357);box(-239,35,0,186,247,320);box(-365,-9,0,72,158,320);box(-234,76,168,119,96,14);
 for(let x of [-260,157])for(let z of [-155,155]){cyl(x,-105,z,68,53,pi/2);cyl(x,-105,z,31,64,pi/2)}
 flush('van',-697,-448,449);
 // Alternatives, grouped under the operations tier.
 for(let x of [-720,0,720])rod([0,0,0],[x,-131,80],10);
 cyl(0,0,0,48,30,pi/2);flush('fork',0,-726,535);
 cyl(0,0,0,34,34,pi/2);c.choice=flush('choice',0,-726,560,true);
 for(const [n,x] of [['branch',-720],['alternative',0],['human',720]]){
   rail(0,-91,0,307,179);
   if(n==='branch'){box(0,0,0,212,155,113);box(0,82,0,240,20,135);box(0,-14,63,100,123,16)}
   if(n==='alternative'){box(-41,-25,20,138,113,106);box(64,0,-48,103,153,115)}
   if(n==='human'){hoop(0,18,0,92,14);for(const k of [-1,1])box(k*91,0,0,33,90,77);rod([91,-32,21],[32,-62,92],10)}
   flush(n,x,-955,612)
 }
 // Analysis base. Column heights have a common zero and scale.
 rail(0,0,0,1180,255);flush('chart',0,-1460,842);
 rates.forEach((r,i)=>box(i*420-210,9*r,0,153,18*r,151));
 c.bars=flush('bars',0,-1449,842);
 box(0,0,0,102,300,22);for(let i=0;i<8;i++)box(-25,i*36-122,17,i%2?36:56,7,10);
 flush('ruler',756,-1290,842);
 // A short pair of lanes for the two simultaneous requests.
 for(const k of [-1,1])rod([k*470,0,0],[0,0,0],11);
 hoop(0,0,0,115,12);flush('raceTrack',0,-303,208);
 for(let k of [-1,1]){paper(0,0,0,115);if(k<0)c.a=flush('pair',-470,-303,244);else c.b=flush('winner',470,-303,244)}
 // Make both test cards one visible pair before the winning one is highlighted.
}
function reset(c){
 if(steps[c.step]?.fx==='strip')steps[c.step].explode={};
 c.since=c.stepT;c.phase=0;c.route=0;c.denied=false;c.first=false;c.stockLeft=1;c.claims=[];
}
function actions(c){
 const fx=steps[c.step]?.fx, button=(text,fn)=>({text,act(){reset(c);fn?.()}});
 if(fx==='route')return ['فرع متاح','بديل فقط','تصعيد'].map((x,i)=>button(x,()=>{c.route=i}));
 if(fx==='reserve')return [button('موافقة'),button('رفض',()=>{c.denied=true})];
 if(fx==='test')return [button('أ أولاً'),button('ب أولاً',()=>{c.first=true})];
 if(fx==='chart')return [button('قارن النسب')];
 if(['ship','whole','sold','strip'].includes(fx))return [button('إعادة المشهد')];
 return [];
}
function tick(c){
 const s=steps[c.step];if(!s)return;
 const f=s.fx, parts=c.parts;
 const t=c.phase=Math.max(0,c.stepT-c.since);
 const e=(a,d)=>smooth((t-a)/d), run=f==='whole'||f==='ship'||f==='end';
 for(const line of c.streams)line.move(c.dt*.51);
 c.core.rotation.y=Math.sin(c.t*.83)*.104;c.core.position.y=Math.sin(2*c.t)*8;
 const k=(t%3)/3;
 c.page.position.set(0,-201*k,183*k);c.page.scale.setScalar(.86*Math.sin(Math.PI*k)+.001);
 const granted=!c.denied,gate=f==='reserve',cert=gate?(granted?e(.74,.42):0):1;
 c.lock.visible=!['route','empty','double','test'].includes(f);
 c.lock.scale.setScalar(Math.max(.001,gate?(granted?e(1.26,.25):0):run?1-smooth(((f==='end'?5:f==='whole'?t%8:t)-.04)/.26):1));
 c.stamp.scale.setScalar(Math.max(.001,cert));
 if(gate)s.focus[0]=granted&&t>=1.45?'lock':'gate';
 parts.write.object.visible=!gate||(granted&&t>.92);parts.receipt.object.visible=!gate||(granted&&t>1.4);
 // Relative to the shelf. Keep package corners inside the rack, then move forward
 // through the open face, descend between the guides and roll onto the van bed.
 let x=0,y=0,z=0,sc=1;
 if(f==='sold'||f==='race'){
  const p=e(.48,1.02);z=417*p;x=242*e(1.35,.52);sc=1-e(1.35,.52);
 }else if(run){
  const a=f==='end'?6:f==='whole'?t%8:t;
  z=449*smooth((a-.3)/1.06);y=-407*smooth((a-1.36)/1.06);x=-1482*smooth((a-2.42)/2.04);
  if(f==='whole')sc=smooth(a/.27)*(1-smooth((a-7.4)/.56));
 }
 c.parcel.position.set(x,y,z);c.parcel.scale.setScalar(Math.max(.001,sc));
 const j=e(.2,1.6);c.choice.visible=f==='route';c.choice.position.set((c.route-1)*720*j,-131*j,79*j);
 if(f==='route')s.focus[0]=j<.88?'choice':['branch','alternative','human'][c.route];
 c.bars.scale.y=f==='chart'?Math.max(.001,e(.3,1.28)):1;
 const test=f==='test';
 if(test){
  // Both read the same one remaining unit. Re-check availability at commit.
  if(t>=1.25&&!c.claims.length){
   const order=c.first?['ب','أ']:['أ','ب'];
   for(const id of order)if(c.stockLeft>0){c.stockLeft--;c.claims.push(id)}
  }
  s.focus[0]=c.first?'winner':'pair';
 }
 const p=e(.15,1.1);
 for(const [obj,dir] of [[c.a,1],[c.b,-1]]){
  const win=test&&(dir>0)!==c.first;
  obj.position.set(dir*(win?470:310)*p,win?0:-37*e(1.1,.3),0);
  obj.scale.setScalar(test&&!win?1-.68*e(1.2,.43):1);
 }
 // Isolate the model, then rerun assembly. Don't mutate the engine's grab pivots.
 for(const [i,n] of complete.entries()){
  if(n==='core')continue;
  const q=parts[n],collapse=f==='strip'?e(.08+(complete.length-i)*.049,.67):0;
  if(f==='strip')q.object.visible=collapse<.998;
  else if(!['write','receipt','lock','choice'].includes(n))q.object.visible=true;
  if(f==='strip')s.explode[n]=[q.home.x*.62*collapse,(q.home.y-90)*.6*collapse,420*collapse];
 }
}

export default {title,size:.48,build,steps,info,infoTitles:[['what','اللي بيحصل'],['cause','السبب']],stepsName:['المراحل','مرحلة'],apartAll:true,apartSkip:['raceTrack','pair','winner'],onStep:reset,actions,tick};
