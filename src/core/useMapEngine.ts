'use client';
import {useEffect,useRef,useState} from 'react';
import maplibregl from 'maplibre-gl';
import type {Point} from './types';
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export const VIEW: maplibregl.LngLatBoundsLike = [
  [102, 7],
  [117, 24]
];


export function useMapEngine(){
 const container=useRef<HTMLDivElement>(null);
 const map=useRef<maplibregl.Map|null>(null);
 const clickHandler=useRef<(p:Point)=>void>(()=>{});
 const [ready,setReady]=useState(false),[error,setError]=useState(''),[zoom,setZoom]=useState(5);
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

    // Thước đo khoảng cách
    m.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    // Khi bản đồ tải thành công
    m.on('load', () => {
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
      m.remove();
      map.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const observer = new ResizeObserver(() => map.current?.resize());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

return {container,map,clickHandler,ready,error,zoom};
}
export type MapEngine=ReturnType<typeof useMapEngine>;
