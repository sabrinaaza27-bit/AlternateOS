let csrf='';
export const setCsrf=(value:string)=>{csrf=value;};
export async function request<T>(path:string,body?:unknown,method='POST',projectId?:string,scenarioId?:string):Promise<T>{
  const response=await fetch(`/api${path}`,{credentials:'same-origin',method:body===undefined?(method==='POST'?'GET':method):method,...(body===undefined?{}:{body:JSON.stringify(body)}),headers:{'Content-Type':'application/json',...(csrf?{'X-CSRF-Token':csrf}:{}),...(projectId?{'X-AlternateOS-Project':projectId}:{}),...(scenarioId?{'X-AlternateOS-Scenario':scenarioId}:{})}});
  const data=await response.json();
  if(!response.ok){if(response.status===401&&!path.startsWith('/auth/'))window.dispatchEvent(new Event('alternateos:session-expired'));throw new Error(data.error?.message??'Request failed.');}
  return data as T;
}
