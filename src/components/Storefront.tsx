'use client';
import { useEffect, useMemo, useState } from 'react';
import { Search, ShoppingBag, Plus, Minus, MapPin, User, RefreshCw, ImageOff } from 'lucide-react';
import InstallPWA from './InstallPWA';
import { DEFAULT_SETTINGS, type Category, type Product, type CartItem, type StoreSettings } from '@/types';

type StoreData = { categories: Category[]; products: Product[]; settings: StoreSettings };

function Img({ src, alt, className }: { src: string | null; alt: string; className: string }) {
 const [broken, setBroken] = useState(false);
 if (!src || broken) return <div className={`${className} grid place-items-center bg-[#eef3e8] text-olive/50`}><ImageOff size={22}/></div>;
 return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setBroken(true)}/>;
}

export default function Storefront(){
 const [data,setData]=useState<StoreData|null>(null);
 const [loadError,setLoadError]=useState('');
 const [category,setCategory]=useState<string>('all');
 const [search,setSearch]=useState('');
 const [cart,setCart]=useState<CartItem[]>([]);
 const [cartReady,setCartReady]=useState(false);

 const load=async()=>{
  setLoadError('');
  try{
   const r=await fetch('/api/store',{cache:'no-store'});const j=await r.json();
   if(!r.ok)throw new Error(j.error||'تعذر تحميل المتجر');
   setData(j);
  }catch(e){setLoadError(e instanceof Error?e.message:'تعذر تحميل المتجر')}
 };
 useEffect(()=>{load();const saved=localStorage.getItem('gaza-cart');if(saved){try{setCart(JSON.parse(saved))}catch{}}setCartReady(true)},[]);
 // Keep the cart in sync with real products: drop removed ones and refresh prices.
 useEffect(()=>{if(!data)return;setCart(c=>c.flatMap(i=>{const p=data.products.find(x=>x.id===i.id);return p?[{...p,quantity:i.quantity}]:[]}))},[data]);
 useEffect(()=>{if(cartReady)localStorage.setItem('gaza-cart',JSON.stringify(cart))},[cart,cartReady]);

 const categories=data?.categories||[];
 const products=data?.products||[];
 const settings=data?.settings||DEFAULT_SETTINGS;
 const visible=useMemo(()=>{const q=search.trim();return products.filter(p=>(category==='all'||p.category_id===category)&&(!q||p.name.includes(q)||(p.description||'').includes(q)))},[products,category,search]);
 const total=cart.reduce((n,p)=>n+p.price*p.quantity,0);
 const change=(p:Product,d:number)=>setCart(c=>{const x=c.find(i=>i.id===p.id);if(!x&&d>0)return [...c,{...p,quantity:1}];return c.map(i=>i.id===p.id?{...i,quantity:i.quantity+d}:i).filter(i=>i.quantity>0)});
 const qty=(id:string)=>cart.find(i=>i.id===id)?.quantity||0;

 return <main className="min-h-screen pb-28">
  <header className="sticky top-0 z-30 border-b border-black/5 bg-cream/95 px-4 py-3 backdrop-blur">
   <div className="mx-auto flex max-w-6xl items-center justify-between"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-olive text-xl text-white">م</div><div><h1 className="text-lg font-bold">متجر غزة</h1><p className="flex items-center text-xs text-olive"><MapPin size={12}/> التوصيل ضمن {settings.delivery_radius_km} كم</p></div></div><div className="flex gap-2"><InstallPWA/><button aria-label="حسابي" className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white"><User size={19}/></button></div></div>
  </header>
  <section className="mx-auto max-w-6xl px-4 pt-6">
   <div className="relative mb-5"><Search className="absolute right-4 top-3.5 text-slate-400" size={20}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن منتج..." className="h-12 w-full rounded-2xl border border-black/5 bg-white pr-12 shadow-soft outline-none focus:ring-2 focus:ring-olive/30"/></div>

   {loadError&&<div className="mb-5 rounded-2xl bg-red-50 p-4 text-center text-red-700"><p className="font-bold">{loadError}</p><button onClick={load} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm"><RefreshCw size={16}/>إعادة المحاولة</button></div>}

   {!data&&!loadError&&<div className="animate-pulse"><div className="mb-3 h-6 w-24 rounded bg-black/5"/><div className="flex gap-3">{[0,1,2,3].map(i=><div key={i} className="h-32 min-w-28 rounded-2xl bg-black/5"/>)}</div><div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{[0,1,2,3].map(i=><div key={i} className="h-60 rounded-2xl bg-black/5"/>)}</div></div>}

   {data&&<>
    <h2 className="mb-3 text-lg font-bold">الأقسام</h2>
    <div className="flex gap-3 overflow-x-auto pb-2">{[{id:'all',name:'الكل',image:null,order:0,is_active:true} as Category,...categories].map(c=><button key={c.id} onClick={()=>setCategory(c.id)} className={`min-w-28 overflow-hidden rounded-2xl border bg-white text-right shadow-soft ${category===c.id?'border-olive ring-2 ring-olive/20':'border-black/5'}`}>{c.id!=='all'&&<Img src={c.image} alt="" className="h-20 w-full object-cover"/>}<div className="p-3 text-sm font-bold">{c.name}</div></button>)}</div>
    <div className="mb-3 mt-7 flex items-center justify-between"><h2 className="text-lg font-bold">المنتجات</h2><span className="text-sm text-slate-500">{visible.length} منتج</span></div>
    {visible.length===0&&<p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow-soft">{products.length?'لا توجد منتجات مطابقة':'لا توجد منتجات متاحة حالياً'}</p>}
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{visible.map(p=><article key={p.id} className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-soft"><Img src={p.image} alt={p.name} className="h-36 w-full object-cover"/><div className="p-3"><h3 className="font-bold">{p.name}</h3><p className="mt-1 min-h-9 text-xs text-slate-500">{p.description}</p><div className="mt-3 flex items-center justify-between"><b className="text-olive">{p.price} ₪</b>{qty(p.id)?<div className="flex items-center gap-2"><button aria-label="إنقاص" onClick={()=>change(p,-1)} className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100"><Minus size={15}/></button><b>{qty(p.id)}</b><button aria-label="زيادة" onClick={()=>change(p,1)} className="grid h-8 w-8 place-items-center rounded-lg bg-olive text-white"><Plus size={15}/></button></div>:<button aria-label="أضف للسلة" onClick={()=>change(p,1)} className="grid h-9 w-9 place-items-center rounded-xl bg-olive text-white"><Plus size={18}/></button>}</div></div></article>)}</div>
   </>}
  </section>
  {cart.length>0&&<a href="/checkout" className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center justify-between rounded-2xl bg-olive px-5 py-4 font-bold text-white shadow-2xl"><span className="flex items-center gap-2"><ShoppingBag size={21}/>السلة ({cart.reduce((n,i)=>n+i.quantity,0)})</span><span>{total.toFixed(2)} ₪</span></a>}
 </main>
}
