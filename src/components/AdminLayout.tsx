import type { ReactNode } from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {ClipboardCheck, MapPin, Store, Route, Flag, History, Bell, BookOpen, QrCode, Package, PanelsTopLeft} from 'lucide-react';

const sections = [
  ['accounts','Approvals',ClipboardCheck],
  ['/admin/heritage','Living heritage',BookOpen],
  ['places','Places',MapPin],
  ['sellers','Shops & products',Store],
  ['rates','Travel rates',Route],
  ['reports','Reports',Flag],
  ['history','Edit history',History],
  ['notifications','Notifications',Bell],
  ['/admin/content','Stories & shop assignments',BookOpen],
  ['/admin/qr','QR codes & PINs',QrCode],
  ['/hub','Order fulfilment',Package]
] as const;

export default function AdminLayout({children}:{children:ReactNode}){
  const location=useLocation(),navigate=useNavigate();
  const section=location.pathname==='/admin' ? new URLSearchParams(location.search).get('section')||'accounts' : location.pathname;
  const url=(key:string)=>key.startsWith('/')?key:'/admin?section='+key;
  return <div className="admin-workspace">
    <aside className="admin-sidebar">
      <h2><PanelsTopLeft size={20}/>THADAM admin</h2>
      <select aria-label="Admin sections" value={url(section)} onChange={e=>navigate(e.target.value)}>
        {sections.map(([id,label])=><option key={id} value={url(id)}>{label}</option>)}
      </select>
      <nav aria-label="Admin sections">
        {sections.map(([id,label,Icon])=><Link key={id} aria-current={section===id?'page':undefined} to={url(id)}><Icon size={18} aria-hidden/>{label}</Link>)}
      </nav>
    </aside>
    <div className="admin-main">{children}</div>
  </div>;
}
