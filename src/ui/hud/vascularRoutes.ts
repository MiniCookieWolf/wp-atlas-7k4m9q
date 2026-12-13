// Anterior projection. Patient right is screen left. Adapted to Linda's bind pose.
// Reference: OpenStax Anatomy and Physiology 2e, §20.5, figures 20.23–24, 20.35, 20.43.
// Each edge points with physiological flow. Organ nodes represent microvascular beds.
// The right and left pumps are distinct. Only the lung beds connect pulmonary arteries to veins.
type Point=[number,number];
export const ports:Record<string,[number,number,string]>={
 brain:[190,65,'Brain'],heart:[184,174,'Heart'],lungs:[213,161,'Lungs'],
 integumentary:[122,201,'Skin'],hepatobiliary:[170,206,'Liver'],
 small_intestine:[179,238,'Intestine'],renal_vessels:[215,220,'Kidneys'],
 reproductive_tract:[190,266,'Uterus'],musculoskeletal:[209,322,'Muscle']
};
export const nodes:Record<string,Point>={
 ...Object.fromEntries(Object.entries(ports).map(([id,[x,y]])=>[id,[x,y] as Point])),
 leftHeart:[198,173],basilar:[190,83],rightLung:[165,164],trunk:[191,158],
 root:[192,165],arch:[189,145],arch2:[195,143],arch3:[201,145], descending:[199,187],
 myocardium:[202,183],svc:[181,151],brachio:[182,139],
 celiac:[196,202],celiacSplit:[201,204],sma:[196,212],renal:[196,219],ima:[196,233],
 pelvis:[196,246],portal:[184,218],splenic:[204,216],spleen:[216,205],colon:[212,239],
 hepatic:[184,194],kidneyReturn:[184,225],ivc:[184,249],rightKidney:[163,221],
};
export const colors={rich:'#ff616a',poor:'#48b8ff',portal:'#c196ff',plexus:'#ffa2ce'};
export type Vessel={id:string;type:keyof typeof colors;points:Point[];from:string;to:string;note?:string};
export const network:Vessel[]=[];
function link(id:string,type:Vessel['type'],from:string,to:string,via:Point[]=[],note?:string){
 network.push({id,type,from,to,points:[nodes[from]!,...via,nodes[to]!],note});
}
const A='rich',V='poor',P='portal',C='plexus';
link('pulmonary_trunk',V,'heart','trunk',[[188,180],[191,170]],'The right ventricle pumps blood through the pulmonary valve into the pulmonary trunk.');
for (const side of [-1,1]){
 const lung=side===1?'lungs':'rightLung';
 link('pulmonary_artery_branch',V,'trunk',lung,[[190+side*17,155]]);
 link('pulmonary_vein_branch',A,lung,'leftHeart',[[190+side*21,169]]);
}
link('ascending_aorta',A,'leftHeart','root',[[195,171]],'The ascending aorta receives blood from the left ventricle through the aortic valve.');
link('coronary_arteries',A,'root','myocardium',[[202,168],[205,178]],'The coronary arteries arise at the aortic root and supply heart muscle.');
link('coronary_sinus',V,'myocardium','heart',[[192,185],[183,181]],'Most cardiac veins drain through the coronary sinus into the right atrium.');
link('aortic_arch',A,'root','arch',[[186,154]],'The aortic arch gives rise to the brachiocephalic trunk, left common carotid and left subclavian arteries.');
link('aortic_arch',A,'arch','arch2',[],'The arch curves over the left main bronchus.');
link('aortic_arch',A,'arch2','arch3',[],'The left subclavian artery arises near the end of the arch.');
link('brachiocephalic_trunk',A,'arch','brachio',[],'The brachiocephalic trunk supplies the right common carotid and right subclavian arteries.');
link('thoracic_aorta',A,'arch3','descending',[[202,153],[199,163]]);
link('superior_vena_cava',V,'svc','heart',[[181,169]]);
for(const [a,b] of [['descending','celiac'],['celiac','sma'],['sma','renal'],['renal','ima'],['ima','pelvis']] as const)
 link('abdominal_aorta',A,a,b);
