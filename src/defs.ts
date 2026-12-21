export enum ConnectionState {
    /* Initial state. */
    disconnected = 'disconnected',
    queued = 'queued',
    connecting = 'connecting',
    connected = 'connected',
    /* Only occurs on error or manual shutdown. */
    shutdown = 'shutdown'
}

export type ConnectionCoreBridge = {
    updateConnectionState: (newStatus: ConnectionState) => void
}

export type ConnectionOptions = {
    /* If true, a faker is used in place of the WebSocket. For debug/testing. */
    faked?: boolean;
    /* Whether the debug option starts on */
    debug?: boolean;
}

export type ConnectionStateChangedCallback = (status: ConnectionState) => void;

export type ChannelMessageCallback = (data: any) => void;

export type ChannelMonitorCallback = (message: string, data: any, outgoing: boolean) => void;

export type ConnectionErrorCallback = (error: string) => void;

export type SystemNotificationCallback = (error: string) => void;

export type PlayerChangedCallback = (playerDbref: number | null, playerName: string | null) => void;
