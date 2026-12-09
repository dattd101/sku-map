'use client';
import {useEffect,useRef,useState} from 'react';
import maplibregl from 'maplibre-gl';
import {getRoute,type Point,type Vehicle,type RouteResult} from '../lib/routing';
import {bearing,meters,progress} from '../lib/navigation';

type Props={map:maplibregl.Map; destination:Point; label:string; vehicle:Vehicle; onStop:()=>void; onRoute:(r:RouteResult,p:Point)=>void};
const fmt=(m:number)=>m>=1000?`${(m/1000).toFixed(1)} km`:`${Math.round(m/10)*10} m`;
export default function NavigationPanel({map,destination,label,vehicle,onStop,onRoute}:Props){
 const [status,setStatus]=useState('Đang chờ GPS chính xác…');
 const [info,setInfo]=useState<ReturnType<typeof progress>|null>(null);
 const [speed,setSpeed]=useState<number|null>(null),[accuracy,setAccuracy]=useState<number|null>(null);
 const [voice,setVoice]=useState(false),[follow,setFollow]=useState(true),[arrived,setArrived]=useState(false);
 const voiceRef=useRef(false),followRef=useRef(true),routeCallback=useRef(onRoute);
 routeCallback.current=onRoute;
 const speak=(s:string)=>{if(voiceRef.current&&'speechSynthesis' in window){window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='vi-VN';window.speechSynthesis.speak(u);}};
 useEffect(()=>{
  let active=true,watch:number|undefined,controller:AbortController|null=null,timer:number|undefined;
  let route:RouteResult|null=null,last:Point|null=null,lastTime=0,lastFix=0,lastRequest=0,along=0,offCount=0,arrivalCount=0,spoken='',heading=0,done=false;
  let marker:maplibregl.Marker|null=null;
  const el=document.createElement('div');el.className='nav-marker';const arrow=document.createElement('div');arrow.className='nav-arrow';el.appendChild(arrow);
  const stopWatch=()=>{if(watch!==undefined){navigator.geolocation.clearWatch(watch);watch=undefined;}};
  const recalc=async(p:Point)=>{
   if(controller||!active||done)return;
   lastRequest=Date.now();const c=new AbortController();controller=c;setStatus(route?'Đang tính lại đường…':'Đang tìm đường từ GPS…');
   timer=window.setTimeout(()=>c.abort(),25000);
   try{const r=await getRoute(p,destination,vehicle,c.signal);if(!active||done)return;route=r;along=0;offCount=0;spoken='';routeCallback.current(r,p);setInfo(progress(r,last||p));setStatus('Đang dẫn đường');}
   catch(e){if(active&&!done)setStatus('Không tìm được đường. Sẽ thử lại khi có GPS và mạng.');}
   finally{window.clearTimeout(timer);controller=null;}
  };
  const fix=(pos:GeolocationPosition)=>{
   if(!active||done)return;
   const {latitude:lat,longitude:lng,accuracy:acc,speed:rawSpeed,heading:rawHeading}=pos.coords,p={lat,lng};
   setAccuracy(acc);lastFix=Date.now();
   if(acc>65){setStatus('GPS chưa chính xác, đang chờ tín hiệu tốt hơn…');return;}
   const dt=(pos.timestamp-lastTime)/1000,delta=last?meters(last,p):0;
   setSpeed(rawSpeed!==null?Math.max(0,rawSpeed*3.6):last&&dt>0&&dt<15&&delta>Math.max(5,acc/2)?delta/dt*3.6:null);
   if(rawHeading!==null&&Number.isFinite(rawHeading))heading=rawHeading;else if(last&&delta>Math.max(5,acc/2))heading=bearing(last,p);
   last=p;lastTime=pos.timestamp;arrow.style.transform=`rotate(${heading}deg)`;
   if(!marker)marker=new maplibregl.Marker({element:el}).setLngLat([lng,lat]).addTo(map);else marker.setLngLat([lng,lat]);
   if(followRef.current)map.easeTo({center:[lng,lat],zoom:Math.max(16,map.getZoom()),duration:350});
   if(!route){if(Date.now()-lastRequest>15000)void recalc(p);return;}
   const pr=progress(route,p,along);along=pr.along;setInfo(pr);
   if(meters(p,destination)<Math.max(20,Math.min(acc,35))&&pr.remaining<60&&acc<=35)arrivalCount++;else arrivalCount=0;
   if(arrivalCount>=2){done=true;stopWatch();controller?.abort();setArrived(true);setStatus('Đã đến điểm đích');speak('Bạn đã đến điểm đích');return;}
   if(pr.off>Math.max(45,acc*1.5))offCount++;else offCount=0;
   if(offCount>=3){setStatus('Có thể đã lệch tuyến đường');if(Date.now()-lastRequest>15000)void recalc(p);return;}
   if(!controller)setStatus('Đang dẫn đường');
   const stage=pr.stepDistance<=40?'now':pr.stepDistance<=250?'soon':'';
   const key=`${pr.next}-${stage}`;
   if(stage&&key!==spoken&&voiceRef.current){spoken=key;speak(`${stage==='soon'?'Sau '+fmt(pr.stepDistance)+', ':''}${pr.instruction}`);}
  };
  if(!window.isSecureContext||!navigator.geolocation){setStatus('Cần HTTPS và trình duyệt hỗ trợ GPS.');return;}
  watch=navigator.geolocation.watchPosition(fix,e=>{if(active)setStatus(e.code===1?'Quyền GPS bị từ chối. Hãy cấp quyền và bắt đầu lại.':'Mất tín hiệu GPS. Đang chờ vị trí…');},{enableHighAccuracy:true,maximumAge:0,timeout:20000});
  const stale=window.setInterval(()=>{if(active&&!done&&lastFix&&Date.now()-lastFix>20000)setStatus('GPS không cập nhật. Kiểm tra tín hiệu và giữ màn hình mở.');},5000);
  const drag=()=>{followRef.current=false;setFollow(false);};map.on('dragstart',drag);
  return()=>{active=false;stopWatch();controller?.abort();window.clearTimeout(timer);window.clearInterval(stale);map.off('dragstart',drag);marker?.remove();if('speechSynthesis' in window)window.speechSynthesis.cancel();};
 },[map,destination,vehicle]);
 return <section className="nav-panel" aria-label="Dẫn đường GPS">
  <div className="nav-instruction"><strong>{arrived?'Đã đến đích':info?fmt(info.stepDistance):'Dẫn đường GPS'}</strong><span>{arrived?label:info?.instruction||'Đang xác định tuyến đường'}</span></div>
  <div className="nav-body"><small role="status">{status}</small><small>{label} · GPS {accuracy===null?'—':`±${Math.round(accuracy)} m`}</small>
  <div className="nav-stats"><div><b>{arrived?'0':info?fmt(info.remaining):'—'}</b><small>Còn lại</small></div><div><b>{arrived?'0':info?Math.ceil(info.seconds/60)+' phút':'—'}</b><small>{info&&!arrived?'Đến '+new Date(Date.now()+info.seconds*1000).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}):'Ước tính'}</small></div><div><b>{speed===null?'—':Math.round(speed)}</b><small>km/h</small></div></div>
  <div className="nav-actions"><button aria-pressed={voice} disabled={!('speechSynthesis' in window)} onClick={()=>{voiceRef.current=!voice;setVoice(!voice);if(!voice)speak('Đã bật hướng dẫn bằng giọng nói');else window.speechSynthesis.cancel();}}>Giọng nói {voice?'bật':'tắt'}</button><button aria-pressed={follow} onClick={()=>{followRef.current=!follow;setFollow(!follow);}}>Bám GPS {follow?'bật':'tắt'}</button><button className="nav-stop" onClick={onStop}>Kết thúc</button></div>
  <small>Ước tính, không có giao thông trực tiếp. Tuân thủ biển báo; không thao tác khi lái xe.</small></div>
 </section>;
}
