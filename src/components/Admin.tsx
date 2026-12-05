'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Package, ShoppingBag, Settings as SettingsIcon, LogOut, Plus, Search, Pencil, Trash2, X, Loader2, RefreshCw, MapPin, Image as ImageIcon, ArrowRight, Lock } from 'lucide-react';
import { ORDER_STATUSES, PAYMENT_STATUSES, type Category, type Order, type Product, type StoreSettings } from '@/types';

type AdminData = { categories: Category[]; products: Product[]; orders: Order[]; settings: StoreSettings; passwordFromDb: boolean; hasAdminPasswordColumn: boolean };
type Tab = 'orders' | 'catalog' | 'settings';

async function api<T = unknown>(url: string, init?: RequestInit): Promise<T> {
 const r = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) }, cache: 'no-store' });
 const j = await r.json().catch(() => ({}));
 if (r.status === 401) throw Object.assign(new Error(j.error || 'انتهت الجلسة'), { unauthorized: true });
 if (!r.ok) throw new Error(j.error || 'حدث خطأ');
 return j as T;
}

const input = 'h-11 w-full rounded-xl border border-black/10 bg-white px-3';
const statusColor: Record<string, string> = { 'جديد': 'bg-blue-50 text-blue-700', 'تم تأكيد الدفع': 'bg-emerald-50 text-emerald-700', 'قيد التحضير': 'bg-amber-50 text-amber-700', 'قيد التوصيل': 'bg-violet-50 text-violet-700', 'تم التوصيل': 'bg-olive/10 text-olive', 'ملغي': 'bg-red-50 text-red-700' };

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
 return <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onClose}><div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2><button onClick={onClose} aria-label="إغلاق" className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100"><X size={18}/></button></div>{children}</div></div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
 return <label className="block"><span className="mb-1.5 block text-sm font-bold">{label}</span>{children}</label>;
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
 return <label className="flex cursor-pointer items-center justify-between rounded-xl border border-black/10 p-3"><span className="text-sm font-bold">{label}</span><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="h-5 w-5 accent-[#66804a]"/></label>;
}

