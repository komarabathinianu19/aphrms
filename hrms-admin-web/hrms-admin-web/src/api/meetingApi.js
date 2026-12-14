


// Vite serves HTTPS and proxies /api to the local Spring Boot server.
// Avoid sending the browser directly to HTTP localhost (CORS / origin mismatch).
const configuredBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const BASE = import.meta.env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):8085\/api$/i.test(configuredBase)
  ? '/api'
  : configuredBase;

// ==============================================
// BACKEND REQUEST
// ==============================================

async function request(method, path, body) {

  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error(
      'Session expired. Please login again.'
    );
  }

  let response;

  try {

    response = await fetch(`${BASE}${path}`, {

      method,

      cache: 'no-store',

      headers: {

        Accept: 'application/json',

        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),

        Authorization: `Bearer ${token}`,

      },

      body: body === undefined
        ? undefined
        : JSON.stringify(body),

    });

  } catch {

    throw new Error(
      'Unable to connect to HRMS backend.'
    );
  }

  const raw = await response.text();
  let data = null;
  try { data = JSON.parse(raw); } catch { /* proxy or security response */ }

  if (!response.ok) {

    throw new Error(

      data?.message ||

      data?.error ||

      (response.status === 401 ? 'Session expired. Please sign in again.' :
       response.status === 403 ? 'Meeting access denied. Sign in again; if this continues, contact your administrator.' :
       `Meeting request failed (${response.status})`)

    );
  }

  if (data === null) throw new Error('Invalid response from HRMS meeting API. Check the backend connection.');
  return data;
}

async function transfer(path, options={},downloadName){
 const token=localStorage.getItem('token');if(!token)throw new Error('Login required');
 const response=await fetch(BASE+path,{...options,headers:{Authorization:`Bearer ${token}`}});
 if(!response.ok){const error=await response.json().catch(()=>null);throw new Error(error?.error||`Meeting request failed (${response.status})`);}
 if(downloadName){const url=URL.createObjectURL(await response.blob());const a=document.createElement('a');a.href=url;a.download=downloadName;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 return response.json();
}
export const meetingApi = {
 meetings: (from,to) => request('GET','/meetings'+(from&&to?`?from=${from}&to=${to}`:'')),
 meetingParticipants: (id) => request('GET','/meetings/participants'+(id?`?meetingId=${id}`:'')),
 previewSeries: (meeting,repeat,count) => request('POST','/meetings/series/preview',{meeting,repeat,count}),
 createSeries: (meeting,repeat,count) => request('POST','/meetings/series',{meeting,repeat,count}),
 preview: (f) => request('POST','/meetings/preview'+(f.id?`?exclude=${f.id}`:''),f),
 detail: id => request('GET',`/meetings/${id}`),
 saveMeeting: f => request(f.id?'PUT':'POST',f.id?`/meetings/${f.id}`:'/meetings',f),
 transition: (id,action,reason) => request('PATCH',`/meetings/${id}/${action}`,{reason}),
 completeMeeting: id => request('PATCH',`/meetings/${id}/complete`),
 rsvp: (id,response,reason) => request('POST',`/meetings/${id}/rsvp`,{response,reason}),
 attendance: (id,participantKey,status,remarks) => request('PUT',`/meetings/${id}/attendance`,{participantKey,status,remarks}),
 minutes: (id,content,publish) => request('PUT',`/meetings/${id}/minutes`,{content,publish}),
 requests: () => request('GET','/meetings/requests'),
 managers: () => request('GET','/meetings/requests/managers'),
 requestMeeting: f => request('POST','/meetings/requests',f),
 decide: (id,f) => request('PUT',`/meetings/requests/${id}`,f),
 convert: (id,f) => request('POST',`/meetings/requests/${id}/convert`,f),
 attachments: id => request('GET',`/meetings/${id}/attachments`),
 upload: (id,file) => {const data=new FormData();data.append('file',file);return transfer(`/meetings/${id}/attachments`,{method:'POST',body:data});},
 removeAttachment: (id,fid) => request('DELETE',`/meetings/${id}/attachments/${fid}`),
 download: (id,f) => transfer(`/meetings/${id}/attachments/${f.id}`,{},f.fileName),
 actions: id => request('GET',`/meetings/${id}/actions`),
 addAction: (id,f) => request('POST',`/meetings/${id}/actions`,f),
 convertAction: (id,aid) => request('POST',`/meetings/${id}/actions/${aid}/task`,{}),
 report: (from,to,format) => transfer(`/meetings/report?from=${from}&to=${to}&format=${format}`,{},`meeting-report-${from}-${to}.${format}`),
 history: id => request('GET',`/meetings/${id}/history`),
};
