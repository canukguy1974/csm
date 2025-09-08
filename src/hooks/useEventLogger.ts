'use client';
import { useCallback, useEffect } from 'react';
import { logEvent } from '../lib/logger';
import { useMode } from '../context/ModeContext';
import { getSessionId } from '../lib/session';


export function useEventLogger(page: string){
const { mode } = useMode();
const sessionId = getSessionId();


useEffect(() => {
logEvent({ type: 'page_view', page, mode, sessionId });
}, [page, mode, sessionId]);


const track = useCallback((type: Parameters<typeof logEvent>[0]['type'], meta?: Record<string, any>) => {
return logEvent({ type, mode, page, sessionId, meta });
}, [mode, page, sessionId]);


return { track };
}
