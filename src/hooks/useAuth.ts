import { createContext, useContext } from 'react';
import type { User } from '@supabase/supabase-js';
import type { Role } from '../types';
export const AuthContext = createContext<{ user: User | null; role: Role; loading: boolean }>({ user: null, role: 'customer', loading: true });
export const useAuth = () => useContext(AuthContext);
