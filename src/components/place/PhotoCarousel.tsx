import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {Photo,safeUrl} from '../ui';
import type {Slide} from '../../types/content';
export default function PhotoCarousel({slides,title,subtitle}:{slides:Slide[];title:string;subtitle?:string}){
 const [index,setIndex]=useState(0);useEffect(()=>setIndex(0),[title,slides.length]);
 const slide=slides[index]||slides[0];const move=(step:number)=>setIndex(i=>(i+step+slides.length)%slides.length);
 return <section className="experience-hero" aria-label={title+' photos'} aria-roledescription="carousel" onKeyDown={e=>{if(slides.length>1&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}}}>
 <Photo key={slide?.url||title} src={safeUrl(slide?.url)} alt={slide?.title||title}/><div className="experience-shade"/>
 <div className="experience-title"><span className="eyebrow">NAMBIKKAIERODE · EXPLORE LOCAL</span><h1>{title}</h1><p>{subtitle}</p><strong aria-live="polite">{slide?.title}</strong></div>
 {slides.length>1&&<div className="carousel-controls"><button aria-label="Previous photo" onClick={()=>move(-1)}><ChevronLeft/></button><span>{index+1} / {slides.length}</span><button aria-label="Next photo" onClick={()=>move(1)}><ChevronRight/></button></div>}
 {slide?.credit&&<span className="photo-credit"><a href={safeUrl(slide.source_url)} target="_blank" rel="noreferrer">{slide.credit}</a>{slide.license_url&&<> · <a href={safeUrl(slide.license_url)} target="_blank" rel="noreferrer">Licence</a></>} · Cropped to fit</span>}
 </section>;
}