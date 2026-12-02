// Standalone fixture only: replace persistent filesystem/OS state.
const state={}
export async function keep(_path,options,value){return value??options??{}}
export async function getShellSettings(){return state}
export async function getOs(){return {apps:{ready:Promise.resolve(),getManifest:command=>({command,name:command}),getAppIcon:()=>undefined,launch:async command=>{window.fixtureLaunches.push(command)}}}}
