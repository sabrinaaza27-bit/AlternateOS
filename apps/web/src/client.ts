let csrf='';
export const setCsrf=(value:string)=>{csrf=value;};
export async function request<T>(path:string,body?:unknown,method='POST',projectId?:string,scenarioId?:string):Promise<T>{
  const response=await fetch(`/api${path}`,{credentials:'same-origin',method:body===undefined?(method==='POST'?'GET':method):method,...(body===undefined?{}:{body:JSON.stringify(body)}),headers:{'Content-Type':'application/json',...(csrf?{'X-CSRF-Token':csrf}:{}),...(projectId?{'X-AlternateOS-Project':projectId}:{}),...(scenarioId?{'X-AlternateOS-Scenario':scenarioId}:{})}});
  const contentType=response.headers.get('content-type')??'';
  const data=contentType.includes('application/json')?await response.json().catch(()=>({})):{};
  if(!contentType.includes('application/json')){
    const message=response.status===404?'The account service is missing from this deployment. Redeploy the latest AlternateOS release.':response.status>=500?'The account service could not reach its configured database. Check the deployment logs and try again.':'The request was rejected by the deployment.';
    throw new Error(message);
  }
  if(!response.ok){if(response.status===401&&!path.startsWith('/auth/'))window.dispatchEvent(new Event('alternateos:session-expired'));throw new Error(data.error?.message??'Request failed.');}
  return data as T;
}
