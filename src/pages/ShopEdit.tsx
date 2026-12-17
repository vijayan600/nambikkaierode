import { Navigate, useParams } from 'react-router-dom';
export default function ShopEdit() {
  const { slug } = useParams();
  return <Navigate replace to={'/s/' + slug + '/manage'} />;
}
