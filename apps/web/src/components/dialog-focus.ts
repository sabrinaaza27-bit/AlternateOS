/** Shared keyboard boundary for the existing comparison and connection dialogs. */
export function trapDialogFocus(event:{key:string;shiftKey:boolean;preventDefault:()=>void},dialog:HTMLElement) {
  if(event.key!=='Tab')return;
  const elements=[...dialog.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),input:not(:disabled),textarea:not(:disabled),a[href],summary,[tabindex]:not([tabindex="-1"])')].filter(element=>element.getClientRects().length>0&&element.tabIndex>=0);
  const first=elements[0],last=elements.at(-1);
  if(!first){event.preventDefault();dialog.focus();return;}
  if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){event.preventDefault();last?.focus();}
  else if(!event.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){event.preventDefault();first.focus();}
}
