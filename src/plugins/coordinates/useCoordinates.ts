'use client';
import {useEffect,useRef,useState} from 'react';
import maplibregl from 'maplibre-gl';
import type {MapEngine} from '../../core/useMapEngine';
import type {Point} from '../../core/types';
export function useCoordinates({map}:MapEngine){
  const [point, setPoint] = useState<{
    lng: number;
    lat: number;
  } | null>(null);

  const [copied,setCopied]=useState(false);
 const marker=useRef<maplibregl.Marker|null>(null);
  // Sao chép tọa độ
  async function copyCoordinates() {
    if (!point) return;

    try {
      await navigator.clipboard.writeText(
        `${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`
      );

      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  // Xóa marker
  function clearPoint() {
    marker.current?.remove();
    marker.current = null;

    setPoint(null);
    setCopied(false);
  }

function selectPoint(p:Point){const m=map.current;if(!m)return;setPoint(p);setCopied(false);marker.current?.remove();marker.current=new maplibregl.Marker({color:'#2563eb'}).setLngLat([p.lng,p.lat]).addTo(m);}
useEffect(()=>()=>{marker.current?.remove();},[]);
return {point,copied,copyCoordinates,clearPoint,selectPoint};}
