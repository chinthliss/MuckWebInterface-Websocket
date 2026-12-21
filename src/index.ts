import {
    channel,
    getConnectionState,
    getPlayerDbref,
    getPlayerName,
    isPlayerSet,
    onConnectionStateChanged,
    onError,
    onPlayerChanged,
    onSystemNotification,
    start,
    stop
} from "./core";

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

// Individual exports, in case the user wants to do it that way.
export {
    start,
    stop,
    onPlayerChanged,
    onError,
    onSystemNotification,
    onConnectionStateChanged,
    getPlayerDbref,
    getPlayerName,
    getConnectionState,
    isPlayerSet,
    channel,
    ConnectionState
};

// The default export is a 'barrel' object.
export default {
    start: start,
    stop: stop,
    onPlayerChanged: onPlayerChanged,
    onError: onError,
    onSystemNotification: onSystemNotification,
    onConnectionStateChanged: onConnectionStateChanged,
    getPlayerDbref: getPlayerDbref,
    getPlayerName: getPlayerName,
    getConnectionState: getConnectionState,
    isPlayerSet: isPlayerSet,
    channel: channel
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