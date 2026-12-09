'use client';
import {useEffect,useRef,useState} from 'react';
import maplibregl from 'maplibre-gl';
import type {MapEngine} from '../../core/useMapEngine';
import type {Point} from '../../core/types';
export function useGpsPlugin({map,ready}:MapEngine, invalidateRoute:()=>void,setA:(p:Point)=>void,setTarget:(p:null)=>void){
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState('');
const gpsVersion=useRef(0);
  function cancelGps() { gpsVersion.current++; setGpsBusy(false); }

  function useGps() {
    setGpsError('');
    if (!window.isSecureContext || !navigator.geolocation) { setGpsError('Cần HTTPS và trình duyệt hỗ trợ vị trí.'); return; }
    invalidateRoute(); setGpsBusy(true); setTarget(null);
    const version = ++gpsVersion.current;
    const success = (position: GeolocationPosition) => {
      if (version !== gpsVersion.current) return;
      const p = {lat:position.coords.latitude,lng:position.coords.longitude};
      invalidateRoute(); setGpsBusy(false); setGpsError(''); setA(p); setTarget(null);
      map.current?.flyTo({center:[p.lng,p.lat],zoom:15});
    };
    const locate = (precise: boolean) => navigator.geolocation.getCurrentPosition(success, err => {
      if (version !== gpsVersion.current) return;
      if (!precise && err.code !== 1) { locate(true); return; }
      setGpsBusy(false);
      setGpsError(err.code === 1 ? 'Quyền vị trí bị từ chối. Hãy bật quyền vị trí cho website và trình duyệt.' : err.code === 3 ? 'GPS hết thời gian chờ. Bật vị trí trên điện thoại rồi thử lại.' : 'Không xác định được vị trí. Kiểm tra GPS và kết nối mạng hoặc chọn A thủ công.');
    }, {enableHighAccuracy:precise,timeout:precise?25000:10000,maximumAge:precise?0:30000});
    locate(false);
  }

useEffect(()=>{const m=map.current;if(!m||!ready)return;const control=new maplibregl.GeolocateControl({positionOptions:{enableHighAccuracy:true},trackUserLocation:false});m.addControl(control,'top-right');return ()=>{if(map.current===m)m.removeControl(control);};},[map,ready]);
useEffect(()=>()=>{gpsVersion.current++;},[]);
return {gpsBusy,gpsError,setGpsError,cancelGps,useGps};}
