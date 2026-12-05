'use client';
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export default function InstallPWA() {
 const [prompt,setPrompt]=useState<PromptEvent|null>(null);
 useEffect(()=>{navigator.serviceWorker?.register('/sw.js');const h=(e:Event)=>{e.preventDefault();setPrompt(e as PromptEvent)};window.addEventListener('beforeinstallprompt',h);return()=>window.removeEventListener('beforeinstallprompt',h)},[]);
 if(!prompt)return null;
 return <button onClick={async()=>{await prompt.prompt();await prompt.userChoice;setPrompt(null)}} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm text-ink shadow-soft"><Download size={17}/>تثبيت التطبيق</button>
}
