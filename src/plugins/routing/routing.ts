import type {Point} from '../../core/types';
export type {Point} from '../../core/types';
export type Vehicle = 'motorcycle' | 'auto';
export type Maneuver = { instruction: string; begin: number; end: number; time: number };
export type RouteResult = { coordinates: [number, number][]; distance: number; duration: number; maneuvers: Maneuver[] };
export function decodePolyline(shape: string): [number, number][] {
  let i = 0, lat = 0, lng = 0;
  const points: [number, number][] = [];
  function read() {
    let value = 0, shift = 0, b: number;
    do {
      if (i >= shape.length || shift > 30) throw new Error('Dữ liệu tuyến đường không hợp lệ');
      b = shape.charCodeAt(i++) - 63;
      if (b < 0 || b > 63) throw new Error('Dữ liệu tuyến đường không hợp lệ');
      value |= (b & 31) << shift; shift += 5;
    } while (b >= 32);
    return value & 1 ? ~(value >> 1) : value >> 1;
  }
  while (i < shape.length) { lat += read(); lng += read(); points.push([lng / 1e6, lat / 1e6]); }
  return points;
}
export async function getRoute(a: Point, b: Point, vehicle: Vehicle, signal: AbortSignal): Promise<RouteResult> {
  const request = { locations: [a,b].map(p => ({lat:p.lat,lon:p.lng})), costing:vehicle, units:'kilometers', language:'vi-VN', shape_format:'polyline6' };
  const url = new URL('https://valhalla1.openstreetmap.de/route');
  url.searchParams.set('json', JSON.stringify(request));
  const response = await fetch(url, {signal, headers:{'X-Client-Id':'sku-map-nine.vercel.app'}});
  if (!response.ok) throw new Error(`Không tìm được đường (HTTP ${response.status}). Hãy thử điểm khác hoặc thử lại sau.`);
  const data = await response.json();
  const trip = data.trip;
  if (!trip?.legs?.length || !Number.isFinite(trip.summary?.length) || !Number.isFinite(trip.summary?.time)) throw new Error('Không có tuyến đường phù hợp.');
  const coordinates: [number, number][] = trip.legs.flatMap((leg: {shape:string}) => decodePolyline(leg.shape));
  if (coordinates.length < 2) throw new Error('Tuyến đường quá ngắn hoặc không hợp lệ.');
  const maneuvers: Maneuver[] = (trip.legs[0].maneuvers ?? []).map((m: {instruction:string;begin_shape_index:number;end_shape_index:number;time:number}) => ({instruction:m.instruction,begin:m.begin_shape_index,end:m.end_shape_index,time:m.time}));
  return {coordinates, distance:trip.summary.length, duration:trip.summary.time, maneuvers};
}
