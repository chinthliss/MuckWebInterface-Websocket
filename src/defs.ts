export enum ConnectionState {
    /* Initial state. */
    disconnected = 'disconnected',
    queued = 'queued',
    connecting = 'connecting',
    connected = 'connected',
    /* Only occurs on error or manual shutdown. */
    shutdown = 'shutdown'
}

export interface ConnectionOptions {
    /* If true, a faker is used in place of the WebSocket. For debug/testing. */
    faked?: boolean;
    /* Whether the debug option starts on */
    debug?: boolean;
}

export type ConnectionStateChangedCallback = (status: ConnectionState) => void;