link('celiac_trunk',A,'celiac','celiacSplit',[],'The celiac trunk supplies the foregut through the left gastric, splenic and common hepatic arteries.');
link('celiac_hepatic_artery',A,'celiacSplit','hepatobiliary',[[191,209],[179,202]]);
link('splenic_artery',A,'celiacSplit','spleen',[[206,202],[211,206]],'The splenic artery follows the upper border of the pancreas to the spleen.');
link('splenic_vein',P,'spleen','splenic',[[213,213]],'The splenic vein runs behind the pancreas and joins the superior mesenteric vein.');
link('splenic_vein',P,'splenic','portal',[[193,216]],'The splenic vein carries venous blood toward the liver.');
link('superior_mesenteric_artery',A,'sma','small_intestine',[[190,222],[189,232]]);
link('superior_mesenteric_vein',P,'small_intestine','portal',[[178,227]],'Blood from small intestinal villi reaches the portal vein through the superior mesenteric vein.');
link('inferior_mesenteric_artery',A,'ima','colon',[[203,236]],'The inferior mesenteric artery supplies the hindgut.');
link('inferior_mesenteric_vein',P,'colon','splenic',[[207,229]],'The inferior mesenteric vein usually joins the splenic vein.');
link('hepatic_portal_vein',P,'portal','hepatobiliary',[[174,215]]);
link('hepatic_vein',V,'hepatobiliary','hepatic',[[172,196]]);
link('inferior_vena_cava',V,'ivc','kidneyReturn');
link('inferior_vena_cava',V,'kidneyReturn','hepatic');
link('inferior_vena_cava',V,'hepatic','heart');
for(const s of [-1,1]){
 const x=(offset:number)=>190+s*offset;
 const n=(id:string)=>id+(s===1?'L':'R');
 const at=(id:string,dx:number,y:number)=>{nodes[n(id)]=[x(dx),y];return n(id)};
 const carotid=at('carotid',9,109),sub=at('sub',19,138),angle=at('angle',15,144),
 ax=at('ax',36,151),arm=at('arm',47,173),elbow=at('elbow',66,205),
 palm=at('palm',99,258),wrist=at('wrist',94,249),cub=at('cub',59,206),
 upper=at('upper',41,175),shoulder=at('shoulder',31,154);
 link('common_carotid_artery',A,s===1?'arch2':'brachio',carotid,[[x(8),125]],'The common carotid artery divides into internal and external carotid arteries.');
 link('internal_carotid_artery',A,carotid,'brain',[[x(10),83],[x(17),70],[x(10),61]]);
 link('internal_jugular_vein',V,'brain',angle,[[x(22),60],[x(27),77],[x(15),108]]);
 link('brachiocephalic_vein',V,angle,'svc',[[x(13),148]],'The internal jugular and subclavian veins unite here. Both sides drain to the superior vena cava.');
 link('subclavian_artery',A,s===1?'arch3':'brachio',sub,[],'The subclavian artery supplies the upper limb and gives off the vertebral artery.');
 link('vertebral_artery',A,sub,at('vertebral',4,90),[[x(4),129]],'The two vertebral arteries join to form the basilar artery at the brainstem.');
 link('vertebral_artery',A,n('vertebral'),'basilar',[[x(3),86]],'The two vertebral arteries unite at the lower border of the pons.');
 link('subclavian_artery',A,sub,ax,[[x(29),142]],'At the outer edge of the first rib the subclavian artery becomes the axillary artery.');
 link('axillary_artery',A,ax,arm,[[x(43),158]],'The axillary artery crosses the armpit and continues into the arm.');
 link('brachial_artery',A,arm,elbow,[[x(59),192]],'Near the elbow the brachial artery divides into radial and ulnar arteries.');
 link('radial_artery',A,elbow,palm,[[x(84),229],[x(96),246]],'The radial artery runs on the thumb side of the forearm.');
 link('ulnar_artery',A,elbow,palm,[[x(75),227],[x(89),247]],'The ulnar artery runs on the little finger side and contributes to the palmar arches.');
 link('palmar_venous_network',V,palm,wrist,[[x(98),254]],'Veins of the hand collect blood from the digital and palmar networks.');
 link('radial_veins',V,wrist,cub,[[x(79),231]],'The paired deep veins of the forearm return blood toward the brachial veins.');
 link('brachial_veins',V,cub,upper,[[x(49),188]],'Deep veins of the arm carry blood toward the axilla.');
 link('axillary_vein',V,upper,shoulder,[],'The axillary vein continues as the subclavian vein at the first rib.');
 link('subclavian_vein',V,shoulder,angle,[[x(25),149]],'The subclavian vein receives venous return from the upper limb.');
 if(s===-1){
 link('cutaneous_vascular_plexus',C,arm,'integumentary',[[129,186]]);
 link('cutaneous_vascular_plexus',C,'integumentary',cub,[[125,208]]);
 }
 const kidney=s===1?'renal_vessels':'rightKidney';
 link('renal_artery',A,'renal',kidney,[[x(16),s===1?218:216]]);
 link('renal_vein',V,kidney,'kidneyReturn',[[x(18),227]]);
 const iliac=at('iliac',15,255),fem=at('fem',23,277),knee=at('knee',23,355),
 pop=at('pop',22,372),foot=at('foot',22,457),calf=at('calf',17,371),
 thigh=at('thigh',15,349),groin=at('groin',16,275),pelvic=at('pelvic',10,253);
 link('common_iliac_artery',A,'pelvis',iliac,[],'The abdominal aorta divides into right and left common iliac arteries.');
 link('internal_iliac_uterine_artery',A,iliac,'reproductive_tract',[[x(10),268]]);
 link('uterine_vein',V,'reproductive_tract',pelvic,[[x(6),261]],'The uterine venous plexus drains to the internal iliac veins.');
 link('external_iliac_artery',A,iliac,fem,[[x(23),266]],'The external iliac artery passes beneath the inguinal ligament to become the femoral artery.');
 link('femoral_artery',A,fem,knee,[[x(26),307],[x(21),336]],'The femoral artery crosses the thigh and becomes the popliteal artery behind the knee.');
 if(s===1){
 if(s===1)link('femoral_nutrient_artery',A,fem,'musculoskeletal',[[205,293]]);
 if(s===1)link('deep_femoral_vein',V,'musculoskeletal',groin,[[201,300]],'The deep femoral vein drains the thigh into the femoral vein.');
 }
 link('popliteal_artery',A,knee,pop,[[x(26),363]],'The popliteal artery runs behind the knee.');
 link('anterior_tibial_artery',A,pop,foot,[[x(28),391],[x(25),435],[x(30),453]],'The anterior tibial artery continues onto the dorsum of the foot.');
 link('posterior_tibial_artery',A,pop,foot,[[x(13),391],[x(16),435],[x(16),450]],'The posterior tibial artery passes behind the medial ankle to supply the sole.');
 link('tibial_veins',V,foot,calf,[[x(20),433],[x(20),391]],'The deep veins of the leg return blood toward the popliteal vein.');
 link('popliteal_vein',V,calf,thigh,[[x(17),360]],'Venous blood passes behind the knee and enters the femoral vein.');
 link('femoral_vein',V,thigh,groin,[[x(14),325]],'The femoral vein carries deep venous return from the lower limb.');
 link('external_iliac_vein',V,groin,pelvic,[],'The external iliac vein joins the internal iliac vein in the pelvis.');
 link('common_iliac_vein',V,pelvic,'ivc',[],'The two common iliac veins join to form the inferior vena cava.');
}
link('basilar_artery',A,'basilar','brain',[[190,75]],'The basilar artery supplies the brainstem and contributes to posterior cerebral circulation.');
// Only authored bloodstream landmarks grant journal credit. Other branches carry route notes.
export const vessels=network.filter(v=>!v.note);


