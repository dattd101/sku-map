'use client';
import {useEffect,useRef,useState} from 'react';
import maplibregl from 'maplibre-gl';
import type {MapEngine} from '../../core/useMapEngine';
import {getRoute,type Point,type Vehicle,type RouteResult} from './routing';
export function useRouting({map,ready}:MapEngine,mode:'point'|'route',setExpanded:(v:boolean)=>void){
useEffect(()=>{const m=map.current;if(!m||!ready)return;
      m.addSource('route', {type:'geojson', data:{type:'FeatureCollection',features:[]}});
      m.addLayer({id:'route-outline',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':9}});
      m.addLayer({id:'route-line',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#2563eb','line-width':6}});
return ()=>{if(map.current!==m)return;for(const id of ['route-line','route-outline'])if(m.getLayer(id))m.removeLayer(id);if(m.getSource('route'))m.removeSource('route');};},[map,ready]);
useEffect(()=>()=>{request.current?.abort();request.current=null;},[]);
  const [vehicle, setVehicle] = useState<Vehicle>('motorcycle');
  const [a, setA] = useState<Point | null>(null);
  const [b, setB] = useState<Point | null>(null);
  const [bLabel, setBLabel] = useState('');
  const [searchVersion, setSearchVersion] = useState(0);
  const [target, setTarget] = useState<'a' | 'b' | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [routeError, setRouteError] = useState('');
const request=useRef<AbortController|null>(null);
const routeMarkers=useRef<maplibregl.Marker[]>([]);
  function invalidateRoute() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setRoute(null);
    setRouteError('');
    const source = map.current?.getSource('route') as maplibregl.GeoJSONSource | undefined;
    source?.setData({type:'FeatureCollection',features:[]});
  }

  useEffect(() => {
    routeMarkers.current.forEach(item => item.remove());
    routeMarkers.current = [];
    const m = map.current;
    if (!m || !ready || mode !== 'route') return;
    ([['A',a],['B',b]] as const).forEach(([label,p]) => {
      if (!p) return;
      const el = document.createElement('div');
      el.className = `route-marker route-marker-${label.toLowerCase()}`;
      el.textContent = label;
      routeMarkers.current.push(new maplibregl.Marker({element:el}).setLngLat([p.lng,p.lat]).addTo(m));
    });
    return () => { routeMarkers.current.forEach(item => item.remove()); routeMarkers.current = []; };
  }, [a,b,ready,mode]);

  async function findRoute() {
    if (!a || !b || !ready || busy) return;
    invalidateRoute();
    const controller = new AbortController();
    request.current = controller; setBusy(true);
    const timer = window.setTimeout(() => controller.abort(), 25000);
    try {
      const result = await getRoute(a,b,vehicle,controller.signal);
      if (request.current !== controller) return;
      const m = map.current;
      if (!m) return;
      const source = m.getSource('route') as maplibregl.GeoJSONSource | undefined;
      source?.setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:result.coordinates}});
      setRoute(result);
      setExpanded(false);
      const bounds = new maplibregl.LngLatBounds();
      result.coordinates.forEach(p => bounds.extend(p));
      bounds.extend([a.lng,a.lat]); bounds.extend([b.lng,b.lat]);
      requestAnimationFrame(() => { if (map.current === m) { m.resize(); m.fitBounds(bounds,{padding:55,maxZoom:16,duration:700}); } });
    } catch (err) {
      if (request.current === controller) setRouteError(controller.signal.aborted ? 'Hết thời gian chờ. Hãy thử lại.' : err instanceof Error ? err.message : 'Không kết nối được dịch vụ tìm đường.');
    } finally {
      window.clearTimeout(timer);
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }

return {vehicle,setVehicle,a,setA,b,setB,bLabel,setBLabel,searchVersion,setSearchVersion,target,setTarget,route,setRoute,busy,routeError,invalidateRoute,findRoute};}
