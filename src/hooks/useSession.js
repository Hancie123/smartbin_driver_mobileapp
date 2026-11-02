import { use } from 'react';
import { SessionContext } from '@/providers/SessionProvider';

export const useSession = () => use(SessionContext);
