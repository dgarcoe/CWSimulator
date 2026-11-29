export type ContestEntry={call:string;received:string;actual:string;number:string;sent:string;errors:string[]};
export const serial=(n:number)=>String(n).padStart(3,'0');
export function scoreContact(previous:ContestEntry[],call:string,received:string,actual:string,number:string):ContestEntry{
 const errors:string[]=[];
 if(call!==actual)errors.push('Indicativo');
 if(received!==number)errors.push('Numeral');
 if(previous.some(q=>q.actual===actual&&!q.errors.length))errors.push('Duplicado');
 return {call,received,actual,number,sent:serial(previous.length+1),errors};
}
