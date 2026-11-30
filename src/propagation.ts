// Equinox classroom scenario, receiver in Madrid. Great-circle path and midpoint.
export function pathFromMadrid(lat:number,lon:number){
 const rad=Math.PI/180, origin=40.42*rad, target=lat*rad, delta=(lon+3.70)*rad;
 const angle=Math.acos(Math.min(1,Math.sin(origin)*Math.sin(target)+Math.cos(origin)*Math.cos(target)*Math.cos(delta)));
 const x=Math.cos(target)*Math.cos(delta), y=Math.cos(target)*Math.sin(delta);
 const midpointLat=Math.atan2(Math.sin(origin)+Math.sin(target),Math.hypot(Math.cos(origin)+x,y));
 const midpointLon=-3.70+Math.atan2(y,Math.cos(origin)+x)/rad;
 return {km:Math.round(6371*angle),midpointLat,midpointLon};
}
export function pathGain(path:ReturnType<typeof pathFromMadrid>,hour:number,time=0,regional=false,regionalDepth=12){
 const solarAngle=(hour+path.midpointLon/15-12)*Math.PI/12;
 const sun=Math.cos(path.midpointLat)*Math.cos(solarAngle);
 const daylight=Math.max(0,Math.min(1,(sun+.12)/.65));
 const longPath=Math.max(0,Math.min(1,(path.km-500)/900));
 const loss=16*((1-longPath)*(1-daylight)+longPath*daylight);
 // Nearby path midpoints experience similar slow changes in ionospheric loss.
 const phase=path.midpointLon*.27+path.midpointLat*11;
 const swing=regional?(.65*Math.sin(time*2*Math.PI/340+phase)+.35*Math.sin(time*2*Math.PI/510-phase)):0;
 // Even a fully open path cannot deliver more than the unattenuated signal.
 return 10**(-Math.max(0,loss-regionalDepth*swing)/20);
}
// Magnitude of two CW rays with a time-varying relative phase.
export function multipath(time:number,path:number,depth:number){
 const echo=.94*depth/100;
 const phase=time*(1.3+path*.12)+path+1.4*Math.sin(time*.37+path);
 return Math.hypot(1+echo*Math.cos(phase),echo*Math.sin(phase))/(1+echo);
}

// Fast fading from scattered rays, with a different envelope for each signal.
export function flutterGain(time:number,signal:number,depth:number){
 if(!depth)return 1;
 const phase=signal*2.4;
 const fast=Math.sin(time*(25+3*Math.sin(phase))+phase);
 const slow=Math.sin(time*17.3+phase*2);
 const lossDb=depth*(.5+.32*fast+.18*slow);
 return 10**(-lossDb/20);
}