export default function Admin() {
 const [auth, setAuth] = useState<'checking' | 'out' | 'in'>('checking');
 const [password, setPassword] = useState('');
 const [loginError, setLoginError] = useState('');
 const [loggingIn, setLoggingIn] = useState(false);
 const [tab, setTab] = useState<Tab>('orders');
 const [data, setData] = useState<AdminData | null>(null);
 const [loadError, setLoadError] = useState('');
 const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);

 const flash = (msg: string, err = false) => { setToast({ msg, err }); setTimeout(() => setToast(null), 2800); };
 const handle = (e: unknown) => { if ((e as { unauthorized?: boolean }).unauthorized) { setAuth('out'); setData(null); } flash(e instanceof Error ? e.message : 'حدث خطأ', true); };

 const load = useCallback(async () => {
  setLoadError('');
  try { setData(await api<AdminData>('/api/admin/data')); }
  catch (e) { if ((e as { unauthorized?: boolean }).unauthorized) setAuth('out'); else setLoadError(e instanceof Error ? e.message : 'تعذر تحميل البيانات'); }
 }, []);

 useEffect(() => { api<{ authenticated: boolean }>('/api/admin/login').then(r => setAuth(r.authenticated ? 'in' : 'out')).catch(() => setAuth('out')); }, []);
 useEffect(() => { if (auth === 'in') load(); }, [auth, load]);

 const login = async (e: React.FormEvent) => {
  e.preventDefault(); setLoginError(''); setLoggingIn(true);
  try { await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) }); setPassword(''); setAuth('in'); }
  catch (err) { setLoginError(err instanceof Error ? err.message : 'كلمة المرور غير صحيحة'); }
  finally { setLoggingIn(false); }
 };
 const logout = async () => { await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {}); setAuth('out'); setData(null); };

 if (auth === 'checking') return <main className="grid min-h-screen place-items-center"><Loader2 className="animate-spin text-olive" size={32}/></main>;
 if (auth === 'out') return <main className="grid min-h-screen place-items-center px-4"><form onSubmit={login} className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-soft"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-olive text-white"><Lock size={26}/></div><h1 className="mt-4 text-center text-xl font-bold">دخول لوحة التحكم</h1><input type="password" required autoFocus value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة السر" className="mt-6 h-12 w-full rounded-xl border border-black/10 px-4"/>{loginError && <p className="mt-3 rounded-xl bg-red-50 p-2 text-center text-sm font-bold text-red-700">{loginError}</p>}<button disabled={loggingIn} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-olive font-bold text-white disabled:opacity-60">{loggingIn && <Loader2 className="animate-spin" size={18}/>}دخول</button><a href="/" className="mt-4 flex items-center justify-center gap-1 text-sm text-slate-500"><ArrowRight size={15}/>العودة للمتجر</a></form></main>;

 const nav = [['orders', 'الطلبات', ShoppingBag], ['catalog', 'الأقسام والمنتجات', Package], ['settings', 'الإعدادات', SettingsIcon]] as const;
 return <main className="min-h-screen bg-[#f4f5ef] md:flex">
  <aside className="fixed bottom-0 z-30 flex w-full bg-white md:static md:min-h-screen md:w-64 md:flex-col md:border-l"><div className="hidden p-6 md:block"><h1 className="text-xl font-bold">لوحة المتجر</h1></div><nav className="flex w-full justify-around md:flex-col md:gap-2 md:px-3">{nav.map(([id, label, Icon]) => <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-3 px-4 py-4 text-sm md:rounded-xl ${tab === id ? 'bg-olive text-white' : 'text-slate-600'}`}><Icon size={20}/><span className="hidden md:inline">{label}</span></button>)}</nav></aside>
  <section className="w-full p-4 pb-24 md:p-8">
   <div className="mb-6 flex items-center justify-between"><div><p className="text-sm text-slate-500">مرحباً بك</p><h1 className="text-2xl font-bold">لوحة التحكم</h1></div><div className="flex gap-2"><button onClick={load} aria-label="تحديث" className="grid h-10 w-10 place-items-center rounded-xl bg-white"><RefreshCw size={18}/></button><button onClick={logout} aria-label="تسجيل الخروج" className="grid h-10 w-10 place-items-center rounded-xl bg-white"><LogOut size={18}/></button></div></div>
   {loadError && <div className="mb-4 rounded-2xl bg-red-50 p-4 text-red-700"><b>تعذر الاتصال بقاعدة البيانات:</b> <span dir="auto">{loadError}</span></div>}
   {!data && !loadError && <div className="grid place-items-center py-20"><Loader2 className="animate-spin text-olive" size={30}/></div>}
   {data && tab === 'orders' && <Orders data={data} setData={setData} flash={flash} handle={handle}/>}
   {data && tab === 'catalog' && <Catalog data={data} setData={setData} flash={flash} handle={handle}/>}
   {data && tab === 'settings' && <SettingsForm data={data} setData={setData} flash={flash} handle={handle}/>}
  </section>
  {toast && <div className={`fixed bottom-20 left-1/2 z-[60] -translate-x-1/2 rounded-xl px-5 py-3 font-bold text-white shadow-xl md:bottom-6 ${toast.err ? 'bg-red-600' : 'bg-ink'}`}>{toast.msg}</div>}
 </main>;
}

type SectionProps = { data: AdminData; setData: React.Dispatch<React.SetStateAction<AdminData | null>>; flash: (m: string, e?: boolean) => void; handle: (e: unknown) => void };

function Orders({ data, setData, flash, handle }: SectionProps) {
 const [filter, setFilter] = useState('الكل');
 const [drafts, setDrafts] = useState<Record<string, { order_status: string; payment_status: string }>>({});
 const [saving, setSaving] = useState<string | null>(null);
 const today = new Date().toDateString();
 const todays = data.orders.filter(o => new Date(o.created_at).toDateString() === today && o.order_status !== 'ملغي');
 const pending = data.orders.filter(o => !['تم التوصيل', 'ملغي'].includes(o.order_status)).length;
 const list = filter === 'الكل' ? data.orders : data.orders.filter(o => o.order_status === filter);

 const save = async (o: Order) => {
  const d = drafts[o.id]; if (!d) return;
  setSaving(o.id);
  try {
   const updated = await api<Order>('/api/admin/orders', { method: 'PATCH', body: JSON.stringify({ id: o.id, ...d }) });
   setData(x => x && { ...x, orders: x.orders.map(y => y.id === o.id ? { ...updated, total: Number(updated.total) } : y) });
   setDrafts(({ [o.id]: _, ...rest }) => rest);
   flash('تم حفظ حالة الطلب');
  } catch (e) { handle(e); } finally { setSaving(null); }
 };

 return <>
  <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3"><div className="rounded-2xl bg-white p-5 shadow-soft"><p className="text-sm text-slate-500">طلبات اليوم</p><b className="mt-2 block text-2xl">{todays.length}</b></div><div className="rounded-2xl bg-white p-5 shadow-soft"><p className="text-sm text-slate-500">إجمالي اليوم</p><b className="mt-2 block text-2xl">{todays.reduce((n, o) => n + o.total, 0).toFixed(2)} ₪</b></div><div className="col-span-2 rounded-2xl bg-white p-5 shadow-soft md:col-span-1"><p className="text-sm text-slate-500">طلبات قيد المعالجة</p><b className="mt-2 block text-2xl">{pending}</b></div></div>
  <div className="mb-4 flex gap-2 overflow-x-auto pb-1">{['الكل', ...ORDER_STATUSES].map(s => <button key={s} onClick={() => setFilter(s)} className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm ${filter === s ? 'bg-olive text-white' : 'bg-white text-slate-600'}`}>{s}</button>)}</div>
  {list.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow-soft">لا توجد طلبات</p>}
  <div className="space-y-3">{list.map(o => {
   const d = drafts[o.id] || { order_status: o.order_status, payment_status: o.payment_status };
   const dirty = Boolean(drafts[o.id]);
   const setD = (k: 'order_status' | 'payment_status', v: string) => setDrafts(x => ({ ...x, [o.id]: { ...d, [k]: v } }));
   return <article key={o.id} className="rounded-2xl bg-white p-5 shadow-soft">
    <div className="flex justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><b dir="ltr">#{o.id.slice(0, 8)}</b><span className={`rounded-lg px-2 py-0.5 text-xs font-bold ${statusColor[o.order_status] || 'bg-slate-100'}`}>{o.order_status}</span></div><p className="mt-1 text-sm text-slate-500">{o.customer_name} • <a href={`tel:${o.phone}`} dir="ltr" className="text-olive">{o.phone}</a></p><p className="text-xs text-slate-400">{new Date(o.created_at).toLocaleString('ar-EG')}</p></div><b className="whitespace-nowrap text-olive">{o.total.toFixed(2)} ₪</b></div>
    {Array.isArray(o.items) && o.items.length > 0 && <ul className="mt-3 rounded-xl bg-[#f7f8f3] p-3 text-sm">{o.items.map((i, k) => <li key={k} className="flex justify-between"><span>{i.name} × {i.quantity}</span><span>{(i.price * i.quantity).toFixed(2)} ₪</span></li>)}</ul>}
    {o.address && <p className="mt-3 text-sm">العنوان: {o.address}</p>}
    <p className="mt-1 whitespace-pre-line text-sm text-slate-600">الوصف: {o.location_description}</p>
    <div className="mt-2 flex flex-wrap gap-3 text-sm">{o.latitude != null && o.longitude != null && <a target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${o.latitude},${o.longitude}`} className="flex items-center gap-1 text-olive"><MapPin size={15}/>الموقع على الخريطة</a>}{o.payment_proof_image && <a target="_blank" rel="noreferrer" href={o.payment_proof_image} className="flex items-center gap-1 text-olive"><ImageIcon size={15}/>صورة إثبات الدفع</a>}{o.payment_reference && <span>رقم العملية: <b dir="ltr">{o.payment_reference}</b></span>}</div>
    <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><select aria-label="حالة الطلب" value={d.order_status} onChange={e => setD('order_status', e.target.value)} className="h-10 rounded-xl border px-3 text-sm">{ORDER_STATUSES.map(s => <option key={s}>{s}</option>)}</select><select aria-label="حالة الدفع" value={d.payment_status} onChange={e => setD('payment_status', e.target.value)} className="h-10 rounded-xl border px-3 text-sm">{[...new Set([...PAYMENT_STATUSES, o.payment_status])].map(s => <option key={s}>{s}</option>)}</select><button disabled={!dirty || saving === o.id} onClick={() => save(o)} className="flex h-10 items-center justify-center gap-1 rounded-xl bg-olive px-5 text-sm text-white disabled:opacity-40">{saving === o.id && <Loader2 className="animate-spin" size={15}/>}حفظ</button></div>
   </article>;
  })}</div>
 </>;
}

const emptyCategory = { name: '', image: '', order: 0, is_active: true };
const emptyProduct = { name: '', price: '', image: '', description: '', is_available: true, category_id: '' };

function Catalog({ data, setData, flash, handle }: SectionProps) {
 const [selected, setSelected] = useState<string | null>(null);
 const [search, setSearch] = useState('');
 const [catForm, setCatForm] = useState<(typeof emptyCategory & { id?: string }) | null>(null);
 const [prodForm, setProdForm] = useState<(typeof emptyProduct & { id?: string }) | null>(null);
 const [busy, setBusy] = useState(false);

 const category = data.categories.find(c => c.id === selected) || null;
 const counts = useMemo(() => data.products.reduce<Record<string, number>>((m, p) => { if (p.category_id) m[p.category_id] = (m[p.category_id] || 0) + 1; return m; }, {}), [data.products]);
 const q = search.trim();
 const cats = data.categories.filter(c => !q || c.name.includes(q));
 const prods = data.products.filter(p => (selected ? p.category_id === selected : true) && (!q || p.name.includes(q) || (p.description || '').includes(q)));
 const uncategorized = data.products.filter(p => !p.category_id || !data.categories.some(c => c.id === p.category_id));

 const saveCategory = async (e: React.FormEvent) => {
  e.preventDefault(); if (!catForm) return; setBusy(true);
  try {
   const saved = await api<Category>('/api/admin/categories', { method: catForm.id ? 'PATCH' : 'POST', body: JSON.stringify(catForm) });
   setData(x => x && { ...x, categories: (catForm.id ? x.categories.map(c => c.id === saved.id ? saved : c) : [...x.categories, saved]).sort((a, b) => a.order - b.order) });
   setCatForm(null); flash(catForm.id ? 'تم تعديل القسم' : 'تمت إضافة القسم');
  } catch (err) { handle(err); } finally { setBusy(false); }
 };
 const deleteCategory = async (c: Category) => {
  if (!confirm(`حذف قسم "${c.name}"؟ سيتم حذف جميع منتجاته (${counts[c.id] || 0}) أيضاً.`)) return;
  try {
   await api(`/api/admin/categories?id=${encodeURIComponent(c.id)}`, { method: 'DELETE' });
   setData(x => x && { ...x, categories: x.categories.filter(y => y.id !== c.id), products: x.products.filter(p => p.category_id !== c.id) });
   if (selected === c.id) setSelected(null);
   flash('تم حذف القسم');
  } catch (err) { handle(err); }
 };
 const saveProduct = async (e: React.FormEvent) => {
  e.preventDefault(); if (!prodForm) return; setBusy(true);
  try {
   const saved = await api<Product>('/api/admin/products', { method: prodForm.id ? 'PATCH' : 'POST', body: JSON.stringify({ ...prodForm, price: Number(prodForm.price) }) });
   const p = { ...saved, price: Number(saved.price) };
   setData(x => x && { ...x, products: prodForm.id ? x.products.map(y => y.id === p.id ? p : y) : [...x.products, p] });
   setProdForm(null); flash(prodForm.id ? 'تم تعديل المنتج' : 'تمت إضافة المنتج');
  } catch (err) { handle(err); } finally { setBusy(false); }
 };
 const deleteProduct = async (p: Product) => {
  if (!confirm(`حذف منتج "${p.name}"؟`)) return;
  try { await api(`/api/admin/products?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' }); setData(x => x && { ...x, products: x.products.filter(y => y.id !== p.id) }); flash('تم حذف المنتج'); }
  catch (err) { handle(err); }
 };
 const toggleProduct = async (p: Product) => {
  try { const saved = await api<Product>('/api/admin/products', { method: 'PATCH', body: JSON.stringify({ ...p, is_available: !p.is_available }) }); setData(x => x && { ...x, products: x.products.map(y => y.id === p.id ? { ...saved, price: Number(saved.price) } : y) }); }
  catch (err) { handle(err); }
 };
 const newProduct = () => setProdForm({ ...emptyProduct, category_id: selected || data.categories[0]?.id || '' });
 const editProduct = (p: Product) => setProdForm({ id: p.id, name: p.name, price: String(p.price), image: p.image || '', description: p.description || '', is_available: p.is_available, category_id: p.category_id || '' });

 const productCard = (p: Product) => <div key={p.id} className="flex gap-3 rounded-2xl bg-white p-3 shadow-soft">{p.image ? <img src={p.image} alt="" className="h-20 w-20 rounded-xl object-cover"/> : <div className="grid h-20 w-20 place-items-center rounded-xl bg-slate-100 text-slate-400"><ImageIcon size={20}/></div>}<div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><b className="truncate">{p.name}</b><b className="whitespace-nowrap text-olive">{p.price} ₪</b></div><p className="line-clamp-1 text-xs text-slate-500">{p.description}</p>{!selected && <p className="text-xs text-slate-400">{data.categories.find(c => c.id === p.category_id)?.name || 'بدون قسم'}</p>}<div className="mt-2 flex items-center gap-2"><button onClick={() => toggleProduct(p)} className={`rounded-lg px-2 py-1 text-xs font-bold ${p.is_available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{p.is_available ? 'متوفر' : 'غير متوفر'}</button><button onClick={() => editProduct(p)} aria-label="تعديل" className="mr-auto grid h-8 w-8 place-items-center rounded-lg bg-slate-100"><Pencil size={14}/></button><button onClick={() => deleteProduct(p)} aria-label="حذف" className="grid h-8 w-8 place-items-center rounded-lg bg-red-50 text-red-600"><Trash2 size={14}/></button></div></div></div>;

 return <>
  <div className="mb-4 flex gap-2"><div className="relative flex-1"><Search className="absolute right-3 top-3 text-slate-400" size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder={category ? 'بحث في المنتجات' : 'بحث في الأقسام والمنتجات'} className="h-11 w-full rounded-xl border bg-white px-3 pr-10"/></div>{category ? <button onClick={newProduct} className="flex items-center gap-2 rounded-xl bg-olive px-4 text-white"><Plus size={18}/><span>منتج</span></button> : <><button onClick={() => setCatForm({ ...emptyCategory, order: data.categories.length + 1 })} className="flex items-center gap-2 rounded-xl bg-olive px-4 text-white"><Plus size={18}/><span>قسم</span></button><button onClick={newProduct} disabled={!data.categories.length} className="flex items-center gap-2 rounded-xl border border-olive bg-white px-4 text-olive disabled:opacity-40"><Plus size={18}/><span>منتج</span></button></>}</div>

  {category ? <>
   <div className="mb-4 flex items-center justify-between rounded-2xl bg-white p-4 shadow-soft"><div className="flex items-center gap-3"><button onClick={() => setSelected(null)} aria-label="رجوع" className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100"><ArrowRight size={18}/></button><div><b>{category.name}</b><p className="text-xs text-slate-500">{counts[category.id] || 0} منتج • {category.is_active ? 'مفعل' : 'معطل'}</p></div></div><div className="flex gap-2"><button onClick={() => setCatForm({ id: category.id, name: category.name, image: category.image || '', order: category.order, is_active: category.is_active })} aria-label="تعديل القسم" className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100"><Pencil size={16}/></button><button onClick={() => deleteCategory(category)} aria-label="حذف القسم" className="grid h-9 w-9 place-items-center rounded-xl bg-red-50 text-red-600"><Trash2 size={16}/></button></div></div>
   {prods.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow-soft">لا توجد منتجات في هذا القسم</p>}
   <div className="grid gap-3 md:grid-cols-2">{prods.map(productCard)}</div>
  </> : <>
   {data.categories.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow-soft">لا توجد أقسام بعد. ابدأ بإضافة قسم.</p>}
   <div className="grid gap-3 md:grid-cols-2">{cats.map(c => <div key={c.id} className="flex gap-3 rounded-2xl bg-white p-4 shadow-soft">{c.image ? <img src={c.image} alt="" className="h-16 w-16 rounded-xl object-cover"/> : <div className="grid h-16 w-16 place-items-center rounded-xl bg-slate-100 text-slate-400"><Package size={20}/></div>}<div className="flex-1"><div className="flex items-start justify-between"><b>{c.name}</b><span className="text-xs text-slate-400">ترتيب {c.order}</span></div><p className="mt-1 text-sm text-slate-500">منتجات: {counts[c.id] || 0} • {c.is_active ? 'مفعل' : 'معطل'}</p><div className="mt-2 flex items-center gap-2"><button onClick={() => setSelected(c.id)} className="text-sm font-bold text-olive">إدارة المنتجات</button><button onClick={() => setCatForm({ id: c.id, name: c.name, image: c.image || '', order: c.order, is_active: c.is_active })} aria-label="تعديل" className="mr-auto grid h-8 w-8 place-items-center rounded-lg bg-slate-100"><Pencil size={14}/></button><button onClick={() => deleteCategory(c)} aria-label="حذف" className="grid h-8 w-8 place-items-center rounded-lg bg-red-50 text-red-600"><Trash2 size={14}/></button></div></div></div>)}</div>
   {q && <><h3 className="mb-3 mt-6 font-bold">المنتجات المطابقة</h3>{prods.length === 0 ? <p className="text-sm text-slate-500">لا توجد نتائج</p> : <div className="grid gap-3 md:grid-cols-2">{prods.map(productCard)}</div>}</>}
   {!q && uncategorized.length > 0 && <><h3 className="mb-3 mt-6 font-bold">منتجات بدون قسم</h3><div className="grid gap-3 md:grid-cols-2">{uncategorized.map(productCard)}</div></>}
  </>}

  {catForm && <Modal title={catForm.id ? 'تعديل القسم' : 'إضافة قسم'} onClose={() => setCatForm(null)}><form onSubmit={saveCategory} className="space-y-3"><Field label="اسم القسم *"><input required value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value })} className={input}/></Field><Field label="رابط الصورة"><input dir="ltr" type="url" value={catForm.image} onChange={e => setCatForm({ ...catForm, image: e.target.value })} placeholder="https://..." className={input}/></Field>{catForm.image && <img src={catForm.image} alt="" className="h-24 w-full rounded-xl object-cover"/>}<Field label="الترتيب"><input type="number" value={catForm.order} onChange={e => setCatForm({ ...catForm, order: Number(e.target.value) })} className={input}/></Field><Toggle label="القسم مفعل" checked={catForm.is_active} onChange={v => setCatForm({ ...catForm, is_active: v })}/><button disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-olive font-bold text-white disabled:opacity-60">{busy && <Loader2 className="animate-spin" size={18}/>}حفظ</button></form></Modal>}

  {prodForm && <Modal title={prodForm.id ? 'تعديل المنتج' : 'إضافة منتج'} onClose={() => setProdForm(null)}><form onSubmit={saveProduct} className="space-y-3"><Field label="اسم المنتج *"><input required value={prodForm.name} onChange={e => setProdForm({ ...prodForm, name: e.target.value })} className={input}/></Field><Field label="السعر (₪) *"><input required type="number" min="0" step="0.01" value={prodForm.price} onChange={e => setProdForm({ ...prodForm, price: e.target.value })} className={input}/></Field><Field label="القسم"><select required value={prodForm.category_id} onChange={e => setProdForm({ ...prodForm, category_id: e.target.value })} className={input}><option value="" disabled>اختر القسم</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="الوصف"><textarea rows={3} value={prodForm.description} onChange={e => setProdForm({ ...prodForm, description: e.target.value })} className="w-full resize-none rounded-xl border border-black/10 p-3"/></Field><Field label="رابط الصورة"><input dir="ltr" type="url" value={prodForm.image} onChange={e => setProdForm({ ...prodForm, image: e.target.value })} placeholder="https://..." className={input}/></Field>{prodForm.image && <img src={prodForm.image} alt="" className="h-28 w-full rounded-xl object-cover"/>}<Toggle label="المنتج متوفر" checked={prodForm.is_available} onChange={v => setProdForm({ ...prodForm, is_available: v })}/><button disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-olive font-bold text-white disabled:opacity-60">{busy && <Loader2 className="animate-spin" size={18}/>}حفظ</button></form></Modal>}
 </>;
}

function SettingsForm({ data, setData, flash, handle }: SectionProps) {
 const [form, setForm] = useState({ ...data.settings, admin_password: '', confirm: '' });
 const [busy, setBusy] = useState(false);
 const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));
 const save = async (e: React.FormEvent) => {
  e.preventDefault();
  if (form.admin_password && form.admin_password !== form.confirm) { flash('كلمتا المرور غير متطابقتين', true); return; }
  setBusy(true);
  try {
   const { confirm: _c, ...body } = form;
   await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(body) });
   const settings: StoreSettings = { store_lat: Number(form.store_lat), store_lng: Number(form.store_lng), delivery_radius_km: Number(form.delivery_radius_km), min_order: Number(form.min_order), jawwal_pay_number: form.jawwal_pay_number };
   setData(x => x && { ...x, settings, passwordFromDb: x.passwordFromDb || Boolean(form.admin_password) });
   setForm(f => ({ ...f, admin_password: '', confirm: '' }));
   flash(form.admin_password ? 'تم حفظ الإعدادات وتغيير كلمة المرور' : 'تم حفظ الإعدادات');
  } catch (err) { handle(err); } finally { setBusy(false); }
 };
 return <form onSubmit={save} className="max-w-xl space-y-5">
  <div className="rounded-2xl bg-white p-5 shadow-soft"><h2 className="mb-5 text-lg font-bold">إعدادات المتجر</h2><div className="space-y-4">
   <Field label="رقم جوال باي"><input dir="ltr" required value={form.jawwal_pay_number} onChange={e => set('jawwal_pay_number', e.target.value)} className="h-12 w-full rounded-xl border px-4 text-right"/></Field>
   <div className="grid grid-cols-2 gap-3"><Field label="نصف قطر التوصيل (كم)"><input type="number" min="0" step="0.1" required value={form.delivery_radius_km} onChange={e => set('delivery_radius_km', e.target.value)} className="h-12 w-full rounded-xl border px-4"/></Field><Field label="الحد الأدنى للطلب (₪)"><input type="number" min="0" step="0.5" required value={form.min_order} onChange={e => set('min_order', e.target.value)} className="h-12 w-full rounded-xl border px-4"/></Field></div>
   <div className="grid grid-cols-2 gap-3"><Field label="خط عرض المتجر"><input dir="ltr" type="number" step="any" required value={form.store_lat} onChange={e => set('store_lat', e.target.value)} className="h-12 w-full rounded-xl border px-4"/></Field><Field label="خط طول المتجر"><input dir="ltr" type="number" step="any" required value={form.store_lng} onChange={e => set('store_lng', e.target.value)} className="h-12 w-full rounded-xl border px-4"/></Field></div>
   <button type="button" onClick={() => navigator.geolocation?.getCurrentPosition(p => setForm(f => ({ ...f, store_lat: p.coords.latitude, store_lng: p.coords.longitude })), () => flash('تعذر تحديد الموقع', true))} className="flex items-center gap-2 text-sm text-olive"><MapPin size={16}/>استخدام موقعي الحالي كموقع للمتجر</button>
  </div></div>
  <div className="rounded-2xl bg-white p-5 shadow-soft"><h2 className="mb-1 text-lg font-bold">كلمة مرور لوحة التحكم</h2><p className="mb-4 text-sm text-slate-500">{data.passwordFromDb ? 'كلمة المرور الحالية محفوظة في قاعدة البيانات.' : 'تُستخدم حالياً كلمة المرور من متغير البيئة أو الافتراضية.'} اترك الحقلين فارغين لعدم التغيير.</p>{!data.hasAdminPasswordColumn && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">لحفظ كلمة المرور في قاعدة البيانات نفّذ ملف supabase/schema.sql في Supabase أولاً.</p>}<div className="grid gap-3 sm:grid-cols-2"><Field label="كلمة مرور جديدة"><input type="password" minLength={6} autoComplete="new-password" value={form.admin_password} onChange={e => set('admin_password', e.target.value)} className="h-12 w-full rounded-xl border px-4"/></Field><Field label="تأكيد كلمة المرور"><input type="password" autoComplete="new-password" value={form.confirm} onChange={e => set('confirm', e.target.value)} className="h-12 w-full rounded-xl border px-4"/></Field></div></div>
  <button disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-olive font-bold text-white disabled:opacity-60">{busy && <Loader2 className="animate-spin" size={18}/>}حفظ الإعدادات</button>
 </form>;
}
