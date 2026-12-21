import {ConnectionState} from "./defs";
import type {ConnectionOptions, ConnectionStateChangedCallback} from "./defs";

/**
 * Message in the form MSG<Channel>,<Message>,<Data>
 */
const msgRegExp: RegExp = /MSG(.*?),(.*?),(.*)/;

/**
 * System message in the form SYS<Message>,<Data>
 */
const sysRegExp: RegExp = /SYS(.*?),(.*)/;

/**
 * Whether debug mode is on
 */
let debug: boolean = false;

/**
 * Utility function to format debug lines and omit if disabled
 */
export const logDebug = (message: string): void => {
    if (debug) console.log("Mwi-Websocket DEBUG: " + message);
}


//#region Connection State Handling

/**
 * Current connection status
 */
let connectionState: ConnectionState = ConnectionState.disconnected;

/**
 * Callbacks to be notified when the connection status gets changed
 */
let connectionStateChangedCallbacks: ConnectionStateChangedCallback[] = [];

/**
 * Registers a new callback that'll be informed of changes to the connection status.
 * The passed callback will immediately be called with the present status too.
 */
export const onConnectionStateChanged = (callback: ConnectionStateChangedCallback): void => {
    connectionStateChangedCallbacks.push(callback);
    callback(connectionState);
}

/**
 * Called by present connection
 */
export const updateConnectionStatus = (newStatus: ConnectionState): void => {
    if (connectionState === newStatus) return;
    logDebug('Connection status changed to ' + newStatus + ' (from ' + connectionState + ')');
    connectionState = newStatus;

    // Maybe need to send channel join requests?
    if (newStatus === ConnectionState.connected) {
        let channelsToJoin: string[] = [];
        for (const channelName in channels) {
            const channel = channels[channelName];
            if (channel && !channel.isChannelJoined()) channelsToJoin.push(channelName);
        }
        if (channelsToJoin.length > 0) sendSystemMessage('joinChannels', channelsToJoin);
    }

    //Callbacks
    for (const callback of connectionStateChangedCallbacks) {
        try {
            callback(newStatus);
        } catch (e) {

        }
    }
};

/**
 * Returns the present connection state.
 */
export const getConnectionState = (): ConnectionState => {
    return connectionState;
}

//#endregion Connection State Handling

//#region Channel Handling

//#endregion Channel Handling