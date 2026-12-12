import {createContext,useContext} from 'react';
export type CustomerPurpose = 'plan' | 'order' | 'login';
export const CustomerAccessContext = createContext<{open:(purpose:CustomerPurpose)=>void}>({open:()=>{}});
export const useCustomerAccess=()=>useContext(CustomerAccessContext);
