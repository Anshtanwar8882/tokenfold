export const example = {requests: 2000000, input: 1800, output: 350, batch: 40, committed: false}
export type Workload = typeof example

export function estimate({requests,input,output,batch,committed}: Workload){
 if (![requests,input,output,batch].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12) || batch>100 || typeof committed!=="boolean") throw new Error("Enter whole numbers from 0 to 1 trillion and a percentage up to 100.")
 const current = requests*(input*0.10+output*0.40)/1e6
 const asyncCost = requests*(input*0.05+output*0.20)/1e6
 const batching = (current-asyncCost)*batch/100
 const commitment = committed ? (current-batching)*0.2 : 0
 const saved = batching+commitment
 return {current,batching,commitment,saved,monthly:current-saved,annual:saved*12}
}
