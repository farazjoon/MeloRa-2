const {foods}=require('../data/food-library.js');
const {meals}=require('../data/meal-library.js');
const lookup=Object.create(null);
const normalize=v=>String(v??'').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065fـ]/g,'').replace(/[\s\u200c_-]+/g,' ').trim();
for(const f of Object.values(foods)) for(const alias of [f.id,f.name,...f.aliases]) lookup[normalize(alias)]=f.id;
lookup['wheatflour']='bread';
const idFor=v=>lookup[normalize(v)];
const split=v=>String(v??'').split(/[,،؛\n]+/).map(v=>v.trim()).filter(Boolean).slice(0,200);
const allergies={gluten:'گلوتن,گندم,سلیاک,wheat',dairy:'لبنیات,شیر,لاکتوز,milk',eggs:'تخم مرغ,تخم‌مرغ,egg',nuts:'آجیل,مغزها,خشکبار,گردو,tree nuts',soy:'سویا,توفو',seafood:'غذای دریایی,ماهی,سالمون,seafood,fish',sesame:'کنجد,ارده',peanut:'بادام زمینی,بادام‌زمینی,peanuts',shellfish:'میگو,صدف,shrimp'};
const allergyGroup=v=>Object.entries(allergies).find(([k,a])=>[k,...a.split(',')].some(s=>normalize(s)===normalize(v)))?.[0];
const diets={omnivore:'همه‌چیزخوار',flexitarian:'نیمه‌گیاهی',vegetarian:'گیاه‌خوار (لبنیات و تخم‌مرغ)',vegan:'کاملاً گیاهی (وگان)',pescatarian:'گیاهی با ماهی',keto:'کم‌کربوهیدرات / کتو',mediterranean:'مدیترانه‌ای',other:'سبک دیگر (توضیح آزاد)'};
const mealSlots=['صبحانه','ناهار','شام','میان‌وعده'];
const keys=['calories','protein','carbs','fat','fiber'];
const extras=[['chickpeas',55],['chicken',60],['egg',55],['tofu',55],['yogurt',75],['rice',60],['cucumber',60]];
function fit(fid,person){const f=foods[fid]; if(!f)return false;
 const allergy=split(person.allergy); if(allergy.some(a=>!allergyGroup(a)&&!idFor(a)))return false;
 if(allergy.some(a=>idFor(a)===fid || f.all.includes(allergyGroup(a))))return false;
 if(split(person.dislike).some(a=>idFor(a)===fid||f.all.includes(allergyGroup(a))))return false;
 if(person.diet==='other')return false;
 if(person.diet==='vegan'&&f.kind!=='plant')return false;
 if(person.diet==='vegetarian'&&['meat','fish'].includes(f.kind))return false;
 if(person.diet==='pescatarian'&&f.kind==='meat')return false;
 // Keto users receive no automatic guidance: compatibility depends on the full meal/day.
 return person.diet!=='keto';
}
function matches(meal,members){return meal.items.every(([id])=>members.every(m=>fit(id,m)));}
const pantryIds=pantry=>new Set(pantry.map(idFor).filter(Boolean));
const missing=(meal,pantry)=>{const set=pantryIds(pantry);return meal.items.filter(([id])=>!set.has(id));};
function suggest({members,pantry,shopping},tag='',minutes=99){return meals.filter(m=>(!tag||m.tags.includes(tag))&&m.time<=minutes&&matches(m,members)&&(shopping||!missing(m,pantry).length)).sort((a,b)=>missing(a,pantry).length-missing(b,pantry).length||a.time-b.time);}
const portion=v=>Math.max(.25,Math.min(4,Number(v)||1));
function nutrition(meal,mult=1,extra=''){const items=meal.items.map(([id,g])=>[id,g*portion(mult)]);const e=extras.find(([id])=>id===extra);if(e)items.push(e);
 return Object.fromEntries(keys.map((k,i)=>[k,Math.round(items.reduce((s,[id,g])=>s+foods[id].n[i]*g/100,0)*(i?10:1))/(i?10:1)]));}
const activity={1.2:'کم‌تحرک',1.375:'سبک',1.55:'متوسط',1.725:'زیاد',1.9:'بسیار زیاد'};
function daily(m){const a=+m.age,w=+m.weight,h=+m.height;
 if(![a,w,h].every(Number.isFinite)||a<18||a>=65||w<30||w>350||h<125||h>245||!['f','m'].includes(m.sex)||!activity[m.activity]||[m.conditions,m.medications,m.clinical].some(v=>v?.trim()))return null;
 return Math.round((10*w+6.25*h-5*a+(m.sex==='m'?5:-161))*Number(m.activity));
}
function plan(state){const out={}; const recent=new Set(); for(let d=0;d<7;d++) for(const [s,slot] of mealSlots.entries()){let list=suggest(state,slot);if(!list.length)continue;let pick=list.find(r=>!recent.has(r.id))||list[d%list.length];recent.add(pick.id);out[`${d}-${s}`]={id:pick.id,portions:{},extras:{}};}return out;}
module.exports={normalize,split,idFor,allergyGroup,diets,activity,mealSlots,keys,extras,fit,matches,missing,suggest,portion,nutrition,daily,plan};
