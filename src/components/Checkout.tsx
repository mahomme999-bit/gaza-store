'use client';
import { useEffect, useState } from 'react';
import { ArrowRight, Copy, MapPin, Upload, Loader2, Minus, Plus, Trash2 } from 'lucide-react';
import { haversineKm } from '@/lib/distance';
import { DEFAULT_SETTINGS, type CartItem, type Product, type StoreSettings } from '@/types';

export default function Checkout(){
 const [cart,setCart]=useState<CartItem[]>([]);
 const [settings,setSettings]=useState<StoreSettings>(DEFAULT_SETTINGS);
 const [loading,setLoading]=useState(true);
 const [customer,setCustomer]=useState({name:'',phone:'',address:'',description:'',lat:'',lng:'',reference:''});
 const [proof,setProof]=useState<File|null>(null);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [sending,setSending]=useState(false);
 const [done,setDone]=useState<{id:string;total:number}|null>(null);
 const [copied,setCopied]=useState(false);

 useEffect(()=>{
  let saved:CartItem[]=[];try{saved=JSON.parse(localStorage.getItem('gaza-cart')||'[]')}catch{}
  setCart(saved);
  fetch('/api/store',{cache:'no-store'}).then(r=>r.json().then(j=>({ok:r.ok,j}))).then(({ok,j})=>{
   if(!ok)throw new Error(j.error);
   setSettings(j.settings);
   const products:Product[]=j.products;
   const synced=saved.flatMap(i=>{const p=products.find(x=>x.id===i.id);return p?[{...p,quantity:i.quantity}]:[]});
   if(synced.length!==saved.length)setNotice('تمت إزالة منتجات لم تعد متوفرة من السلة');
   setCart(synced);
  }).catch(()=>setError('تعذر الاتصال بالمتجر، تحقق من الإنترنت ثم أعد المحاولة')).finally(()=>setLoading(false));
 },[]);
 useEffect(()=>{if(!loading)localStorage.setItem('gaza-cart',JSON.stringify(cart))},[cart,loading]);

 const total=cart.reduce((n,i)=>n+i.price*i.quantity,0);
 const belowMin=total<settings.min_order;
 const change=(id:string,d:number)=>setCart(c=>c.map(i=>i.id===id?{...i,quantity:i.quantity+d}:i).filter(i=>i.quantity>0));
 const locate=()=>{if(!navigator.geolocation){setError('المتصفح لا يدعم تحديد الموقع');return}navigator.geolocation.getCurrentPosition(p=>{setError('');setCustomer(c=>({...c,lat:String(p.coords.latitude),lng:String(p.coords.longitude)}))},()=>setError('تعذر تحديد موقعك، يمكنك المتابعة بكتابة الوصف'))};
 const copy=async()=>{try{await navigator.clipboard.writeText(settings.jawwal_pay_number);setCopied(true);setTimeout(()=>setCopied(false),1500)}catch{}};

 const submit=async(e:React.FormEvent)=>{
  e.preventDefault();setError('');
  if(!cart.length){setError('السلة فارغة');return}
  if(belowMin){setError(`أقل طلب ${settings.min_order} شيكل`);return}
  if(!customer.description.trim()){setError('يرجى كتابة وصف دقيق لمكان التسليم');return}
  if(customer.lat&&customer.lng){const d=haversineKm(Number(customer.lat),Number(customer.lng),settings.store_lat,settings.store_lng);if(d>settings.delivery_radius_km){setError(`عذراً، التوصيل حالياً فقط ضمن ${settings.delivery_radius_km} كيلومتر من المتجر`);return}}
  if(proof&&proof.size>5*1024*1024){setError('حجم صورة الإثبات يجب أن يكون أقل من 5 ميغابايت');return}
  const fd=new FormData();
  Object.entries(customer).forEach(([k,v])=>fd.append(k,v));
  fd.append('items',JSON.stringify(cart.map(i=>({id:i.id,quantity:i.quantity}))));
  if(proof)fd.append('proof',proof);
  setSending(true);
  try{
   const r=await fetch('/api/orders',{method:'POST',body:fd});const j=await r.json();
   if(!r.ok)throw new Error(j.error||'تعذر إرسال الطلب');
   localStorage.removeItem('gaza-cart');setDone(j);
  }catch(err){setError(err instanceof Error?err.message:'تعذر إرسال الطلب')}finally{setSending(false)}
 };

 if(done)return <main className="mx-auto max-w-xl p-5"><div className="mt-20 rounded-3xl bg-white p-8 text-center shadow-soft"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-olive text-3xl text-white">✓</div><h1 className="mt-5 text-2xl font-bold">تم إرسال طلبك</h1><p className="mt-2 text-slate-500">رقم الطلب: <b dir="ltr">#{done.id.slice(0,8)}</b></p><p className="mt-1 text-slate-500">الإجمالي: {done.total.toFixed(2)} ₪ • حالة الطلب: بانتظار تأكيد الدفع</p><a href="/" className="mt-6 block rounded-xl bg-olive py-3 font-bold text-white">العودة للمتجر</a></div></main>
 return <main className="mx-auto max-w-xl px-4 py-5"><a href="/" className="mb-5 flex items-center gap-2 text-olive"><ArrowRight size={19}/>العودة للمتجر</a><h1 className="mb-5 text-2xl font-bold">إتمام الطلب</h1>
 <section className="mb-5 rounded-2xl bg-white p-4 shadow-soft"><h2 className="mb-3 font-bold">سلتك</h2>{loading?<p className="text-sm text-slate-500">جاري التحميل...</p>:cart.length===0?<p className="text-sm text-slate-500">السلة فارغة. <a href="/" className="text-olive">تصفح المنتجات</a></p>:<ul className="divide-y divide-black/5">{cart.map(i=><li key={i.id} className="flex items-center justify-between gap-2 py-2"><div><b className="text-sm">{i.name}</b><p className="text-xs text-slate-500">{i.price} ₪</p></div><div className="flex items-center gap-2"><button type="button" aria-label="إنقاص" onClick={()=>change(i.id,-1)} className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100">{i.quantity===1?<Trash2 size={14}/>:<Minus size={14}/>}</button><b className="w-5 text-center">{i.quantity}</b><button type="button" aria-label="زيادة" onClick={()=>change(i.id,1)} className="grid h-8 w-8 place-items-center rounded-lg bg-olive text-white"><Plus size={14}/></button></div></li>)}</ul>}{notice&&<p className="mt-2 text-xs text-amber-700">{notice}</p>}</section>
 <form onSubmit={submit} className="space-y-4"><label className="block"><span className="mb-2 block font-bold">الاسم الكامل</span><input required value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})} className="h-12 w-full rounded-xl border border-black/10 px-4"/></label>
 <label className="block"><span className="mb-2 block font-bold">رقم الجوال</span><input required type="tel" value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})} className="h-12 w-full rounded-xl border border-black/10 px-4"/></label>
 <div className="rounded-2xl bg-white p-4 shadow-soft"><button type="button" onClick={locate} className="flex w-full items-center justify-between rounded-xl border border-olive/30 p-3 text-olive"><span className="flex items-center gap-2"><MapPin/>تحديد موقعي على الخريطة</span><span className="text-xs">اختياري</span></button>{customer.lat&&<p className="mt-2 text-xs text-slate-500">تم تحديد الموقع بنجاح</p>}</div>
 <label className="block"><span className="mb-2 block font-bold">العنوان مكتوب</span><input value={customer.address} onChange={e=>setCustomer({...customer,address:e.target.value})} className="h-12 w-full rounded-xl border border-black/10 px-4"/></label>
 <label className="block"><span className="mb-2 block font-bold">وصف دقيق لمكان التسليم *</span><textarea required rows={5} value={customer.description} onChange={e=>setCustomer({...customer,description:e.target.value})} placeholder="مثلاً: بجانب مسجد كذا، عمارة كذا، الطابق الثاني، باب حديد أخضر" className="w-full resize-none rounded-xl border border-black/10 p-4"/></label>
 <div className="rounded-2xl border border-olive/20 bg-[#eef3e8] p-4"><h3 className="font-bold">الدفع عبر جوال باي</h3><p className="mt-2">حوّل مبلغ <b className="text-olive">{total.toFixed(2)} ₪</b> على رقم:</p><div className="mt-3 flex items-center justify-between rounded-xl bg-white p-3"><b dir="ltr">{settings.jawwal_pay_number}</b><button type="button" onClick={copy} className="flex items-center gap-1 text-sm text-olive"><Copy size={16}/>{copied?'تم النسخ':'نسخ الرقم'}</button></div></div>
 <label className="block"><span className="mb-2 block font-bold">رفع صورة إثبات الدفع</span><div className="flex min-h-20 items-center justify-center gap-2 rounded-xl border border-dashed border-black/20 bg-white p-3"><Upload/><input type="file" accept="image/*" onChange={e=>setProof(e.target.files?.[0]||null)}/></div></label>
 <label className="block"><span className="mb-2 block font-bold">أو رقم العملية</span><input value={customer.reference} onChange={e=>setCustomer({...customer,reference:e.target.value})} className="h-12 w-full rounded-xl border border-black/10 px-4"/></label>
 {error&&<p className="rounded-xl bg-red-50 p-3 text-center font-bold text-red-700">{error}</p>}<button type="submit" disabled={loading||sending||belowMin||!cart.length} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-olive text-lg font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{sending&&<Loader2 className="animate-spin" size={20}/>}{sending?'جاري الإرسال...':`إتمام الطلب • ${total.toFixed(2)} ₪`}</button>{!loading&&cart.length>0&&belowMin&&<p className="text-center text-sm text-red-700">أقل طلب {settings.min_order} شيكل</p>}
 </form></main>
}
