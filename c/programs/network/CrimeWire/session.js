// Only in-memory state. The desktop owns one infection, independent of app windows.
export function createSession({ schedule=setTimeout, cancel=clearTimeout, random=Math.random, blocked=()=>false, tick=()=>{}, clearVisuals=()=>{}, onError=()=>{} }={}) {
  let active=false, timer, count=0, speech=true, generation=0
  function clearTimer(){if(timer!==undefined)cancel(timer);timer=undefined}
  function arm(){clearTimer();if(!active||blocked())return;const token=generation;timer=schedule(async()=>{timer=undefined;if(!active||token!==generation||blocked())return;try{await tick({count:++count,speech,valid:()=>active&&token===generation&&!blocked()})}catch(e){onError(e)}finally{if(active&&token===generation)arm()}},50000+Math.floor(random()*20001))}
  return {
    get active(){return active},get count(){return count},get speech(){return speech},
    setSpeech(value){speech=!!value},
    start(){if(active)return false;active=true;count=0;generation++;arm();return true},
    stop(){active=false;generation++;clearTimer();clearVisuals()},
    sync(){generation++;clearTimer();clearVisuals();arm()},
    clearVisuals,
  }
}
