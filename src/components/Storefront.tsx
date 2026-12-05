'use client';
import { useEffect, useMemo, useState } from 'react';
import { Search, ShoppingBag, Plus, Minus, MapPin, ChevronLeft, User } from 'lucide-react';
import InstallPWA from './InstallPWA';
import type { Category, Product, CartItem } from '@/types';

const demoCategories: Category[]=[
 {id:'bakery',name:'معجنات',image:'https://images.unsplash.com/photo-1509440159596-0249088772ff',order:1,is_active:true},
 {id:'sweets',name:'قرشلة وعقوت',image:'https://images.unsplash.com/photo-1558961363-fa8fdf82db35',order:2,is_active:true},
 {id:'clothes',name:'ملابس',image:'https://images.unsplash.com/photo-1445205170230-053b83016050',order:3,is_active:true},
 {id:'tools',name:'أدوات منزلية',image:'https://images.unsplash.com/photo-1556911220-bff31c812dba',order:4,is_active:true}
];
const demoProducts: Product[]=[
 {id:'1',category_id:'bakery',name:'بيتزا جبنة',price:12,image:'https://images.unsplash.com/photo-1574071318508-1cdbab80d002',description:'بيتزا طازجة بالجبنة',is_available:true},
 {id:'2',category_id:'bakery',name:'زعتر',price:5,image:'https://images.unsplash.com/photo-1601050690597-df0568f70950',description:'فطيرة زعتر طازجة',is_available:true},
 {id:'3',category_id:'bakery',name:'لحمة',price:15,image:'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38',description:'بيتزا باللحمة والجبنة',is_available:true},
 {id:'4',category_id:'sweets',name:'كعك بالتمر',price:8,image:'https://images.unsplash.com/photo-1499636136210-6f4ee915583e',description:'كعك منزلي محضر اليوم',is_available:true}
];

export default function Storefront(){
 const [categories]=useState<Category[]>(demoCategories);
 const [products]=useState<Product[]>(demoProducts);
 const [category,setCategory]=useState<string>('all');
 const [search,setSearch]=useState('');
 const [cart,setCart]=useState<CartItem[]>([]);
 useEffect(()=>{const saved=localStorage.getItem('gaza-cart');if(saved)setCart(JSON.parse(saved))},[]);
 useEffect(()=>{localStorage.setItem('gaza-cart',JSON.stringify(cart))},[cart]);
 const visible=useMemo(()=>products.filter(p=>p.is_available&&(category==='all'||p.category_id===category)&&(p.name.includes(search)||p.description.includes(search))),[products,category,search]);
 const total=cart.reduce((n,p)=>n+p.price*p.quantity,0);
 const change=(p:Product,d:number)=>setCart(c=>{const x=c.find(i=>i.id===p.id);if(!x&&d>0)return [...c,{...p,quantity:1}];return c.map(i=>i.id===p.id?{...i,quantity:i.quantity+d}:i).filter(i=>i.quantity>0)});
 const qty=(id:string)=>cart.find(i=>i.id===id)?.quantity||0;
 return <main className="min-h-screen pb-28">
  <header className="sticky top-0 z-30 border-b border-black/5 bg-cream/95 px-4 py-3 backdrop-blur">
   <div className="mx-auto flex max-w-6xl items-center justify-between"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-olive text-xl text-white">م</div><div><h1 className="text-lg font-bold">متجر غزة</h1><p className="flex items-center text-xs text-olive"><MapPin size={12}/> التوصيل ضمن 2 كم</p></div></div><div className="flex gap-2"><InstallPWA/><button aria-label="حسابي" className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white"><User size={19}/></button></div></div>
  </header>
  <section className="mx-auto max-w-6xl px-4 pt-6">
   <div className="relative mb-5"><Search className="absolute right-4 top-3.5 text-slate-400" size={20}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن منتج..." className="h-12 w-full rounded-2xl border border-black/5 bg-white pr-12 shadow-soft outline-none focus:ring-2 focus:ring-olive/30"/></div>
   <h2 className="mb-3 text-lg font-bold">الأقسام</h2>
   <div className="flex gap-3 overflow-x-auto pb-2">{[{id:'all',name:'الكل',image:'',order:0,is_active:true},...categories].filter(c=>c.is_active).map(c=><button key={c.id} onClick={()=>setCategory(c.id)} className={`min-w-28 overflow-hidden rounded-2xl border bg-white text-right shadow-soft ${category===c.id?'border-olive ring-2 ring-olive/20':'border-black/5'}`}>{c.image&&<img src={c.image} alt="" className="h-20 w-full object-cover"/>}<div className="p-3 text-sm font-bold">{c.name}</div></button>)}</div>
   <div className="mb-3 mt-7 flex items-center justify-between"><h2 className="text-lg font-bold">المنتجات</h2><button className="flex items-center text-sm text-olive">الأكثر طلباً <ChevronLeft size={16}/></button></div>
   <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{visible.map(p=><article key={p.id} className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-soft"><img src={p.image} alt={p.name} className="h-36 w-full object-cover"/><div className="p-3"><h3 className="font-bold">{p.name}</h3><p className="mt-1 min-h-9 text-xs text-slate-500">{p.description}</p><div className="mt-3 flex items-center justify-between"><b className="text-olive">{p.price} ₪</b>{qty(p.id)?<div className="flex items-center gap-2"><button onClick={()=>change(p,-1)} className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100"><Minus size={15}/></button><b>{qty(p.id)}</b><button onClick={()=>change(p,1)} className="grid h-8 w-8 place-items-center rounded-lg bg-olive text-white"><Plus size={15}/></button></div>:<button onClick={()=>change(p,1)} className="grid h-9 w-9 place-items-center rounded-xl bg-olive text-white"><Plus size={18}/></button>}</div></div></article>)}</div>
  </section>
  {cart.length>0&&<a href="/checkout" className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center justify-between rounded-2xl bg-olive px-5 py-4 font-bold text-white shadow-2xl"><span className="flex items-center gap-2"><ShoppingBag size={21}/>السلة ({cart.reduce((n,i)=>n+i.quantity,0)})</span><span>{total.toFixed(2)} ₪</span></a>}
 </main>
}
