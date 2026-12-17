import {act,create} from 'react-test-renderer';
import assert from 'node:assert/strict';
import LiveLocation from '../src/components/map/LiveLocation';
import {mapPlaces} from '../src/lib/erode-map';
import {useLiveLocation} from '../src/hooks/useLiveLocation';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
let success:any,error:any,hidden:any,watches=0;const cleared:number[]=[];
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{geolocation:{watchPosition(s:any,e:any){success=s;error=e;return ++watches;},clearWatch(id:number){cleared.push(id);}}}});
(globalThis as any).window={isSecureContext:true};
(globalThis as any).document={hidden:false,addEventListener(_e:any,cb:any){hidden=cb;},removeEventListener(){}};
let state:ReturnType<typeof useLiveLocation>;
function Probe(){state=useLiveLocation();return null;}
let tree:any;await act(async()=>{tree=create(<Probe/>);});assert.equal(watches,0);
await act(async()=>state.start());assert.equal(watches,1);assert.equal(state!.active,true);
await act(async()=>success({coords:{latitude:11.3,longitude:77.7,accuracy:12}}));assert.equal(state!.position!.coords.accuracy,12);
const late=success;await act(async()=>state.stop());assert.deepEqual(cleared,[1]);await act(async()=>late({coords:{latitude:1}}));assert.equal(state!.position,null);
await act(async()=>state.start());await act(async()=>error({code:1}));assert.match(state!.message,/denied/);assert.equal(state!.active,false);
await act(async()=>state.start());await act(async()=>{(globalThis as any).document.hidden=true;hidden();});assert.equal(state!.active,false);assert.match(state!.message,/paused/);
await act(async()=>state.start());await act(async()=>tree.unmount());assert.equal(cleared.at(-1),4);
console.log('PASS GPS explicit consent start, live updates, stop, late-callback suppression, denied permission, hidden-page pause and unmount cleanup');

(globalThis as any).document.hidden=false;
await act(async()=>{tree=create(<LiveLocation place={mapPlaces([])[0]}/>);});
await act(async()=>tree.root.findByType('button').props.onClick());
assert.equal(tree.root.findByProps({viewBox:'0 0 360 360'}).props['aria-label'],'Tamil Nadu overview');
await act(async()=>success({coords:{latitude:11.94,longitude:79.49,accuracy:14}}));
assert.match(tree.root.findByProps({viewBox:'0 0 360 360'}).props['aria-label'],/current GPS/);
const dot=()=>tree.root.findByProps({r:"6"}).parent.props.transform;
const first=dot();
await act(async()=>success({coords:{latitude:8.09,longitude:77.54,accuracy:12}}));
assert.notEqual(dot(),first);
await act(async()=>tree.root.findAllByType('button')[0].props.onClick());
assert.equal(tree.root.findAllByType('svg').length,0);
await act(async()=>tree.unmount());
console.log('PASS state view before fix, Villupuram and Kanyakumari simulated movement, stop removes location');

 
import {useDrivingRoute} from '../src/hooks/useDrivingRoute';
let enabled=true,ok=true,calls=0;
let drive:ReturnType<typeof useDrivingRoute>;
const fix={latitude:11.94,longitude:79.49} as GeolocationCoordinates;
function Navigation(){drive=useDrivingRoute(fix,enabled?{lat:11.35,lng:77.72}:null);return null;}
globalThis.fetch=async url=>{
 calls++;
 assert.match(String(url),/79.49,11.94;77.72,11.35/);
 return new Response(JSON.stringify({routes:[{distance:245000,duration:15100,geometry:{coordinates:[[79.49,11.94],[77.72,11.35]]}}]}),{status:ok?200:503});
};
await act(async()=>{tree=create(<Navigation/>);});
assert.equal(drive!.route?.km,245);
assert.equal(drive!.route?.minutes,252);
assert.deepEqual(drive!.route?.coordinates[0],[11.94,79.49]);
ok=false;
await act(async()=>drive.recalculate());
assert.equal(drive!.route?.approximate,true);
enabled=false;
await act(async()=>tree.update(<Navigation/>));
assert.equal(drive!.route,null);
assert.equal(calls,2);
await act(async()=>tree.unmount());
console.log('PASS driving route coordinates, distance, duration, outage and route cancellation');

import {useJourney} from '../src/hooks/useJourney';
const plan=[0,1,2,3,7].map((id,i)=>({...mapPlaces([])[id],lat:11.5-i*.1,lng:77.2+i*.1}));
let journey:ReturnType<typeof useJourney>;
function Stops({position}:{position:GeolocationPosition|null}){
 journey=useJourney(plan,position,true);
 return null;
}
async function report(i:number,timestamp:number,accuracy=20){
 const position={timestamp,coords:{latitude:plan[i].lat,longitude:plan[i].lng,accuracy}} as GeolocationPosition;
 await act(async()=>tree.update(<Stops position={position}/>));
}
await act(async()=>{tree=create(<Stops position={null}/>);});
await report(4,1000);await report(4,7000);
assert.equal(journey!.current.id,'bannari-amman-temple');
await report(0,10000,212);await report(0,17000,212);
assert.equal(journey!.index,0);
await report(0,18000);await report(1,20000);await report(0,24500);
assert.equal(journey!.index,0);
await report(0,30500);
assert.equal(journey!.index,1);
await act(async()=>journey.back());
assert.equal(journey!.index,0);
await act(async()=>journey.advance());
for(let i=1;i<5;i++){
 assert.equal(journey!.current.id,plan[i].id);
 await report(i,40000+i*10000);
 await report(i,46000+i*10000);
}
assert.equal(journey!.current,undefined);
await act(async()=>tree.unmount());
console.log('PASS Bannari first, weak GPS and brief visits ignored, undo, five-stop sequence and completion');

(globalThis as any).document.hidden=false;
await act(async()=>{tree=create(<LiveLocation place={plan[4]} plan={plan}/>);});
await act(async()=>tree.root.findByType('button').props.onClick());
assert.ok(JSON.stringify(tree.toJSON()).includes('Bannari Amman Temple'));
const watchCount=watches;
await act(async()=>tree.root.findByProps({'aria-label':'Full screen'}).props.onClick());
assert.ok(tree.root.findByProps({className:'live-location gps-full'}));
await act(async()=>tree.root.findByProps({'aria-label':'Exit full screen'}).props.onClick());
assert.equal(watches,watchCount);
await act(async()=>tree.unmount());
console.log('PASS last selected place respects first plan stop, maximise and minimise retain the same GPS watch');
