const BASE=(import.meta.env.VITE_API_URL||'http://localhost:8085/api').replace(/\/+$/,'');
async function request(path,method='GET',body,blob=false){
  const token=localStorage.getItem('token'); if(!token)throw new Error('Your session has expired. Please log in again.');
  const multipart=body instanceof FormData;
  const res=await fetch(`${BASE}/announcements${path}`,{method,cache:'no-store',headers:{Authorization:`Bearer ${token}`,...(multipart?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:multipart?body:JSON.stringify(body)});
  if(!res.ok){const e=await res.json().catch(()=>null);throw new Error(e?.error||e?.message||`Announcement request failed (${res.status}).`);}
  return blob?res.blob():res.json();
}
const change=()=>window.dispatchEvent(new Event('hrms:announcements-changed'));
async function mutate(path,method,body){const result=await request(path,method,body);change();return result;}
export const announcementApi={
  announcements:()=>request(''),announcementCount:()=>request('/count'),announcementById:(id,management=false)=>request(`/${id}?management=${management}`),
  management:()=>request('/management'),options:()=>request('/audience'),preview:form=>request('/audience/preview','POST',form),
  saveAnnouncement:form=>mutate(form.id?`/${form.id}`:'',form.id?'PUT':'POST',form),
  action:(id,action,body={})=>mutate(`/${id}/${action}`,'POST',body),
  deleteAnnouncement:(id,version)=>mutate(`/${id}?version=${version}`,'DELETE'),
  stats:id=>request(`/${id}/statistics`),history:id=>request(`/${id}/history`),
  upload:(id,file)=>{const body=new FormData();body.append('file',file);return mutate(`/${id}/attachments`,'POST',body);},
  remove:(id,fileId)=>mutate(`/${id}/attachments/${fileId}`,'DELETE'),
  fileBlob:(id,file)=>request(`/${id}/attachments/${file.id}`,'GET',undefined,true),
  download:async(id,file)=>{const blob=await request(`/${id}/attachments/${file.id}`,'GET',undefined,true);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=file.fileName;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
};
