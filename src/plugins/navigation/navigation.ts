import type { Point, RouteResult } from '../routing/routing';
export const meters = (a: Point,b: Point) => {
  const r=Math.PI/180, dlat=(b.lat-a.lat)*r, dlng=(b.lng-a.lng)*r;
  const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlng/2)**2;
  return 12742000*Math.asin(Math.sqrt(Math.min(1,h)));
};
export function progress(route:RouteResult,p:Point,previous=0) {
  const c=route.coordinates, lengths=[0];
  let best=Infinity, along=0, score=Infinity;
  const xscale=111195*Math.cos(p.lat*Math.PI/180), yscale=111195;
  for(let i=1;i<c.length;i++) {
    const a={lng:c[i-1][0],lat:c[i-1][1]}, b={lng:c[i][0],lat:c[i][1]};
    const len=meters(a,b); lengths.push(lengths[i-1]+len);
    const x=(a.lng-p.lng)*xscale,y=(a.lat-p.lat)*yscale,dx=(b.lng-a.lng)*xscale,dy=(b.lat-a.lat)*yscale;
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
    const d=Math.hypot(x+t*dx,y+t*dy), pos=lengths[i-1]+t*len;
    const cost=d+Math.min(100,Math.abs(pos-previous)*0.025);
    if(cost<score){score=cost;best=d;along=pos;}
  }
  const total=lengths[lengths.length-1], remaining=Math.max(0,total-along);
  const next=route.maneuvers.findIndex((m,i)=>i>0&&(lengths[m.begin]??Infinity)>along+12);
  const maneuver=next>=0?route.maneuvers[next]:undefined;
  const stepDistance=maneuver?Math.max(0,(lengths[maneuver.begin]??total)-along):remaining;
  const seconds=route.duration*(remaining/(total||1));
  return {off:best,along,remaining:route.distance*1000*remaining/(total||1),seconds,stepDistance,instruction:maneuver?.instruction||'Tiếp tục đến điểm đích',next};
}
export function bearing(a:Point,b:Point){const r=Math.PI/180,d=(b.lng-a.lng)*r;return (Math.atan2(Math.sin(d)*Math.cos(b.lat*r),Math.cos(a.lat*r)*Math.sin(b.lat*r)-Math.sin(a.lat*r)*Math.cos(b.lat*r)*Math.cos(d))/r+360)%360;}
