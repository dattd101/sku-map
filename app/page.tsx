'use client';
import dynamic from 'next/dynamic';
const MapView = dynamic(() => import('../src/ui/MapWorkspace'), {ssr:false, loading:()=> <div className="loading">Đang khởi tạo bản đồ…</div>});
export default function Page(){return <MapView/>;}
