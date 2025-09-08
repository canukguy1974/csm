export type EventPayload = {
type: 'mode_switch' | 'tts_request' | 'llm_request' | 'llm_response' | 'voice_start' | 'voice_end' | 'page_view' | 'cta_click' | 'error';
timestamp?: string; // ISO
mode?: 'customer'|'employee';
sessionId?: string;
page?: string;
meta?: Record<string, any>;
};