export type Leg={vessel:Vessel;reverse:boolean};
const edges=new Map<string,Leg[]>();
for (const vessel of network){
 for(const reverse of [false,true]){
 const key=reverse?vessel.to:vessel.from;
 if(!edges.has(key))edges.set(key,[]);
 edges.get(key)!.push({vessel,reverse});
 }
}
export const endpoint=({vessel,reverse}:Leg)=>reverse?vessel.from:vessel.to;
export const distance=(v:Vessel)=>v.points.slice(1).reduce((sum,[x,y],i)=>sum+Math.hypot(x-v.points[i]![0],y-v.points[i]![1]),0);
const length=new Map(network.map(v=>[v,distance(v)]));
// Prefer flow direction on comparable paths, but permit shortcuts against flow.
function paths(start:string){
 const pending=new Set([start]);
 const best=new Map([[start,{cost:0,legs:[] as Leg[]}]]);
 while(pending.size){
 const at=[...pending].reduce((a,b)=>best.get(a)!.cost<=best.get(b)!.cost?a:b);
 pending.delete(at);
 const prev=best.get(at)!;
 for(const leg of edges.get(at)??[]){
 const next=endpoint(leg);
 const cost=prev.cost+length.get(leg.vessel)!*(leg.reverse?2.5:1);
 if(cost>=(best.get(next)?.cost??Infinity))continue;
 best.set(next,{cost,legs:[...prev.legs,leg]});
 pending.add(next);
 }
 }
 return best;
}
export function route(start:string,target:string):Leg[]{return paths(start).get(target)?.legs??[]}
export function toVessel(start:string,id:string,exact?:Vessel):Leg[]{
 const options=paths(start);
 let best=Infinity,result:Leg[]=[];
 for(const vessel of network){
 if(vessel.id!==id||(exact&&exact!==vessel))continue;
 for(const reverse of [false,true]){
 const approach=options.get(reverse?vessel.to:vessel.from);
 if(!approach||approach.cost>=best)continue;
 best=approach.cost;result=[...approach.legs,{vessel,reverse}];
 }
 }
 return result;
}
export function itinerary(start:string,id:string,exact?:Vessel){
 if(!ports[id])return toVessel(start,id,exact);
 if(id==='heart'&&(start==='lungs'||start==='rightLung'||start==='leftHeart'))return route(start,'leftHeart');
 return route(start,id);
}
// Zustand notifies subscribers synchronously during setZone. Never leak an arrival to a later ride.
let pulmonary=false;
export function consumePulmonaryArrival(){
 const active=pulmonary;pulmonary=false;return active;
}
export function exitVascularMap(id:string,at:string,setZone:(id:string)=>void){
 pulmonary=id==='heart'&&at==='leftHeart';
 try{setZone(id)}finally{pulmonary=false}
}
