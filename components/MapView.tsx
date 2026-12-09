
'use client';

import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import NavigationPanel from './NavigationPanel';
import DestinationSearch from './DestinationSearch';
import { getRoute, type Point, type Vehicle, type RouteResult } from '../lib/routing';

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';

const VIEW: maplibregl.LngLatBoundsLike = [
  [102, 7],
  [117, 24]
];


export default function MapView() {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);

  const [provinceLayer,setProvinceLayer]=useState(true);
  const [selectedProvince,setSelectedProvince]=useState('');
  const [showWards,setShowWards]=useState(false);
  const wardCode=showWards?selectedProvince:'';
  const [adminList,setAdminList]=useState<{code:string;name:string;bounds:maplibregl.LngLatBoundsLike}[]>([]);
  useEffect(()=>{fetch('/data/manifest.json').then(r=>r.json()).then(setAdminList).catch(()=>{});},[]);
  const [navigating,setNavigating]=useState(false);
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<'point' | 'route'>('point');
  const [vehicle, setVehicle] = useState<Vehicle>('motorcycle');
  const [a, setA] = useState<Point | null>(null);
  const [b, setB] = useState<Point | null>(null);
  const [bLabel, setBLabel] = useState('');
  const [searchVersion, setSearchVersion] = useState(0);
  const [target, setTarget] = useState<'a' | 'b' | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const request = useRef<AbortController | null>(null);
  const gpsVersion = useRef(0);
  const routeMarkers = useRef<maplibregl.Marker[]>([]);
  const clickHandler = useRef<(p: Point) => void>(() => {});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [point, setPoint] = useState<{
    lng: number;
    lat: number;
  } | null>(null);

  const [zoom, setZoom] = useState(5);
  const [copied, setCopied] = useState(false);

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
    m.addLayer({id:'admin-ward-line',type:'line',source:'admin-wards',minzoom:8,paint:{'line-color':'#0d9488','line-width':1.5}},'route-outline');
  },[ready,wardCode]);
  useEffect(() => {
    if (!container.current) return;

    let m: maplibregl.Map;

    try {
      m = new maplibregl.Map({
        container: container.current,
        style: STYLE,
        center: [108, 16],
        zoom: 5,
        minZoom: 3,
        maxZoom: 20,
        pitch: 0,
        maxPitch: 0,
        bearing: 0,
        dragRotate: false,
        pitchWithRotate: false,
        renderWorldCopies: false,
        maxBounds: [
          [98, 2],
          [123, 29]
        ]
      });
    } catch {
      setError(
        'Không thể khởi tạo WebGL. Hãy kiểm tra trình duyệt và tăng tốc phần cứng.'
      );
      return;
    }

    map.current = m;

    // Cố định góc nhìn 2D
    m.touchZoomRotate.disableRotation();
    m.touchPitch.disable();

    // Nút phóng to, thu nhỏ
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    // Định vị GPS
    m.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: false }), 'top-right');

    // Thước đo khoảng cách
    m.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    // Khi bản đồ tải thành công
    m.on('load', () => {
      m.addSource('admin-provinces',{type:'geojson',data:'/data/provinces.geojson',attribution:'<a href="https://github.com/thanglequoc/vietnamese-provinces-database" target="_blank" rel="noopener noreferrer">Địa giới giản lược: vietnamese-provinces-database</a>'});
      m.addLayer({id:'admin-province-line',type:'line',source:'admin-provinces',paint:{'line-color':'#8b5cf6','line-width':2}});
      m.addLayer({id:'admin-province-label',type:'symbol',source:'admin-provinces',maxzoom:10,layout:{'text-field':['get','name'],'text-size':12,'text-font':['Noto Sans Regular']},paint:{'text-color':'#553399','text-halo-color':'#ffffff','text-halo-width':2}});
      m.addSource('route', {type:'geojson', data:{type:'FeatureCollection',features:[]}});
      m.addLayer({id:'route-outline',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':9}});
      m.addLayer({id:'route-line',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#2563eb','line-width':6}});
      setReady(true);
      setError('');

      m.fitBounds(VIEW, {
        padding: 30,
        duration: 0
      });

      setZoom(m.getZoom());
    });

    // Xử lý lỗi tải dữ liệu
    m.on('error', () => {
      setError(
        'Một phần dữ liệu bản đồ không tải được. Kiểm tra kết nối mạng.'
      );
    });

    // Cập nhật mức zoom
    m.on('zoom', () => {
      setZoom(m.getZoom());
    });

    // Click bản đồ để lấy tọa độ
    m.on('click', (e) => {
      const p = {
        lng: e.lngLat.lng,
        lat: e.lngLat.lat
      };

      clickHandler.current(p);
    });

    // Dọn dẹp khi component bị hủy
    return () => {
      request.current?.abort();
      gpsVersion.current++;
      routeMarkers.current.forEach(item => item.remove());
      routeMarkers.current = [];
      marker.current?.remove();
      marker.current = null;
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const observer = new ResizeObserver(() => map.current?.resize());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function invalidateRoute() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setRoute(null);
    setRouteError('');
    const source = map.current?.getSource('route') as maplibregl.GeoJSONSource | undefined;
    source?.setData({type:'FeatureCollection',features:[]});
  }

  function cancelGps() { gpsVersion.current++; setGpsBusy(false); }

  useEffect(() => {
    clickHandler.current = (p) => {
      if (navigating) return;
      if (mode === 'route') {
        if (!target) return;
        if (target === 'a') { setGpsError(''); cancelGps(); invalidateRoute(); setA(p); }
        else { invalidateRoute(); setB(p); setBLabel(''); setSearchVersion(v=>v+1); }
        setTarget(null); setExpanded(true);
      } else {
        const m = map.current;
        if (!m) return;
        setPoint(p); setCopied(false);
        marker.current?.remove();
        marker.current = new maplibregl.Marker({color:'#2563eb'}).setLngLat([p.lng,p.lat]).addTo(m);
      }
    };
  }, [mode, target, navigating]);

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

  function changeMode(next: 'point' | 'route') {
    cancelGps(); invalidateRoute(); clearPoint(); setMode(next); setA(null); setB(null); setBLabel(''); setSearchVersion(v=>v+1); setTarget(null);
  }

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

  return (
    <main className={`shell ${expanded ? 'sheet-open' : 'sheet-closed'}`}>
      <div
        ref={container}
        className="map"
        aria-label="Bản đồ vector Việt Nam"
      />

      {navigating && b && map.current && <NavigationPanel map={map.current} destination={b} label={bLabel||`${b.lat.toFixed(5)}, ${b.lng.toFixed(5)}`} vehicle={vehicle} onStop={()=>{setNavigating(false);setExpanded(true);}} onRoute={(r,p)=>{setA(p);setRoute(r);const source=map.current?.getSource('route') as maplibregl.GeoJSONSource|undefined;source?.setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:r.coordinates}});}}/>}
      <section className="panel" hidden={navigating}>
        <div className="sheet-header">
          <h1>Bản đồ Việt Nam</h1>
          <button className="sheet-toggle" aria-expanded={expanded} aria-controls="panel-details" onClick={() => setExpanded(v => !v)}>{expanded ? 'Thu gọn ▾' : 'Mở rộng ▴'}</button>
        </div>
        <div className="mobile-actions">
          <button aria-pressed={mode === 'point'} onClick={() => { if(mode !== 'point') changeMode('point'); setExpanded(true); }}>Tọa độ</button>
          <button aria-pressed={mode === 'route'} onClick={() => { if(mode !== 'route') changeMode('route'); setExpanded(true); }}>Chỉ đường</button>
        </div>
        <small className="mobile-hint" aria-live="polite">{mode === 'route' ? route ? `${route.distance.toFixed(2)} km · ${Math.max(1,Math.round(route.duration/60))} phút` : target ? `Chạm bản đồ chọn điểm ${target.toUpperCase()}` : a && b ? 'Đã chọn A và B · Mở rộng để tìm đường' : 'Mở rộng để chọn điểm đến' : point ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}` : 'Chạm bản đồ để lấy tọa độ'}</small>
        <div className="mobile-nav-tools">
          {mode==='route' && <button onClick={()=>{setTarget('b');setExpanded(false);}}>Chọn điểm đích trên bản đồ</button>}
          <button className="primary" disabled={!ready||busy||gpsBusy} onClick={()=>{if(mode!=='route'){changeMode('route');setExpanded(true);return;}if(!b){setExpanded(true);return;}cancelGps();invalidateRoute();setTarget(null);setNavigating(true);}}>{mode!=='route'?'Dẫn đường GPS':b?'Bắt đầu dẫn đường GPS':'Chọn điểm đích để dẫn đường'}</button>
        </div>
        <div id="panel-details" className="panel-details">

        <p>Vector 2D · Hành chính 2025</p>
        <label htmlFor="province">Tỉnh / Thành phố</label>
        <select id="province" value={selectedProvince} disabled={!ready || !adminList.length} onChange={e=>go(e.target.value)}>
          <option value="">Toàn Việt Nam</option>
          {adminList.map(p=><option key={p.code} value={p.code}>{p.name}</option>)}
        </select>
        <label><input type="checkbox" checked={provinceLayer} onChange={e=>setProvinceLayer(e.target.checked)}/> Hiển thị địa giới tỉnh thành</label>
        <label><input type="checkbox" checked={showWards} disabled={!selectedProvince || !ready} onChange={e=>setShowWards(e.target.checked)}/> Hiển thị ranh giới xã, phường</label>
        <button disabled={!ready} onClick={()=>go('')}>Về toàn cảnh Việt Nam</button>

        <small>
          Zoom: {zoom.toFixed(1)} · {mode === 'point' ? 'Chạm bản đồ để lấy tọa độ' : 'Chạm bản đồ để chọn điểm'}
        </small>

        <div className="mode-switch">
          <button aria-pressed={mode === 'point'} onClick={() => changeMode('point')}>Tọa độ</button>
          <button aria-pressed={mode === 'route'} onClick={() => changeMode('route')}>Chỉ đường</button>
        </div>
        {mode === 'route' && <div className="route-panel">
          <div className="mode-switch">
            <button aria-pressed={vehicle === 'motorcycle'} onClick={() => {invalidateRoute();setVehicle('motorcycle');}}>Xe máy</button>
            <button aria-pressed={vehicle === 'auto'} onClick={() => {invalidateRoute();setVehicle('auto');}}>Ô tô</button>
          </div>
          <strong>Điểm A — Vị trí xuất phát</strong>
          <small>{a ? `${a.lat.toFixed(5)}, ${a.lng.toFixed(5)}` : 'Chưa có vị trí GPS'}</small>
          <button disabled={!ready || gpsBusy} onClick={useGps}>{gpsBusy ? 'Đang lấy GPS…' : 'GPS làm điểm A'}</button>
          {gpsError && <small role="alert" className="error">{gpsError}</small>}
          <button aria-pressed={target === 'a'} onClick={() => {setTarget('a');setExpanded(false);}}>Chọn A thủ công</button>
          <div className="destination-choice">
            <strong>Điểm B — Điểm đến</strong>
            <small aria-live="polite">{b ? `Đã chọn: ${bLabel || `${b.lat.toFixed(5)}, ${b.lng.toFixed(5)}`}` : 'Chọn một trong hai cách bên dưới.'}</small>
            <button aria-pressed={target === 'b'} onClick={() => {setTarget('b');setExpanded(false);}}>1. Chọn B trên bản đồ</button>
            <small className="destination-or">HOẶC</small>
            <DestinationSearch key={searchVersion} origin={a} onSelect={(p,label)=>{invalidateRoute();setB(p);setBLabel(label);setTarget(null);setExpanded(true);map.current?.flyTo({center:[p.lng,p.lat],zoom:15});}} />
            {b && <button onClick={()=>{invalidateRoute();setB(null);setBLabel('');setSearchVersion(v=>v+1);setTarget(null);}}>Xóa điểm B</button>}
          </div>
          <button disabled={!a || !b} onClick={() => {cancelGps();invalidateRoute();setA(b);setB(a);setBLabel('');setSearchVersion(v=>v+1);setTarget(null);}}>Đảo A ↔ B</button>
          <button className="primary" disabled={!ready || !a || !b || busy || gpsBusy} onClick={findRoute}>{busy ? 'Đang tìm đường…' : 'Tìm đường'}</button>
          <button className="primary" disabled={!ready || !b || busy || gpsBusy} onClick={()=>{cancelGps();invalidateRoute();setTarget(null);setNavigating(true);}}>Bắt đầu dẫn đường GPS</button>
          {route && <div className="route-summary" aria-live="polite"><strong>{route.distance.toFixed(2)} km · {Math.max(1,Math.round(route.duration/60))} phút</strong><small>Thời gian ước tính, không có giao thông trực tiếp.</small></div>}
          {routeError && <div role="alert" className="error">{routeError}</div>}
          <button onClick={() => {cancelGps();invalidateRoute();setA(null);setB(null);setBLabel('');setSearchVersion(v=>v+1);setTarget(null);}}>Xóa tuyến đường</button>
          <small>Định tuyến: Valhalla / OpenStreetMap · Dịch vụ thử nghiệm.</small>
        </div>}
        {mode === 'point' && point && (
          <div className="point">
            <strong>Vị trí đã chọn</strong>

            <span>
              Vĩ độ: {point.lat.toFixed(6)}
            </span>

            <span>
              Kinh độ: {point.lng.toFixed(6)}
            </span>

            <button onClick={copyCoordinates}>
              {copied ? 'Đã sao chép' : 'Sao chép tọa độ'}
            </button>

            <button onClick={clearPoint}>
              Xóa điểm
            </button>
          </div>
        )}

        {!ready && !error && (
          <small>Đang tải dữ liệu…</small>
        )}

        {error && (
          <div role="alert" className="error">
            {error}

            <button onClick={() => window.location.reload()}>
              Tải lại
            </button>
          </div>
        )}
      </div>
      </section>
    </main>
  );
}
