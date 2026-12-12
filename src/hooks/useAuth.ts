import { createContext, useContext } from 'react';
import type { User } from '@supabase/supabase-js';
import type { Role } from '../types';
export type Approval = 'pending' | 'approved' | 'rejected' | 'unavailable';
export const AuthContext = createContext<{ user: User | null; role: Role; kind?: 'customer' | 'owner'; loading: boolean; approval: Approval; refreshApproval: () => void }>({ user: null, role: 'customer', loading: true, approval: 'unavailable', refreshApproval: () => {} });
export const useAuth = () => useContext(AuthContext);
