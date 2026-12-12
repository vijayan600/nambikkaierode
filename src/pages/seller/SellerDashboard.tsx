import {Link} from 'react-router-dom';
import {useAuth} from '../../hooks/useAuth';
import {useRows} from '../../hooks/usePlaces';
import type {Seller} from '../../types';
import {Page,Status} from '../../components/ui';
export default function SellerDashboard(){const {user}=useAuth(),shops=useRows<Seller>('sellers',{owner_id:user!.id});return <Page title="My assigned shops"><p>The admin assigns your approved owner email to a shop. You can edit only those shops.</p><Status loading={shops.isPending} error={shops.error}/>{shops.data?.length===0&&<p className="notice">No shop has been assigned to this account yet. Contact the admin.</p>}{shops.data?.map(s=><article className="card catalog-card" key={s.id}><h2>{s.business_name}</h2><p>{s.address}</p><Link className="button" to={'/s/'+s.slug+'/manage'}>Fill shop details & products</Link></article>)}</Page>;}
