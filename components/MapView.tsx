
'use client';

import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';

const VIEW: maplibregl.LngLatBoundsLike = [
  [102, 7],
  [117, 24]
];

const CITIES = [
  { name: 'Toàn Việt Nam', lng: 108, lat: 16, zoom: 5 },
  { name: 'Hà Nội', lng: 105.8342, lat: 21.0278, zoom: 13 },
  { name: 'Đà Nẵng', lng: 108.2022, lat: 16.0544, zoom: 13 },
  { name: 'TP. Hồ Chí Minh', lng: 106.7009, lat: 10.7769, zoom: 13 },
  { name: 'Cần Thơ', lng: 105.7469, lat: 10.0452, zoom: 13 },
  { name: 'Huế', lng: 107.5909, lat: 16.4637, zoom: 13 }
];

export default function MapView() {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [point, setPoint] = useState<{
    lng: number;
    lat: number;
  } | null>(null);

  const [zoom, setZoom] = useState(5);
  const [copied, setCopied] = useState(false);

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

      setPoint(p);
      setCopied(false);

      marker.current?.remove();

      marker.current = new maplibregl.Marker({
        color: '#2563eb'
      })
        .setLngLat([p.lng, p.lat])
        .addTo(m);
    });

    // Dọn dẹp khi component bị hủy
    return () => {
      marker.current?.remove();
      marker.current = null;
      m.remove();
      map.current = null;
    };
  }, []);

  // Di chuyển đến thành phố
  function go(i: number) {
    const m = map.current;

    if (!m || !ready) return;

    if (i === 0) {
      m.fitBounds(VIEW, {
        padding: 30,
        duration: 700
      });

      return;
    }

    const c = CITIES[i];

    if (!c) return;

    m.flyTo({
      center: [c.lng, c.lat],
      zoom: c.zoom,
      bearing: 0,
      pitch: 0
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
    <main className="shell">
      <div
        ref={container}
        className="map"
        aria-label="Bản đồ vector Việt Nam"
      />

      <section className="panel">
        <h1>Bản đồ Việt Nam</h1>

        <p>Vector 2D · OpenStreetMap</p>

        <label htmlFor="city">
          Di chuyển nhanh
        </label>

        <select
          id="city"
          defaultValue="0"
          disabled={!ready}
          onChange={(e) => go(Number(e.target.value))}
        >
          {CITIES.map((c, i) => (
            <option key={c.name} value={i}>
              {c.name}
            </option>
          ))}
        </select>

        <button
          disabled={!ready}
          onClick={() => go(0)}
        >
          Về toàn cảnh
        </button>

        <small>
          Zoom: {zoom.toFixed(1)} · Chạm bản đồ để lấy tọa độ
        </small>

        {point && (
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
      </section>
    </main>
  );
}
