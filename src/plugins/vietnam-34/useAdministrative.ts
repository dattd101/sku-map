'use client';
import {useEffect,useRef,useState} from 'react';
import maplibregl from 'maplibre-gl';
import {VIEW,type MapEngine} from '../../core/useMapEngine';
export function useAdministrative({map,ready}:MapEngine,setExpanded:(v:boolean)=>void){
  const [provinceLayer,setProvinceLayer]=useState(true);
  const [selectedProvince,setSelectedProvince]=useState('');
  const [showWards,setShowWards]=useState(false);
  const wardCode=showWards?selectedProvince:'';
  const [adminList,setAdminList]=useState<{code:string;name:string;bounds:maplibregl.LngLatBoundsLike}[]>([]);
  useEffect(()=>{fetch('/data/manifest.json').then(r=>r.json()).then(setAdminList).catch(()=>{});},[]);
  useEffect(()=>{const m=map.current;if(!m||!ready)return;
      m.addSource('admin-provinces',{type:'geojson',data:'/data/provinces.geojson',attribution:'<a href="https://github.com/thanglequoc/vietnamese-provinces-database" target="_blank" rel="noopener noreferrer">Địa giới giản lược: vietnamese-provinces-database</a>'});
      m.addLayer({id:'admin-province-line',type:'line',source:'admin-provinces',paint:{'line-color':'#8b5cf6','line-width':2}});
      m.addLayer({id:'admin-province-label',type:'symbol',source:'admin-provinces',maxzoom:10,layout:{'text-field':['get','name'],'text-size':12,'text-font':['Noto Sans Regular']},paint:{'text-color':'#553399','text-halo-color':'#ffffff','text-halo-width':2}});
return ()=>{if(!map.current)return; for(const id of ['admin-ward-line','admin-province-label','admin-province-line'])if(m.getLayer(id))m.removeLayer(id);for(const id of ['admin-wards','admin-provinces'])if(m.getSource(id))m.removeSource(id);};},[ready,map]);
  useEffect(()=>{
    const m=map.current;if(!m||!ready)return;
    for(const id of ['admin-province-line','admin-province-label'])if(m.getLayer(id))m.setLayoutProperty(id,'visibility',provinceLayer?'visible':'none');
  },[ready,provinceLayer]);
  useEffect(()=>{
    const m=map.current;if(!m||!ready)return;
    if(m.getLayer('admin-ward-line'))m.removeLayer('admin-ward-line');
    if(m.getSource('admin-wards'))m.removeSource('admin-wards');
    if(!wardCode)return;
    m.addSource('admin-wards',{type:'geojson',data:`/data/${wardCode}.geojson`});
    m.addLayer({id:'admin-ward-line',type:'line',source:'admin-wards',minzoom:8,paint:{'line-color':'#0d9488','line-width':1.5}},m.getLayer('route-outline')?'route-outline':undefined);
  },[ready,wardCode]);
  function go(code: string) {
    const m = map.current;
    if (!m || !ready) return;
    const province = adminList.find(p => p.code === code);
    if (code && !province) return;
    setSelectedProvince(code);
    if (!code) setShowWards(false);
    const mobile = window.matchMedia('(max-width:767px), (max-height:500px) and (pointer:coarse)').matches;
    if (mobile) setExpanded(false);
    requestAnimationFrame(() => {
      if (map.current !== m) return;
      m.resize();
      m.fitBounds(province ? province.bounds : VIEW, {
        padding: mobile ? 24 : {top:30,right:30,bottom:30,left:Math.min(340, Math.round(m.getContainer().clientWidth * 0.4))},
        duration: 700,
        maxZoom: 13
      });
    });
  }

return {provinceLayer,setProvinceLayer,selectedProvince,showWards,setShowWards,adminList,go};
}
