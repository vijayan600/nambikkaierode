import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AssistantPanel from './AssistantPanel';
export default function AssistantButton(){const [open,setOpen]=useState(false),{t}=useTranslation();return <>{open&&<AssistantPanel onClose={()=>setOpen(false)}/>}<button aria-label={t('Ask your travel assistant')} aria-expanded={open} className="assistant-button"  onClick={()=>setOpen(!open)}><Sparkles size={18}/><span>{t('Ask your travel assistant')}</span></button></>;}