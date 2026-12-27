import {useEffect,useRef,useState} from 'react';
import {UploadCloud,Trash2} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {useAuth} from '../hooks/useAuth';
import {errorText} from './ui';

type Props={
 title:string; name?:string; initial?:string; shop?:string;
 multiple?:boolean; onChange?:(url:string)=>void;
};
const formats:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
export default function ImageUpload({title,name,initial='',shop,multiple=false,onChange}:Props){
 const {user}=useAuth(),input=useRef<HTMLInputElement>(null);
 const [value,set]=useState(initial),[drag,highlight]=useState(false),[busy,wait]=useState(false),[error,fail]=useState('');
 const urls=value.split('\n').map(v=>v.trim()).filter(Boolean);
 function change(next:string){set(next);onChange?.(next);}
 useEffect(()=>{set(initial);fail('');},[initial]);
 useEffect(()=>{
  const form=input.current?.form;
  function reset(){set(initial);fail('');}
  form?.addEventListener('reset',reset);
  return ()=>form?.removeEventListener('reset',reset);
 },[initial]);
 async function upload(files:File[]){
  const field=input.current;
  if(!files.length||busy||!field)return;
  fail('');wait(true);
  field.setCustomValidity('Wait for the upload to finish.');
  const done:string[]=[];
  try{
   if(!user)throw Error('Sign in before uploading.');
   if(!multiple&&files.length!==1)throw Error('Choose one image.');
   if(files.length>10)throw Error('Choose up to ten images at a time.');
   for(const file of files){
    if(!Object.prototype.hasOwnProperty.call(formats,file.type)||file.size>5242880||!file.size)throw Error('Choose a JPG, PNG or WebP image up to 5 MB.');
    const image=new Image(),url=URL.createObjectURL(file);
    try{image.src=url;await image.decode();}catch{throw Error('This file is not a readable image.');}finally{URL.revokeObjectURL(url);}
   }
   const bucket=supabase.storage.from('thadam-display');
   for(const file of files){
    const path=(shop?'shops/'+shop:'admin/'+user.id)+'/'+crypto.randomUUID()+'.'+formats[file.type];
    const {error}=await bucket.upload(path,file,{contentType:file.type,upsert:false});
    if(error)throw error;
    done.push(bucket.getPublicUrl(path).data.publicUrl);
   }
  }catch(e){fail(errorText(e));}
  finally{
   if(done.length)change((multiple?[...urls,...done]:done).join('\n'));
   field.setCustomValidity('');field.value='';wait(false);highlight(false);
  }
 }
 return <div className="image-upload">
  <strong>{title}</strong>
  <div className={'image-target'+(drag?' dragging':'')} onDragOver={e=>{e.preventDefault();highlight(true);}}
    onDragLeave={()=>highlight(false)} onDrop={e=>{e.preventDefault();highlight(false);void upload(Array.from(e.dataTransfer.files));}}>
    <button type="button" className="secondary" disabled={busy} onClick={()=>input.current?.click()}><UploadCloud size={18}/>{busy?'Uploading…':'Choose image'+(multiple?'s':'')}</button>
    <span>or drop here · JPG, PNG, WebP · 5 MB each</span>
    <input ref={input} className="file-picker" type="file" aria-label={title} accept="image/jpeg,image/png,image/webp" multiple={multiple} tabIndex={-1} onChange={e=>void upload(Array.from(e.target.files||[]))}/>
  </div>
  <small>Uploaded images are public. Save the form to apply changes.</small>
  {error&&<p role="alert">{error}</p>}
  <div className="image-preview">{urls.map((url,i)=><div key={i}>{/^(https:\/\/|\/(?:heritage|demo-shops)\/)/.test(url)&&<img src={url} alt={title+' '+(i+1)}/>}<button disabled={busy} type="button" aria-label={'Remove image '+(i+1)} onClick={()=>change(urls.filter((_,j)=>j!==i).join('\n'))}><Trash2 size={16}/></button></div>)}</div>
  {name&&<input type="hidden" name={name} value={value}/>}
  <details><summary>Use an existing link instead</summary>
    <textarea rows={2} aria-label={title+' links'} disabled={busy} placeholder="https://…" value={value} onChange={e=>change(e.target.value)}
      ref={el=>el?.setCustomValidity((!multiple&&urls.length>1)||urls.some(x=>!/^https:\/\/[^\s]+$/i.test(x)&&!/^\/(heritage|demo-shops)\/[\w-]+\.(jpg|svg)$/.test(x))?'Enter valid HTTPS image links.':'')}/>
  </details>
 </div>;
}