import Core from "./core";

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

let core: Core = new Core();

/**
 * The public interface for this library
 */
export default {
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
};

export {
    ConnectionState
}

// Type handling

export type {
    ConnectionErrorCallback,
    SystemNotificationCallback,
    ChannelMessageCallback,
    ChannelMonitorCallback,
    ConnectionStateChangedCallback,
    PlayerChangedCallback,
    ConnectionOptions
};