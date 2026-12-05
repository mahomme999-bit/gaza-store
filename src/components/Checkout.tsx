'use client';
import { useEffect, useState } from 'react';
import { ArrowRight, Copy, MapPin, Upload } from 'lucide-react';
import { haversineKm } from '@/lib/distance';
import type { CartItem } from '@/types';

export default function Checkout(){
 const [cart,setCart]=useState<CartItem[]>([]);
 const [customer,setCustomer]=useState({name:'',phone:'',address:'',description:'',lat:'',lng:'',reference:''});
 const [proof,setProof]=useState('');
 const [error,setError]=useState('');
 const [done,setDone]=useState(false);
 useEffect(()=>{setCart(JSON.parse(localStorage.getItem('gaza-cart')||'[]'))},[]);
 const total=cart.reduce((n,i)=>n+i.price*i.quantity,0);
 const locate=()=>navigator.geolocation?.getCurrentPosition(p=>setCustomer(c=>({...c,lat:String(p.coords.latitude),lng:String(p.coords.longitude)})));
 const submit=(e:React.FormEvent)=>{e.preventDefault();if(total<5){setError('أقل طلب 5 شيكل');return}if(!customer.description.trim()){setError('يرجى كتابة وصف دقيق لمكان التسليم');return}if(customer.lat&&customer.lng){const d=haversineKm(Number(customer.lat),Number(customer.lng),31.5017,34.4668);if(d>2){setError('عذراً، التوصيل حالياً فقط ضمن 2 كيلومتر من المتجر');return}}setDone(true);localStorage.removeItem('gaza-cart')};
 if(done)return <main className="mx-auto max-w-xl p-5"><div className="mt-20 rounded-3xl bg-white p-8 text-center shadow-soft"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-olive text-3xl text-white">✓</div><h1 className="mt-5 text-2xl font-bold">تم إرسال طلبك</h1><p className="mt-2 text-slate-500">حالة الطلب: بانتظار تأكيد الدفع</p><a href="/" className="mt-6 block rounded-xl bg-olive py-3 font-bold text-white">العودة للمتجر</a></div></main>
 return <main className="mx-auto max-w-xl px-4 py-5"><a href="/" className="mb-5 flex items-center gap-2 text-olive"><ArrowRight size={19}/>العودة للمتجر</a><h1 className="mb-5 text-2xl font-bold">إتمام الطلب</h1>
 <form onSubmit={submit} className="space-y-4"><label className="block"><span className="mb-2 block font-bold">الاسم الكامل</span><input required value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})} className="h-12 w-full rounded-xl border border-black/10 px-4"/></label>
 <label className="block"><span className="mb-2 block font-bold">رقم الجوال</span><input required type="tel" value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})} className="h-12 w-full rounded-xl border border-black/10 px-4"/></label>
 <div className="rounded-2xl bg-white p-4 shadow-soft"><button type="button" onClick={locate} className="flex w-full items-center justify-between rounded-xl border border-olive/30 p-3 text-olive"><span className="flex items-center gap-2"><MapPin/>تحديد موقعي على الخريطة</span><span className="text-xs">اختياري</span></button>{customer.lat&&<p className="mt-2 text-xs text-slate-500">تم تحديد الموقع بنجاح</p>}</div>
 <label className="block"><span className="mb-2 block font-bold">العنوان مكتوب</span><input value={customer.address} onChange={e=>setCustomer({...customer,address:e.target.value})} className="h-12 w-full rounded-xl border border-black/10 px-4"/></label>
 <label className="block"><span className="mb-2 block font-bold">وصف دقيق لمكان التسليم *</span><textarea required rows={5} value={customer.description} onChange={e=>setCustomer({...customer,description:e.target.value})} placeholder="مثلاً: بجانب مسجد كذا، عمارة كذا، الطابق الثاني، باب حديد أخضر" className="w-full resize-none rounded-xl border border-black/10 p-4"/></label>
 <div className="rounded-2xl border border-olive/20 bg-[#eef3e8] p-4"><h3 className="font-bold">الدفع عبر جوال باي</h3><p className="mt-2">حوّل مبلغ <b className="text-olive">{total.toFixed(2)} ₪</b> على رقم:</p><div className="mt-3 flex items-center justify-between rounded-xl bg-white p-3"><b dir="ltr">0594750442</b><button type="button" onClick={()=>navigator.clipboard.writeText('0594750442')} className="flex items-center gap-1 text-sm text-olive"><Copy size={16}/>نسخ الرقم</button></div></div>
 <label className="block"><span className="mb-2 block font-bold">رفع صورة إثبات الدفع</span><div className="flex h-20 items-center justify-center gap-2 rounded-xl border border-dashed border-black/20 bg-white"><Upload/><input type="file" accept="image/*" onChange={e=>setProof(e.target.files?.[0]?.name||'')}/></div></label>
 <label className="block"><span className="mb-2 block font-bold">أو رقم العملية</span><input value={customer.reference} onChange={e=>setCustomer({...customer,reference:e.target.value})} className="h-12 w-full rounded-xl border border-black/10 px-4"/></label>
 {error&&<p className="rounded-xl bg-red-50 p-3 text-center font-bold text-red-700">{error}</p>}<button type="submit" disabled={total<5} className="h-14 w-full rounded-2xl bg-olive text-lg font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">إتمام الطلب • {total.toFixed(2)} ₪</button>{total<5&&<p className="text-center text-sm text-red-700">أقل طلب 5 شيكل</p>}
 </form></main>
}
