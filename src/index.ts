import Core from "./core";
import type ChannelInterface from "./channel-interface";
import {
    type ChannelMessageCallback,
    type ChannelMonitorCallback,
    type ConnectionErrorCallback,
    type ConnectionOptions,
    ConnectionState,
    type ConnectionStateChangedCallback,
    type PlayerChangedCallback,
    type SystemNotificationCallback
} from "./defs";

// Declare a named interface, so we can export it with a name
export interface MWIWebsocket {
    init(options: ConnectionOptions): void;
    shutdown(): void;
    onPlayerChanged(callback: PlayerChangedCallback): void;
    onError(callback: ConnectionErrorCallback): void;
    onSystemNotification(callback: SystemNotificationCallback): void;
    onConnectionStateChanged(callback: ConnectionStateChangedCallback): void;
    getPlayerDbref(): number | null;
    getPlayerName(): string | null;
    getConnectionState(): ConnectionState;
    isPlayerSet(): boolean;
    channel(channelName: string): ChannelInterface;
    setDebug(enabled: boolean): void;
}

// Initialise a singleton version to be the default export
let core: Core = new Core();
const mwiWebsocket: MWIWebsocket = {
    init: core.init.bind(core),
    shutdown: core.shutdown.bind(core),
    onPlayerChanged: core.onPlayerChanged.bind(core),
    onError: core.onError.bind(core),
    onSystemNotification: core.onSystemNotification.bind(core),
    onConnectionStateChanged: core.onConnectionStateChanged.bind(core),
    getPlayerDbref: core.getPlayerDbref.bind(core),
    getPlayerName: core.getPlayerName.bind(core),
    getConnectionState: core.getConnectionState.bind(core),
    isPlayerSet: core.isPlayerSet.bind(core),
    channel: core.channel.bind(core),
    setDebug: core.setDebug.bind(core)
}

export default mwiWebsocket;

// Other exports for TypeScript
export {
    type ConnectionErrorCallback,
    type SystemNotificationCallback,
    type ChannelMessageCallback,
    type ChannelMonitorCallback,
    type ConnectionStateChangedCallback,
    type PlayerChangedCallback,
    type ConnectionOptions,
    ConnectionState
};