'use client';
import {useEffect,useRef,useState} from 'react';
import type {Point} from '../routing/routing';
type Place = {point:Point; name:string; address:string};
type Feature = {geometry?:{coordinates?:number[]};properties?:Record<string,unknown>};
export default function DestinationSearch({origin,onSelect}:{origin:Point|null;onSelect:(p:Point,label:string)=>void}) {
 const [local,setLocal]=useState<Place[]>([]);
 useEffect(()=>{fetch('/data/index.json').then(r=>r.json()).then(setLocal).catch(()=>{});},[]);
 const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 const [query,setQuery]=useState('');
 const [items,setItems]=useState<Place[]>([]);
 const [status,setStatus]=useState('');
 const [selected,setSelected]=useState(false);
 const [retry,setRetry]=useState(0);
 const cache=useRef(new Map<string,Place[]>());
 const localItems=selected||query.trim().length<2?[]:local.filter(p=>normalize(p.name+' '+p.address).includes(normalize(query.trim()))).slice(0,8);
 const shown=[...localItems,...items].slice(0,12);
 const lat=origin?.lat, lng=origin?.lng;
 useEffect(()=>{
  const q=query.trim();
  setItems([]);setStatus('');
  if(selected||q.length<3)return;
  const controller=new AbortController();
  const params=new URLSearchParams({q,limit:'8',bbox:'102,7,117,24'});
  if(lat!==undefined&&lng!==undefined){params.set('lat',String(lat));params.set('lon',String(lng));}
  const key=params.toString();
  const timer=window.setTimeout(async()=>{
   setStatus('Đang tìm địa điểm…');
   const saved=cache.current.get(key);
   if(saved){setItems(saved);setStatus(saved.length?'':'Không tìm thấy địa điểm.');return;}
   const timeout=window.setTimeout(()=>controller.abort(),30000);
   try{
    const response=await fetch(`https://photon.komoot.io/api/?${key}`,{signal:controller.signal});
    if(!response.ok)throw new Error('Search failed');
    const data=await response.json() as {features?:Feature[]};
    const results:Place[]=[];
    for(const f of data.features??[]){
     const p=f.properties??{}; const coords=f.geometry?.coordinates;
     if(String(p.countrycode??'').toUpperCase()!=='VN'||!coords||!Number.isFinite(coords[0])||!Number.isFinite(coords[1]))continue;
     const street=[p.housenumber,p.street].filter(Boolean).join(' ');
     const name=String(p.name||street||p.city||p.state||'Địa điểm');
     const address=Array.from(new Set([street,p.district,p.city,p.county,p.state].filter(v=>typeof v==='string'&&v&&v!==name))).join(', ');
     results.push({point:{lng:coords[0],lat:coords[1]},name,address});
    }
    if(controller.signal.aborted)return;
    if(cache.current.size>=50)cache.current.clear();
    cache.current.set(key,results);setItems(results);setStatus(results.length?'':'Không tìm thấy địa điểm tại Việt Nam.');
   }catch{if(!controller.signal.aborted)setStatus('Không tìm được địa điểm. Hãy thử lại hoặc chọn trên bản đồ.');}
   finally{window.clearTimeout(timeout);if(controller.signal.aborted&&!disposed)setStatus('Hết thời gian tìm kiếm. Hãy thử lại.');}
  },650);
  let disposed=false;
  return()=>{disposed=true;window.clearTimeout(timer);controller.abort();};
 },[query,selected,lat,lng,retry]);
 return <div className="destination-search">
  <label htmlFor="destination-query">2. Nhập tên hoặc địa chỉ</label>
  <div className="destination-input"><input id="destination-query" type="search" autoComplete="off" placeholder="Nhập địa chỉ, tên địa điểm…" value={query} onChange={e=>{setSelected(false);setQuery(e.target.value);setItems([]);}}/><button type="button" aria-label="Xóa từ khóa" onClick={()=>{setQuery('');setSelected(false);setItems([]);}}>×</button></div>
  {status&&<small role="status">{status}</small>}
  {status && !status.startsWith('Đang') && query.trim().length>=3 && <button type="button" onClick={()=>setRetry(v=>v+1)}>Thử tìm lại</button>}
  {shown.length>0&&<ul className="destination-results">{shown.map((item,i)=><li key={`${item.point.lng}-${item.point.lat}-${i}`}><button type="button" onClick={()=>{setSelected(true);setQuery(item.name);setItems([]);setStatus('');onSelect(item.point,[item.name,item.address].filter(Boolean).join(', '));}}><strong>{item.name}</strong>{item.address&&<small>{item.address}</small>}</button></li>)}</ul>}
 </div>;
}
