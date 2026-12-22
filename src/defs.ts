export enum ConnectionState {
    /* Initial state. */
    disconnected = 'disconnected',
    /* Only occurs on reconnects - the initial connection doesn't queue. */
    queued = 'queued',
    connecting = 'connecting',
    connected = 'connected',
    /* Only occurs on error or manual shutdown. */
    shutdown = 'shutdown'
}

export type ConnectionCoreBridge = {
    logDebug: (message: string) => void,
    logError: (message: string) => void,
    dispatchError: (error: string) => void,
    dispatchSystemNotification: (notice: string) => void,
    handleConnectionSuccess: () => void,
    handleConnectionFailure: (errorMessage: string, fatal: boolean) => void,
    receivedStringFromConnection: (stringReceived: string) => void,
    updateConnectionState: (newStatus: ConnectionState) => void,
    updatePlayer: (newDbref: number | null, newName: string | null) => void
}

export type ConnectionOptions = {
    websocketUrl?: string,
    /* Where to request a token from, if the connection is using external authentication */
    authenticationUrl?: string,
    /* If true, a faker is used in place of the WebSocket. For debug/testing. */
    faker?: boolean,
    /* Whether the debug option starts on */
    debug?: boolean
}

export type ConnectionStateChangedCallback = (status: ConnectionState) => void;

export type ChannelMessageCallback = (data: any) => void;

export type ChannelMonitorCallback = (message: string, data: any, outgoing: boolean) => void;

export type ConnectionErrorCallback = (error: string) => void;

export type SystemNotificationCallback = (error: string) => void;

export type PlayerChangedCallback = (playerDbref: number | null, playerName: string | null) => void;
