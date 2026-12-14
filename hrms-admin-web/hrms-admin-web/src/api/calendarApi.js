const BASE=(import.meta.env.VITE_API_URL||'http://localhost:8085/api').replace(/\/+$/,'');
async function request(method,path,body,download=false){
  const token=localStorage.getItem('token');
  if(!token)throw new Error('Session expired. Please login again.');
  const response=await fetch(`${BASE}/calendar${path}`,{method,cache:'no-store',headers:{Authorization:`Bearer ${token}`,...(body!==undefined?{'Content-Type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  if(download&&response.ok)return response.blob();
  const data=await response.json().catch(()=>null);
  if(!response.ok)throw new Error(data?.error||data?.message||`Calendar request failed (${response.status})`);
  return data;
}
const query=(args)=>new URLSearchParams(args).toString();
async function mutate(method,path,body){const data=await request(method,path,body);window.dispatchEvent(new Event('hrms:calendar-changed'));return data;}
export const calendarApi={
  calendar:()=>request('GET',''),
  calendarById:id=>request('GET',`/events/${encodeURIComponent(id)}`),
  upcomingCalendar:()=>request('GET','/upcoming'),
  monthlyCalendar:(year,month)=>request('GET',`/month?${query({year,month})}`),
  range:(from,to,includeDraft=false)=>request('GET',`/events?${query({from,to,includeDraft})}`),
  workingDays:(from,to)=>request('GET',`/working-days?${query({from,to})}`),
  saveCalendar:form=>mutate(form.id?'PUT':'POST',form.id?`/events/${form.id}`:'/events',form),
  deleteCalendar:form=>mutate('POST',`/events/${form.id}/cancel`,{version:form.version}),
  publish:form=>mutate('POST',`/events/${form.id}/publish`,{version:form.version}),
  publishYear:year=>mutate('POST',`/annual/${year}/publish`),
  schedule:()=>request('GET','/weekly-offs'),
  saveSchedule:form=>mutate('PUT','/weekly-offs',form),
  history:page=>request('GET',`/history?${query({page})}`),
  audience:()=>request('GET','/audience'),
  export:async(year,format)=>{const blob=await request('GET',`/export?${query({year,format})}`,undefined,true);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`AUROV-calendar-${year}.${format}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
};
