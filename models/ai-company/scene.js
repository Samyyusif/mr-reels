// المجسم مخطط وظيفي، مش مقياس مصنع. الوحدات مم على لوحة شرح افتراضية.
// من غير رفرنس: أماكن وأحجام الرموز، زمن الخدمة والتكلفة وحجم الدفعة وحد إعادة الطلب.
// Lewis et al. 2005.11401 + Pinecone: استرجاع أقرب المقاطع. إسقاط تعليمي في ثلاثة أبعاد.
// OpenAI function calling، Anthropic Building effective agents، AWS Step Functions وEventBridge، Azure API Management.
// البيانات محلية للتوضيح، ولا يرسل المشهد أي طلب إلى أنظمة حقيقية.
const title='إزاي نربط الذكاء الاصطناعي بالشركة؟';
const X=[-920,-460,0,460,920], names=['استقبال','بحث','مراجعة','قرار','تنفيذ'];
const devices=['api','rag','link','tools','workflow','agent','bus','gateway'];
const seats=[[-460,1000,10],[-865,1270,-200],[0,838,10],[510,810,85],[-220,267,145],[832,1245,-185],[-1170,650,-100],[0,1770,-290]];
const routes=['فرع تاني','منتج بديل','مراجعة بشرية'];
const RED='#ff8175',MINT='#88ffe2',WHITE='#fff1d1';
const actNames=['API','RAG','ربط البيانات','أدوات التنفيذ','تنسيق العملية','الوكيل','ناقل الأحداث','بوابة الشركة'];
const E=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x)), arab=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const L=(part,text,dy=0,color=WHITE,dx=0,size=.033)=>({part,text,at:[dx,dy,0],color,size});
const top=(text,color=WHITE,dx=0)=>L(null,text,-.02,color,dx,.036);
const N=(name,what,cause)=>({name,what,cause});
const manual=N('العملية اليدوية','الطلب يمر بالاستقبال والبحث والمراجعة والقرار والتنفيذ. زوّد الضغط وتابع المكعبات الحمرا.','العداد يعرض زمن أول طلب في محاكاة تعليمية. نفس الدفعة بتتعاد عشان تقارن الخطوات.');
const LINKS=[
 ['الربط','بننسخ كل رسالة يدوي. إزاي نسرّع التصنيف؟','وصلنا التطبيق بالنموذج، فالتصنيف بقى أسرع والبحث لسه يدوي.',
 'استدعاء النموذج لتصنيف الطلب. السهم الأول يبعت النص والتاني يرجّع التصنيف.','النموذج هنا خارج حدود الشركة، ومعاه نص الرسالة بس. مفيش قراءة أو تعديل لسجلات الشركة.','التصنيف يدوي','التصنيف تلقائي','التصنيف رجع يدوي'],
 ['المعرفة','صنّفنا الطلب. مين هيفتح الدليل ويدوّر على البند؟','حوّلنا النصوص لمتجهات، وبعتنا أقرب المقاطع مع السؤال.',
 'الفهرسة بتحوّل مقاطع الدليل لنقط. بنقارن نقطة السؤال بالنقط ونرجّع أقرب تلات مقاطع للنموذج.','القرب هنا بالمسافة في رسم مبسط. الاسترجاع بيساعد الموظف يراجع المصدر، ومش ضمان لصحة الرد.','البحث متراكم','استرجاع ٣ مقاطع','رجع البحث اليدوي'],
 ['البيانات','عرفنا السياسة. طب العميل طلب إيه والمخزون فيه كام؟','وصلنا الطلبات والعملاء والمخزون للقراءة حسب الصلاحيات.',
 'ثلاثة مسارات تجمع سجل العميل من CRM والطلب من ERP والكمية من قاعدة المخزون.','التطبيق يراجع الهوية وملكية الطلب. اتجاه النبضات هنا قراءة فقط، لسه محدش عدّل السجلات.','مراجعة ٣ أنظمة','قراءة مباشرة','انقطعت البيانات الحية'],
 ['التنفيذ','عرفنا المطلوب، بس مين هيسجّله في النظام؟','الأداة تنفّذ بعد التحقق من الصلاحية، والسجل يظهر تحت.',
 'ركّب أداة إنشاء الطلب وأداة تحديث السجل. النموذج يقترح الاستدعاء، والتطبيق يراجع الصلاحيات وينفّذ.','بدّل بين السماح والرفض. السجل بيتكتب في نظام الطلبات بعد الموافقة فقط.','إدخال يدوي','سجل جديد','رجع الإدخال اليدوي'],
 ['التنسيق','الأدوات جاهزة. مين هيبلّغ كل قسم إن دوره جه؟','مسار العمل بيربط الخطوات وبيوقف الاستثناء عند بوابة القرار.',
 'ارفع لوحة التشغيل. هتلاقي مسار العادي وتفرع للمراجعة. المنسّق ينقل نتيجة كل خطوة للي بعدها.','الشروط الثابتة تعالج الطلب العادي. الطلب الأحمر محتاج قرار إضافي لما المسار المتوقع يفشل.','انتظار بين الأقسام','تسليم تلقائي','رجع انتظار التسليم'],
 ['الوكيل','المسار مقفول. نعمل إيه بالطلب اللي وقف؟','الوكيل راجع النتيجة واختار مسار تاني من المسموح.',
 'الهدف والخطة والحالة والأدوات وملاحظة النتيجة ظاهرين حوالين وحدة الوكيل. اقفل الفرع أو ارجّع فتحه.','لو الفرع غير متاح، نعرض البديل. لو البديل مش مناسب، نحوّل لموظف. مفيش تغيير منتج من غير موافقة.','استثناء متوقف','اختيار مسار','الاستثناء معلّق'],
 ['الأحداث','المخزون قلّ، ليه مستنيين موظف يلاحظ؟','حدث نقص المخزون وصل للوكيل، فجهّز طلب شراء للمراجعة.',
 'اسحب قطعة من المخزون. عند نزول الكمية لأقل من قطعتين، ناقل الأحداث يوجّه الإشارة للوكيل.','المحاكاة بتفتح مسوّدة واحدة لكل عبور للحد، من غير شراء فعلي أو تكرار كل ثانية.','لا يوجد تنبيه','تنبيه ثم مسوّدة','توقف التشغيل الاستباقي'],
 ['المؤسسة','كل قسم شغّال لوحده. مين بيراجع الصلاحيات والتكلفة؟','بوابة مشتركة بتراقب استهلاك الأقسام وتطبّق حدود كل قسم.',
 'المبيعات والمخازن والمالية والموارد البشرية بيستخدموا نفس البوابة. افتح القياسات وجرّب طلب غير مصرح.','صلاحيات البيانات والأدوات موجودة من البداية. البوابة بتوحّد المراقبة والتدقيق وحدود الاستهلاك. الأرقام افتراضية.','متابعة متفرقة','رقابة موحّدة','متابعة منفصلة']
];
const info={core:N('النموذج','بيصنّف الرسالة ويقترح إجراء حسب المعلومات المتاحة.','نفس النموذج في كل المراحل. شوف إيه اللي بيتغيّر لما تفصل الوصلات.'),floor:manual,stockItem:N('المخزون','اسحب الصندوق أو اضغط اسحب قطعة.','وصول الكمية لقطعة واحدة بيطلق حدث في وجود الناقل.')};
Object.assign(info,{
 create:N('إنشاء طلب','قطعة علامة الجمع تطلب إضافة سجل في نظام الطلبات.','افصلها، والإنشاء يرجع للموظف.'),
 edit:N('تحديث السجل','قطعة القلم بتطلب ربط سجل العميل بالطلب.','تسجيل الطلب وتحديث بيانات العميل صلاحيتين مستقلتين.'),
 crm:N('CRM','بيانات العميل والتواصل معاه.','نرجّع البيانات المسموحة بس بعد التحقق من هوية العميل.'),
 erp:N('ERP','هنا بيتسجّل الطلب بعد الموافقة.','النموذج يقترح، ونظام الشركة يتحقق وينفّذ.'),
 db:N('المخزون','قراءة الكمية المتاحة.','قراءة العدد مش حجز فعلي.')
});
const base=['worker1','worker2','worker3','worker4','floor','requests','workers','signals','queue','badges'];
const layer=[
 ['core','api','apiWire','inbound','outbound'],
 ['rag','vectors','query','near','docs','snippet','encoder','indexing'],
 ['link','crm','erp','db','reads','dataLine','stockItem','fixedStock'],
 ['tools','create','edit','writes','record','access','updated','barrier'],
 ['workflow','paths','pathsLit','approval'],
 ['agent','goal','plan','state','kit','observe','branches','routeDot'],
 ['bus','events','draft','busWire'],
 ['gateway','sales','warehouse','finance','hr','audit','govWire','meters']
];
const all=[...base,...layer.flat(),'dock'];
const WIDE={yaw:-.09,pitch:-.12,at:[0,858,0],zoom:.92};
const DETAIL={yaw:-.04,pitch:-.12,at:[0,673,15],zoom:1.02};
const steps=[], equipped=n=>[...base,...layer.slice(0,n).flat()];
function step(n,fx,say,about,opts={}){
 const keep=new Set(equipped(n));
 if(opts.part&&fx==='fit'){keep.add(opts.part);keep.add('dock');if(n===0)keep.add('core')}
 steps.push({n,fx,say,about,view:n>=7?WIDE:DETAIL,labels:[],focus:[],explode:{},hide:all.filter(k=>!keep.has(k)),...opts});
}
const metrics=()=>[top(c=>'أول طلب '+arab(c.total.toFixed(1))+' ث',WHITE,-.108),top(c=>'تم '+arab(c.done)+' من '+arab(c.qty),MINT,.105)];
const stLabels=()=>names.map((x,i)=>L('floor',x,-.099,WHITE,(i-2)*.093,.027));
const brief=N('تجربة التكامل','فوق النموذج وأدواته، في النص أنظمة الشركة، وتحت مسار الطلب.','تابع نفس الطلب خلال ٩ مراحل. في النهاية افصل كل قطعة وشوف أثرها.');
step(8,'intro','إيه اللي بيتغيّر في الشغل لما نوصّل النموذج بالشركة؟',brief,{tag:'البداية',focus:['core'],labels:[top('٣ طبقات'),L('rag','الذكاء',.003),L('crm','الأنظمة',.002),L('floor','العملية',-.102)]});
step(0,'manual','زوّد الطلبات. شايف الطابور الأحمر قدام الموظف؟',manual,{tag:'يدوي',view:{at:[0,35,365],zoom:1.07,pitch:-.02},labels:[...metrics(),...stLabels()]});
for(let i=0;i<LINKS.length;i++){
 const [tag,p,f,w,b,missing,solved]=LINKS[i], part=devices[i],about=N(actNames[i],w,b);
 for(const name of layer[i])if(!info[name])info[name]=about;
 const lab=i===0?[L('core','AI'),L('api','API',-.074)]:i===1?[L('rag',c=>c.searchStatus),L('docs','مستندات',-.07,WHITE,-.008,.027)]:i===2?[L('crm','CRM'),L('erp','ERP'),L('db','DB')]:i===3?[L('tools','إنشاء وتحديث',.002)]:i===4?[L('approval','قرار',.034)]:i===5?[L('agent',c=>c.expanded?'':routes[c.route],.006),...['goal','plan','state','kit','observe'].map((n,j)=>L(n,c=>c.expanded?['هدف','خطة','حالة','أدوات','نتيجة'][j]:'',[-.003,-.02,-.06,-.08,-.02][j],WHITE,[0,.032,.023,-.032,-.033][j],.027))]:i===6?[L('db',c=>'رصيد '+arab(c.stock)),L('draft',c=>c.purchase?'طلب شراء':'',.003,MINT)]:['sales','warehouse','finance','hr'].map((n,k)=>L(n,['مبيعات','مخازن','مالية','موارد بشرية'][k],.002,WHITE,0,.029));
 const focus=part;
 step(i,'fit',p,about,{tag,part,index:i,focus:[focus],select:part,view:i>5?WIDE:DETAIL,labels:[top(c=>c.connected?'تم التركيب':missing,WHITE,-.101),top(c=>c.connected?solved:actNames[i],MINT,.101)]});
 step(i+1,'live',f,about,{part,index:i,focus:[focus],labels:[...(i===7?[]:metrics()),...lab,L('floor',c=>c.status,-.119,MINT,0,.031)]});
}
const inspect=N('سجل محاكاة البوابة','الأعمدة بتعرض الاستدعاءات والطلبات المرفوضة وتكلفة افتراضية بنقط.','كل طلب مسموح هنا بيكلف نقطتين افتراضيتين. الطلب المرفوض بيتسجّل من غير استدعاء النموذج.');
step(8,'inspect','كبّر البوابة. هنا بنشوف الاستهلاك والرفض والتكلفة.',inspect,{tag:'القياسات',focus:['gateway'],view:{at:[0,1040,-130],zoom:1.04,pitch:-.13},labels:[top(c=>'مسموح '+arab(c.allowed),MINT,-.164),top(c=>'مرفوض '+arab(c.errors),RED),top(c=>'تكلفة '+arab(c.allowed*2),WHITE,.164)]});
for(let i=6;i>=1;i--){
 const part=devices[i], effect=LINKS[i][7];
 step(i+1,'remove',['','شيل المعرفة، ورجّع الموظف يدوّر في الدليل.','افصل الأنظمة، وبيانات الطلب مش هتوصل.','شيل الأدوات، والتنفيذ هيرجع للموظف.','شيل المنسّق، والأقسام هتستنى بعض تاني.','شيل الوكيل، والاستثناء هيفضل واقف.','افصل ناقل الأحداث، وراقب المخزون وهو بينقص.'][i],N('فك '+actNames[i],'المكوّن البرتقالي متحدد. اسحبه بعيد عن مكانه أو اضغط افصل.','النتيجة المتوقعة عند الفصل هنا «'+effect+'». الخطوة الجاية بتحتفظ بالتغيير.'),{index:i,part,focus:[part],select:part,tag:'فك '+LINKS[i][0],labels:[top(c=>c.connected?'اسحب '+actNames[i]:effect,RED),L('floor',c=>c.status,-.103,MINT)]});
}
step(1,'alone','المكعب لسه موجود. باقي الشغل رجع للموظفين.',info.core,{tag:'الاتصال فقط',focus:['core'],labels:[...metrics(),L('api','API'),...stLabels()]});
step(8,'rebuild','رجّع الوصلات، وراقب كل محطة وهي بتتغيّر.',brief,{tag:'التركيب',labels:[top(c=>c.level===8?'اكتمل التكامل':actNames[Math.max(0,c.level-1)])]});
step(8,'end','الموديل هو هو. اللي اتغيّر قدرته يشارك في الشغل.',brief,{tag:'النهاية',view:WIDE,labels:[...metrics(),L('floor','مسار الطلب',-.103)]});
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
 const comp=c.comp={}, ink=c.ink={};
 const add=(n,x,y,z,pass=false)=>comp[n]=flush(n,x,y,z,pass);
 const device=i=>add(devices[i],...seats[i]);
 function pixels(n,geom,num){
  const o=new T.InstancedMesh(geom,undefined,num);o.frustumCulled=false;o.userData.noSelect=true;o.userData.ignoreSize=true;
  o.setColorAt(0,new T.Color('#a7ffff'));c.part(n,o);ink[n]=o;o.userData.capacity=num;return o;
 }
 const dots=(name,num,r=17)=>pixels(name,new T.SphereGeometry(r,9,6),num);
 function edge(a,b,r=7){rod(a,b,r)}
 function track(points,r=7){for(let i=1;i<points.length;i++)edge(points[i-1],points[i],r)}
 function arrow(x,y,z,len,dir){const p=x+dir*len/2;edge([x-dir*len/2,y,z],[p,y,z],10);for(let j of [-1,1])edge([p,y,z],[p-dir*43,y+j*33,z],10)}
 // Five desks. The busts are role pictograms; each stands down when the matching job is automated.
 for(const x of X){
  rail(x,0,350,354,316);box(x,41,258,175,69,49);
  for(let k of [-1,1])box(x+k*138,-56,350,28,82,248);
  for(let j=0;j<3;j++)box(x-45+j*44,51,288,23,8,9);
 }
 for(let z of [387,496])box(0,22,z,2260,13,10);
 for(let x of [-690,-230,230,690])arrow(x,32,441,108,1);
 add('floor',0,0,0);
 let g1=new T.SphereGeometry(41,12,9),g2=new T.SphereGeometry(63,12,8,0,2*pi,0,pi/2);
 solid(g1,0,124,0);solid(g2.scale(1.25,1,.7),0,7,0);box(0,2,0,165,13,92);
 const bod=flush('workers',-920,70,195,true);comp.workers=bod;
 for(let i=1;i<5;i++){const o=new T.Mesh(bod.geometry);o.position.set(X[i],70,195);o.userData.noSelect=true;comp['worker'+i]=c.part('worker'+i,o)}
 pixels('requests',new T.BoxGeometry(54,54,54),16);
 pixels('signals',new T.BoxGeometry(243,14,19),5);
 pixels('queue',new T.BoxGeometry(50,46,49),20);
 pixels('badges',new T.BoxGeometry(20,20,13),5);
 // AI, API plug and two separate signal paths.
 box(0,0,0,354,354,354);box(0,0,184,284,284,14);
 for(const side of [-1,1])for(let j=-2;j<=2;j++){box(192*side,j*55,0,30,18,196);box(j*55,192*side,0,18,30,196)}
 for(let k of [-1,1])rod([-46+55*k,-66,205],[-46,72,205],14);
 box(-46,-16,206,72,22,19);box(70,0,206,23,144,23);for(const y of [-64,64])box(70,y,206,67,19,23);
 add('core',0,1260,-170);
 box(0,0,0,157,142,118);for(const k of [-1,1]){box(102,k*38,0,51,17,25);box(-92,k*34,0,28,19,22)}
 arrow(0,32,66,103,1);arrow(0,-32,66,103,-1);device(0);
 const inputs=[[-920,86,321],[-920,304,321],[-493,304,321],[-493,923,12],[-493,1000,12],[-345,1000,12],[-178,1140,-103]];
 c.inpath=inputs;c.outpath=inputs.map(([x,y,z])=>[x+53,y,z+32]).reverse();
 track(inputs,5);track(c.outpath,5);add('apiWire',0,0,0,true);dots('inbound',7,17);dots('outbound',7,16);
 // RAG: shelf > embedding unit > projected vectors > ranked context.
 for(let i=0;i<3;i++)paper(-67+i*30,26-i*17,-52+i*48,122);
 add('docs',-1045,940,-193);
 for(let k of [-1,1])box(0,k*52,0,146,17,150);
 for(let i=-1;i<=1;i++)box(i*43,0,0,14,83,75);
 add('encoder',-762,948,-193);
 for(let k of [-1,1])for(let j of [-1,1]){
  box(k*184,j*151,0,7,7,270);box(k*184,0,j*134,7,310,7);box(0,j*151,k*134,374,7,7)
 }
 device(1);
 dots('indexing',10,12);
 c.cloud=Array.from({length:30},(_,i)=>[Math.sin(i*8.1)*144,Math.cos(i*3.2)*113,Math.sin(i*13.4)*98]);
 const q=[75,-29,19];c.q=q;
 c.nearest=c.cloud.map((p,i)=>[i,Math.hypot(...p.map((x,j)=>x-q[j]))]).sort((a,b)=>a[1]-b[1]).slice(0,3).map(a=>a[0]);
 dots('vectors',30,14);dots('query',1,27);dots('near',12,10);
 paper(0,0,0,104);add('snippet',-595,1260,-180,true);
 // Triangular data hub. Three databases have distinct shapes.
 for(let i=0;i<3;i++){box(0,i*66-60,0,253,54,129);for(let x of [-82,-45])box(x,i*66-59,72,19,14,13)}
 rail(0,-119,0,339,214);add('erp',0,555,-144);
 for(let k of [-1,1]){box(k*47,k*21,-k*28,195,206,16);cyl(k*47,k*21+34,13-k*28,30,10,pi/2);box(k*47,k*21-31,13-k*28,123,17,11)}
 rail(0,-142,0,350,221);add('crm',-796,568,-144);
 for(let i=0;i<3;i++)cyl(0,i*65-68,0,135,47,0,0,32);
 rail(0,-127,0,363,268);add('db',804,544,-178);
 box(-18,0,0,78,74,75);box(-18,38,0,19,5,76)
 add('fixedStock',804,491,55,true);
 box(0,0,0,78,74,75);box(0,38,0,19,5,76);add('stockItem',891,491,55);
 cyl(0,0,0,98,74);hoop(0,40,0,70,8,pi/2);
 for(const x of [-1,1])box(x*113,0,0,40,31,76);
 device(2);
 c.dataPaths=[-796,0,804].map(x=>[[x,676,-144],[x*.72,771,-58],[0,838,10],[0,1055,-90]]);
 for(const a of c.dataPaths)track(a.slice(0,3),4);rod([0,838,10],[0,1055,-90],5);add('dataLine',0,0,0,true);dots('reads',15,17);
 // Two removable write tools, a permission check, and one generated ERP record.
 box(0,0,0,343,181,81);for(let k of [-1,1])box(k*81,0,49,123,130,18);device(3);
 box(0,0,0,81,18,18);box(0,0,0,18,81,18);add('create',429,810,160);
 rod([-34,-35,0],[25,31,0],14);rod([-41,-42,0],[-31,-33,0],6);add('edit',591,810,160);
 hoop(0,0,0,70,11);tick(0,0,8);add('access',294,565,104,true);
 c.writePath=[[187,1170,-126],[505,963,36],[509,807,145],[292,565,104],[103,541,104]];
 c.editPath=[[518,764,147],[305,551,101],[37,397,69],[-693,417,-60],[-796,552,-88]];
 dots('writes',15,18);tick(0,0,0);add('updated',-767,541,-34,true);paper(0,0,0,131);add('record',69,543,96,true);
 // A controller above the process. The higher path is the human approval lane.
 box(0,0,0,202,127,101);
 for(let k=-1;k<=1;k++)cyl(k*56,0,61,15,16,pi/2);
 device(4);
 c.path=[[-921,234,175],[-561,234,175],[-221,267,175],[165,267,175],[460,298,175],[680,265,175],[920,265,175]];
 c.via=[[165,267,175],[288,390,183],[603,390,183],[680,265,175]];
 track(c.path,8);track(c.via,6);
 for(let x of X)rod([x,232,175],[x,152,188],5);
 add('paths',0,0,0,true);dots('pathsLit',11,16);
 box(0,0,0,90,90,44,pi/4);add('approval',460,298,175);
 // A ring of five agent functions: goal, plan, state, tools, observation.
 hoop(0,0,0,169,13);cyl(0,0,0,74,80,pi/2);for(let i=0;i<5;i++){
  const a=i*pi*.4;rod([78*Math.sin(a),78*Math.cos(a),0],[151*Math.sin(a),151*Math.cos(a),0],8)}
 device(5);
 c.agentKeys=['goal','plan','state','kit','observe'];
 c.agentKeys.forEach((n,i)=>{
  let a=i*pi*.4;const u=Math.sin(a),v=Math.cos(a);
  if(i===0){hoop(0,0,0,47);hoop(0,0,0,21);cyl(0,0,0,8,11,pi/2)}
  if(i===1)for(let r=-1;r<=1;r++){box(10,r*32,0,75,11,12);box(-46,r*32,0,13,13,12)}
  if(i===2)for(let r=-1;r<=1;r++)cyl(0,r*28,0,45,17);
  if(i===3){hoop(0,27,0,24,10);rod([0,0,0],[0,-55,0],12)}
  if(i===4){hoop(0,0,0,47);cyl(0,0,0,20,17,pi/2)}
  add(n,832+u*212,1245+v*212,-155);
 });
 c.forks=[0,1,2].map(i=>[[833,1090,-76],[853,971,-8],[810+133*i,854,72],[810+133*i,755,72]]);
 for(const route of c.forks){track(route,6);const [x,y,z]=route.at(-1);box(x,y,z,78,42,80)}
 add('branches',0,0,0,true);dots('routeDot',8,16);pixels('barrier',new T.BoxGeometry(77,18,33),4);
 // Reorder threshold, event backbone and purchase requisition.
 cyl(0,0,0,39,843,0,0,12);for(let k=-2;k<=2;k++)cyl(0,k*187,0,67,33);device(6);
 c.busPath=[[804,544,-310],[804,340,-426],[-1170,340,-426],[-1170,340,-100],[-1170,1027,-100],[-1170,1560,-344],[832,1560,-344],[832,1427,-179]];
 track(c.busPath,7);for(const x of [-796,0])rod([x,484,-229],[x,340,-426],7);add('busWire',0,0,0,true);
 dots('events',11,20);paper(0,0,0,122);add('draft',1092,944,95,true);
 // Four departmental stations, governed via one shared access point.
 for(const [i,n] of ['sales','warehouse','finance','hr'].entries()){
  const xx=[-994,-518,518,994][i];
  rail(0,-68,0,254,161);
  if(i===0){box(0,-5,0,172,112,92);for(let k=-2;k<=2;k++)box(k*43,55,18,35,22,166)}
  if(i===1)for(const [x,y] of [[-50,-16],[50,-16],[0,67]])box(x,y,0,86,79,95);
  if(i===2){for(let k=-1;k<=1;k++)cyl(k*60,0,0,15,118);box(0,68,0,205,17,90);box(0,91,0,125,20,91)}
  if(i===3)for(let k=-1;k<=1;k++){cyl(k*66,47,0,24,33,pi/2);box(k*66,-12,0,52,65,48)}
  add(n,xx,1770,-287)
 }
 for(const k of [-1,1])box(k*150,0,0,38,228,85);
 box(0,104,0,341,39,91);hoop(0,35,0,46,11);box(0,-31,0,125,83,40);device(7);
 for(const k of [-1,1])rod([k*164,1664,-279],[k*993,1664,-279],9);
 rod([0,1659,-279],[0,1475,-183],10);add('govWire',0,0,0,true);
 dots('audit',15,14);pixels('meters',new T.BoxGeometry(48,1,26),3);
 hoop(0,0,0,99,9);for(let k of [-1,1]){box(0,k*98,0,41,14,15);box(k*98,0,0,14,41,15)}
 add('dock',0,0,0,true).userData.ignoreSize=true;
 c.mat=new T.Matrix4();c.rgb=new T.Color();
 for(const [n,o] of Object.entries(ink))o.count=0;
}
// Finite batch, one server per desk. Recompute the same arrivals after an architecture change.
// Arrival times, handling and transfer times are illustrative seconds, never benchmark data.
function schedule(c){
 const l=c.level, hand=[1.65,1.48,1.23,1.1,1.0], fast=[.24,.32,.29,.33,.28];
 c.auto=[l>=1,l>=2,l>=3,l>=5,l>=4&&c.createOn&&c.editOn&&c.auth];
 const free=[0,0,0,0,0],jobs=[];let first=null;
 c.route=c.closed===0?0:c.closed===1?1:2;
 for(let j=0;j<c.qty;j++){
  const stages=[];let at=j*.62;
  for(let i=0;i<5;i++){
   let start=Math.max(at,free[i]),dt=c.auto[i]?fast[i]:hand[i];
   const exception=i===3&&j===1&&l>=5, hold=exception&&(l<6||c.route===2)&&!c.review;
   if(exception&&!hold)dt+=c.route===2?.98:.46;
   const stop=start+dt;
   stages.push({at,start,stop,held:hold});free[i]=stop;
   if(hold)break;
   at=stop+(l>=5?.25:.53);
   if(i===4&&!j)first=stop;
  }
  jobs.push(stages)
 }
 c.jobs=jobs;c.total=first;c.loop=Math.max(...free)+1.64;
}
const A='#74f7ff',G='#83fbd0',R='#ff382e',Y='#ffbf45',B='#3381d8';
function pix(c,name,x,y,z,color=A,sx=1,sy=sx,sz=sx){
 const o=c.ink[name],i=o.count++;if(i>=o.userData.capacity)throw Error(name+' capacity');
 o.setMatrixAt(i,c.mat.makeScale(sx,sy,sz).setPosition(x,y,z));o.setColorAt(i,c.rgb.set(color))
}
function pipe(c,n,pts,t,count,color,sz=1){
 for(let j=0;j<count;j++){
  const u=((t+j/count)%1)*(pts.length-1),i=Math.floor(u),a=pts[i],b=pts[i+1],v=u-i;
  pix(c,n,a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v,color,sz)
 }
}
function operate(c,time){
 const ts=(time+c.lead)%c.loop;let finished=0,hold=false;
 const wait=[0,0,0,0,0],busy=[false,false,false,false,false];
 for(const process of c.jobs){
  const last=process.at(-1);
  if(ts>=last.stop&&!last.held){finished++;continue}
  for(let i=0;i<process.length;i++){
   const a=process[i],x=X[i];
   if(ts<a.at)break;
   if(ts<a.start){let k=wait[i]++;pix(c,'queue',x-84+(k%4)*56,79+Math.floor(k/4)*55,564,R);break}
   if(ts<a.stop||a.held){
    busy[i]=true;
    if(a.held){hold=true;pix(c,'requests',x,178,442,R,1.13)}
    else pix(c,'requests',x,65,442,c.auto[i]?G:A,1);
    break
   }
   if(i<4&&ts<process[i+1].at){
    const u=E((ts-a.stop)/(process[i+1].at-a.stop));
    pix(c,'requests',x+460*u,65+Math.sin(Math.PI*u)*34,442,c.level>=5?G:WHITE);break;
   }
  }
 }
 c.wait=wait;c.done=finished;c.blocked=hold;
 for(let i=0;i<5;i++){
  const w=c.comp[i?'worker'+i:'workers'];
  w.visible=!c.auto[i]||(i===3&&hold);w.position.y=busy[i]?5*Math.sin(time*6):0;
  pix(c,'signals',X[i],-18,510,wait[i]||i===3&&hold?R:c.auto[i]?G:B);
  pix(c,'badges',X[i]+68,63,296,busy[i]?Y:B);
 }
 const m=Math.max(...wait);
 c.status=hold?'استثناء موقوف':m?'انتظار '+names[wait.indexOf(m)]:'الطلبات بتتحرك';
 if(c.level===4&&!c.auth)c.status='الكتابة مرفوضة';
}
function place(c,n,offset){
 const p=c.parts[n];p.moved=false;p.pivot.position.copy(p.home);p.pivot.position.x+=offset[0];p.pivot.position.y+=offset[1];p.pivot.position.z+=offset[2];
}
const park=[[-295,175,375],[414,96,380],[-274,54,450],[241,90,461],[0,271,404],[-332,54,381],[291,-80,383],[0,-296,538]];
function apply(c,on,instant=false){
 const s=steps[c.step];c.connected=on;
 const i=s.index;c.level=i===undefined?s.n:i+(on?1:0);
 if(s.part){
  const p=c.parts[s.part];p.moved=false;
  s.explode=on?{}:{[s.part]:park[i]};if(instant)place(c,s.part,on?[0,0,0]:park[i]);
  s.focus=on||s.fx==='fit'?[s.part]:[];
  s.hide=all.filter(n=>!equipped(c.level).includes(n)&&!(s.fx==='fit'&&(n==='dock'||n===s.part||n==='core')));
 }
 c.start=c.stepT;c.lead=c.level>=5?1.35:1.12;
 c.stock=2;c.purchase=false;c.trigger=-1;c.pulled=false;
 c.comp.stockItem.visible=true;c.pullTime=0;
 c.parts.stockItem.moved=false;
 if(s.fx==='remove'&&s.index===6&&!on)pull(c);
 if(s.fx==='remove'&&!on)c.lead=3.24;
 schedule(c);
}
function onStep(c,i){
 if(i<0)return;
 const s=steps[i];
 c.qty=8;c.closed=0;c.review=false;c.auth=true;c.createOn=true;c.editOn=true;c.expanded=false;
 c.allowed=3;c.errors=1;c.wrong=false;c.lifted=false;c.stripTime=0;c.denyTime=-1;c.epoch=c.stepT;
 c.recTime=0;c.trigger=-1;c.branchAt=0;c.manualStock=false;c.pullTime=0;
 for(const n of ['stockItem','create','edit','floor']){const p=c.parts[n];p.moved=false}
 for(const n of c.agentKeys)c.comp[n].position.set(0,0,0);
 apply(c,s.fx!=='fit',s.fx==='fit');
 if(s.fx==='manual')c.lead=2.1;
 if(s.fx==='alone')c.lead=3;
 if(s.fx==='fit'&&s.index===6){c.stock=1;c.pulled=true}
 if(s.fx==='rebuild'){c.level=1;schedule(c)}
}
function pull(c){
 if(c.pulled)return;
 const before=c.stock;c.stock=1;c.pulled=true;
 c.parts.stockItem.moved=false;c.pullTime=c.stepT;
 if(c.level>=7&&before>=2&&c.stock<2)c.trigger=c.stepT;
}
function refill(c){
 c.purchase=false;c.pulled=false;c.trigger=-1;c.stock=2;c.pullTime=-1;c.parts.stockItem.moved=false;
}
function change(c){
 c.start=c.stepT;c.lead=c.level>=5?1.35:1.12;schedule(c);
}
function actions(c){
 const s=steps[c.step];if(!s)return [];
 const btn=(text,act)=>({text,act}), toggle=btn('فك / ركّب',()=>apply(c,!c.connected));
 const surge=btn('زوّد الضغط',()=>{c.qty=c.qty===8?14:8;change(c);c.lead=c.qty>8?5.2:1.7});
 const get=btn('اسحب قطعة',()=>pull(c)),put=btn('رجّع القطعة',()=>{c.manualStock=true;refill(c)});
 if(s.fx==='fit')return [btn('ركّب',()=>apply(c,true)),btn('افصل',()=>apply(c,false)),surge];
 if(s.fx==='remove')return [btn('افصل',()=>apply(c,false)),btn('رجّع',()=>apply(c,true)),s.index===6?get:surge];
 if(s.fx==='manual'||s.fx==='alone')return [surge,btn('ابدأ من صفر',()=>{c.start=c.stepT;c.lead=0})];
 if(s.fx==='rebuild')return [btn('أعد التركيب',()=>onStep(c,c.step))];
 if(s.fx==='inspect'||s.fx==='end'||s.index===7)return [
  btn('طلب مسموح',()=>{c.allowed++;c.wrong=false}),
  btn('طلب مرفوض',()=>{c.errors++;c.wrong=true;c.denyTime=c.stepT}),
  btn('تصفير',()=>{c.allowed=c.errors=0;c.wrong=false})];
 if(s.index===6)return [get,put,toggle];
 if(s.index===5)return [btn('اقفل مسار',()=>{c.closed=(c.closed+1)%3;c.review=false;c.branchAt=c.stepT;change(c)}),
 btn('فك الوكيل',()=>{c.expanded=!c.expanded}),btn('مراجعة',()=>{c.review=true;change(c)})];
 if(s.index===4)return [btn('ارفع العملية',()=>{c.lifted=!c.lifted}),btn('اعتمد الاستثناء',()=>{c.review=true;change(c)}),toggle];
 if(s.index===3)return [btn('أداة الإنشاء',()=>{c.createOn=!c.createOn;change(c)}),btn('سماح / رفض',()=>{c.auth=!c.auth;change(c)}),btn('أداة التحديث',()=>{c.editOn=!c.editOn;change(c)})];
 if(s.index!==undefined)return [toggle,surge,btn('أعد الحركة',()=>onStep(c,c.step))];
 return [btn('اسحب قطعة',()=>pull(c)),surge]
}
// Detect real drags using the same pivot that the host engine gives the hands.
// The required travel is measured relative to the module's own dock, not the room.
function gestures(c,s){
 if(s.part){
  const p=c.parts[s.part],d=p.pivot.position.distanceTo(p.home);
  if(p.moved&&!p.held){
   if(!c.connected&&d<245)apply(c,true);
   else if(c.connected&&d>199)apply(c,false);
   else p.moved=false;
  }
 }
 const st=c.parts.stockItem;if(c.level>=3&&st.moved&&!st.held){
  if(st.pivot.position.distanceTo(st.home)>100)pull(c);st.moved=false
 }
 for(const n of ['create','edit']){const p=c.parts[n];if(c.level>=4&&p.moved&&!p.held){
  const k=n+'On';c[k]=p.pivot.position.distanceTo(p.home)<122;p.moved=false;change(c);
 }}
 if(s.index===5&&s.fx==='live'){
  const p=c.parts.approval;
  if(p.moved&&!p.held){if(p.pivot.position.distanceTo(p.home)>110){c.closed=(c.closed+1)%3;c.review=false;c.branchAt=c.stepT;change(c)}p.moved=false}
 }
 const floor=c.parts.floor;if(floor.moved&&!floor.held){c.lifted=floor.pivot.position.y>85;floor.moved=false}
}
function tick(c){
 const s=steps[c.step];if(!s)return;
 for(const o of Object.values(c.ink))o.count=0;
 gestures(c,s);
 const t=c.stepT-c.start,dt=c.dt,lift=c.lifted?117:0;
 if(s.fx==='rebuild'){
  const want=Math.min(8,1+Math.floor(t/1.1));
  if(want!==c.level){c.level=want;schedule(c)}
  s.focus=[devices[want-1]];
  s.hide=all.filter(n=>!equipped(want).includes(n));
  s.explode=Object.fromEntries(devices.slice(want).map(n=>[n,[0,380,-360]]));
 }
 const l=c.level,o=c.comp;
 if(s.fx==='fit'){
  o.dock.visible=!c.connected;o.dock.position.fromArray(seats[s.index]);o.dock.position.z+=69;
 }
 const liftY=o.floor.position.y+=(lift-o.floor.position.y)*(1-Math.exp(-dt*6));
 operate(c,t);
 for(const n of ['badges','queue','requests','signals'])c.ink[n].position.y=liftY;
 for(let j=0;j<5;j++)o[j?'worker'+j:'workers'].position.y+=liftY;
 if(l>=1){
  pipe(c,'inbound',c.inpath,t*.39,6,A);pipe(c,'outbound',c.outpath,t*.39,6,Y);
 }
 if(l>=2){
  const ph=t%5;
  c.searchStatus=ph<1.4?'فهرسة':ph<2.15?'سؤال':'أقرب ٣ مقاطع';
  pipe(c,'indexing',[[-993,938,-171],[-751,938,-171],[-756,1104,-182]],ph*.6,9,A,.9);
  o.docs.position.x=ph<1.2?107*Math.sin(ph*Math.PI/1.2):0;
  for(const [j,p] of c.cloud.entries()){
   const a=E((ph-j*.025)/.65);
   pix(c,'vectors',-762+(p[0]-103)*a,948+(322+p[1])*a,-193+(p[2]-7)*a,c.nearest.includes(j)&&ph>1.65?Y:A,1.03);
  }
  const q=c.q.map((x,j)=>x+seats[1][j]);
  if(ph>1.35){
   pix(c,'query',...q,G);
   for(const i of c.nearest)pipe(c,'near',[q,c.cloud[i].map((x,j)=>x+seats[1][j])],ph,4,Y);
  }
  o.snippet.visible=ph>2;const w=E((ph-2)/2);
  o.snippet.position.set(-51+w*405,Math.sin(w*Math.PI)*117,65);o.snippet.scale.setScalar(.001+.98*Math.sin(Math.PI*w));
 }
 if(l>=3){
  for(let j=0;j<3;j++)pipe(c,'reads',c.dataPaths[j],t*.42+j*.25,5,A);
  if((s.fx==='intro'||s.fx==='end'||s.fx==='rebuild'&&l>=7)&&t>1.1&&!c.pulled)pull(c);
  const u=c.pulled?E((c.stepT-c.pullTime)/.52):0;
  o.stockItem.visible=u<1;o.stockItem.position.set(163*u,92*u,42*u);
 }
 if(l>=4){
  o.create.position.y=c.createOn?0:150;o.edit.position.y=c.editOn?0:174;
  o.access.visible=c.auth;
  if(!c.auth)pix(c,'barrier',294,565,104,R,1.5,2,1);
  const ok=c.auth&&c.createOn;
  pipe(c,'writes',ok?c.writePath:c.writePath.slice(0,4),t*.47,7,ok?G:R);
  o.updated.visible=ok&&c.editOn&&t>1.71;
  if(ok&&c.editOn&&t>.93)pipe(c,'writes',c.editPath,(t-.93)*.47,7,Y);
  o.record.visible=ok&&t>.93;o.record.scale.setScalar(.01+.99*E((t-.93)/.5));
  if(s.index===3&&c.connected)c.status=!c.auth?'الكتابة مرفوضة':!c.createOn?'إنشاء يدوي':t<.93?'مراجعة الصلاحية':!c.editOn?'التحديث يدوي':t<1.71?'سجل جديد':'تم تحديث العميل';
 }
 if(l>=5){
  pipe(c,'pathsLit',c.path,t*.43,7,G);
  if(c.blocked||c.review)pipe(c,'pathsLit',c.via,t*.5,4,c.review?G:R);
 }
 if(l>=6){
  for(let j=0;j<3;j++)if(c.closed>j)pix(c,'barrier',810+j*133,813,72,R);
  pipe(c,'routeDot',c.forks[c.route],(c.stepT-c.branchAt)*.68,7,c.route===2?Y:G);
  for(let j=0;j<5;j++){
   const v=o[c.agentKeys[j]],a=j*Math.PI*.4,r=c.expanded?149:0;
   v.position.x+=(Math.sin(a)*r-v.position.x)*Math.min(1,dt*7);
   v.position.y+=(Math.cos(a)*r-v.position.y)*Math.min(1,dt*7);
  }
  if(s.index===5&&c.connected)c.status=c.review?'اعتمد الموظف':c.expanded?'مكوّنات الوكيل':['المسار مفتوح','الفرع مقفول','منتظر موظف'][c.route];
 }
 if(l>=7){
  const age=c.stepT-c.trigger;
  if(c.trigger>=0){
   if(age<2)for(let j=0;j<11;j++){const u=(age-j*.052)/1.32;if(u>=0&&u<1)pipe(c,'events',c.busPath,u,1,Y)}
   if(age>=1.39)c.purchase=true;
  }
  o.draft.visible=c.purchase;o.draft.scale.setScalar(.001+E((age-1.39)/.35));
  if(s.index===6)c.status=c.purchase?'مسوّدة للمراجعة':c.trigger>=0?'حدث نقص مخزون':'اسحب قطعة';
 }
 if(l>=8){
  for(const x of [-994,-518,518,994])pipe(c,'audit',[[x,1697,-264],[0,1655,-244],[0,1470,-185]],t*.46,3,c.wrong&&c.stepT-c.denyTime<1?R:A);
  [c.allowed,c.errors,c.allowed*2].forEach((v,i)=>{const h=Math.min(239,19*v);if(h)pix(c,'meters',(i-1)*78,1636+h/2,-151,[G,R,Y][i],1,h,1)});
 }
 if(s.fx==='remove'&&!c.connected)c.status=['','موظف البحث','مراجعة يدوية','تنفيذ يدوي','نقل يدوي','الطلب معلّق','المخزون ١'][s.index];
 if(s.fx==='fit'&&s.index===6&&!c.connected)c.status='المخزون ١';
 for(const a of Object.values(c.ink)){a.instanceMatrix.needsUpdate=true;a.instanceColor.needsUpdate=true}
}
export default {title,size:.55,frame:.49,steps,build,onStep,tick,actions,info,infoTitles:[['what','اللي بيحصل'],['cause','ليه؟']],stepsName:['المراحل','مرحلة'],apartAll:true,apartSkip:['dock','snippet','draft']};
