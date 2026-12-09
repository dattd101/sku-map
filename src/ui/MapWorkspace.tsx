'use client';
import {useEffect,useRef,useState} from 'react';
import maplibregl from 'maplibre-gl';
import {useMapEngine} from '../core/useMapEngine';
import {useAdministrative,useCoordinates,useRouting,useGpsPlugin,NavigationPanel,DestinationSearch} from '../plugins/registry';
export default function MapWorkspace(){
 const engine=useMapEngine();const {container,map,ready,error,zoom,clickHandler}=engine;
 const [navigating,setNavigating]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const [mode,setMode]=useState<'point'|'route'>('point');
 const {provinceLayer,setProvinceLayer,selectedProvince,showWards,setShowWards,adminList,go}=useAdministrative(engine,setExpanded);
 const {point,copied,copyCoordinates,clearPoint,selectPoint}=useCoordinates(engine);
 const {vehicle,setVehicle,a,setA,b,setB,bLabel,setBLabel,searchVersion,setSearchVersion,target,setTarget,route,setRoute,busy,routeError,invalidateRoute,findRoute}=useRouting(engine,mode,setExpanded);
 const {gpsBusy,gpsError,setGpsError,cancelGps,useGps}=useGpsPlugin(engine,invalidateRoute,setA,setTarget);
  useEffect(() => {
    clickHandler.current = (p) => {
      if (navigating) return;
      if (mode === 'route') {
        if (!target) return;
        if (target === 'a') { setGpsError(''); cancelGps(); invalidateRoute(); setA(p); }
        else { invalidateRoute(); setB(p); setBLabel(''); setSearchVersion(v=>v+1); }
        setTarget(null); setExpanded(true);
      } else {
        selectPoint(p);
      }
    };
  }, [mode, target, navigating]);

  function changeMode(next: 'point' | 'route') {
    cancelGps(); invalidateRoute(); clearPoint(); setMode(next); setA(null); setB(null); setBLabel(''); setSearchVersion(v=>v+1); setTarget(null);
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
