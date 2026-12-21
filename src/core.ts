import {
    type ConnectionCoreBridge,
    type ConnectionErrorCallback,
    type ConnectionOptions,
    ConnectionState,
    type ConnectionStateChangedCallback,
    type PlayerChangedCallback,
    type SystemNotificationCallback
} from "./defs";
import type Connection from "./connection";
import ConnectionFaker from "./connection-faker";
import ConnectionWebSocket from "./connection-websocket";
import type ChannelInterface from "./channel-interface";
import Channel from "./channel";

/**
 * Message in the form MSG<Channel>,<Message>,<Data>
 */
const msgRegExp: RegExp = /MSG(.*?),(.*?),(.*)/;

/**
 * System message in the form SYS<Message>,<Data>
 */
const sysRegExp: RegExp = /SYS(.*?),(.*)/;

/**
 * Maximum connection retry delay (in milliseconds)
 */
const maxConnectionDelay = 30000;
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

/**
 * Utility function to format errors
 */
export const logError = (message: string): void => {
    console.error("Mwi-Websocket ERROR: " + message);
}

//#region Connection Handling

/**
 * Our presently configured connection object. Only set if active.
 */
let connection: Connection | null = null;

/**
 * Timeout mostly used to ensure we don't have multiple connection attempts
 */
let queuedConnectionTimeout: ReturnType<typeof setTimeout> | null = null;

/**
 * Number of failed attempts, so we can slow down on the retries over time
 */
let connectionFailures: number = 0;

/**
 * Utility function to unset any current connection timeout
 */
const clearConnectionTimeout = () => {
    if (queuedConnectionTimeout) {
        logDebug("Cancelling queued connection timeout");
        clearTimeout(queuedConnectionTimeout);
        queuedConnectionTimeout = null;
    }
}

/**
 * Used as entry point for both new connections and reconnects
 */
const queueConnection = (useDelay: boolean = true) => {
    if (queuedConnectionTimeout) return; // Already queued
    if (!connection) {
        logError("Attempt to queue the next connection when no connection has been configured.");
        throw "Attempt to queue the next connection when no connection has been configured.";
    }
    let delay = 0;
    // Try after 1s, 2s, 4s, 8s, etc up to max delay, if this isn't the first connection failure.
    if (useDelay && connectionFailures) delay = Math.min(maxConnectionDelay, Math.pow(2, connectionFailures) * 1000);
    queuedConnectionTimeout = setTimeout(connect, delay);
    if (delay) {
        logDebug(`Queueing connection for ${delay}ms`);
        updateConnectionState(ConnectionState.queued);
    }
    updatePlayer(null, null);
    for (const channelName in channels) {
        const channel = channels[channelName];
        if (channel) channel.channelDisconnected();
    }
    logDebug(`Connection attempt queued with a delay of ${delay}ms.`);
}

/**
 * Start a connection attempt on the currently configured connection
 * This should only be run through queueConnection
 */
const connect = () => {
    if (!connection) {
        logError("Attempt to start a connection when it hasn't been configured yet.");
        throw "Attempt to start a connection when it hasn't been configured yet."
    }
    logDebug("Starting connection.");
    updateConnectionState(ConnectionState.connecting);
    connection.connect();
}

/**
 * Create and start a new connection which the library will attempt to keep open.
 */
export const start = (options: ConnectionOptions = {}): void => {
    if (connection) {
        logDebug("Attempt to start the connection when it's already been started.");
        return;
    }

    if (options.faked)
        connection = new ConnectionFaker(connectionBridge, options);
    else
        connection = new ConnectionWebSocket(connectionBridge, options)
    queueConnection(false);
}

/**
 * Shut down and delete the connection completely. Will stop any further attempts to connect.
 */
export const stop = () => {
    if (!connection) {
        logDebug("Attempt to stop a connection when there isn't one.");
        return;
    }
    logDebug("Stopping connection.");
    clearConnectionTimeout();
    updateConnectionState(ConnectionState.shutdown);
    updatePlayer(null, null);
    for (const channelName in channels) {
        const channel = channels[channelName];
        if (channel) channel.channelDisconnected()
    }
    connection.disconnect();
    connection = null;
}

/**
 * Called by the connection. If the fault wasn't fatal, a reconnect is queued.
 */
export const handleConnectionFailure = (errorMessage: string, fatal: boolean = false): void => {
    clearConnectionTimeout(); // If the connection failed, it definitely isn't pending
    connectionFailures++;
    dispatchError(errorMessage);
    if (!connection) return; // Connection has already stopped
    // Start again unless the problem was fatal
    if (fatal) {
        logError("Fatal Connection Error - cancelling any further attempt to connect.");
        stop();
    } else {
        queueConnection()
    }
}

/**
 * Called by the connection. Also stops any queued connections and resets failed count.
 * Does not handle setting player-dbref/player-name since that can vary on connection.
 */
export const handleConnectionSuccess = () => {
    logDebug("Resetting failed count due to success.");
    clearConnectionTimeout();
    connectionFailures = 0;

    let channelsToJoin: string[] = [];
    for (const channelName in channels) {
        const channel = channels[channelName];
        if (channel && !channel.isChannelJoined()) channelsToJoin.push(channelName);
    }
    if (channelsToJoin.length > 0) sendSystemMessage('joinChannels', channelsToJoin);

}

//#endregion Connection Handling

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
 * Called internally to update connection state
 */
export const updateConnectionState = (newStatus: ConnectionState): void => {
    if (connectionState === newStatus) return;
    logDebug('Connection status changed to ' + newStatus + ' (from ' + connectionState + ')');
    connectionState = newStatus;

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

//#region Message and Channel Handling

/**
 * A lookup list of registered channels
 */
const channels: { [channelName: string]: Channel } = {};

/**
 * Attempts to parse the given JSON
 */
const tryToParseJson = (json: string | null): any => {
    if (!json) return null;
    try {
        return JSON.parse(json);
    } catch {
        logError("Couldn't parse the following JSON: " + json);
    }
}

/**
 * Used by the present connection to pass back a raw string for processing
 */
export const receivedStringFromConnection = (stringReceived: string): void => {
    if (stringReceived.indexOf('MSG') === 0) {
        let channel: string, message: string, data: any;
        try {
            let dataAsJson: string | null;
            [, channel, message, dataAsJson] = stringReceived.match(msgRegExp) || [null, '', '', null];
            data = tryToParseJson(dataAsJson);
        } catch (e) {
            logError("Failed to parse string as incoming channel message: " + stringReceived);
            console.log(e);
            return;
        }
        if (message === '') {
            logError("Incoming channel message had an empty message: " + stringReceived);
            return;
        }
        if (debug) console.log("[ << " + channel + "." + message + "] ", data);
        receivedChannelMessage(channel, message, data);
        return;
    }
    if (stringReceived.indexOf('SYS') === 0) {
        let message: string, data: any;
        try {
            let dataAsJson: string | null;
            [, message, dataAsJson] = stringReceived.match(sysRegExp) || [null, '', null];
            data = tryToParseJson(dataAsJson);
        } catch (e) {
            logError("Failed to parse string as incoming system message: " + stringReceived);
            return;
        }
        if (message === '') {
            logError("Incoming system message had an empty message: " + stringReceived);
            return;
        }
        if (debug) console.log("[ << " + message + "] ", data);
        receivedSystemMessage(message, data);
        return;
    }
    logError("Don't know what to do with the string: " + stringReceived);
};

export const sendChannelMessage = (channel: string, message: string, data: any): void => {
    if (!connection) {
        logDebug(`Attempt to send a channel message whilst not connected: ${channel}:${message}`);
        return;
    }
    if (debug) console.log("[ >> " + channel + "." + message + "] ", data);
    let parsedData: string = connection.encodeDataForConnection(data);
    let parsedMessage: string = ["MSG", channel, ',', message, ',', parsedData].join('');
    connection.sendString(parsedMessage);
}

const sendSystemMessage = (message: string, data: any): void => {
    if (!connection) {
        logDebug(`Attempt to send a system message whilst not connected: ${message}`);
        return;
    }
    if (debug) console.log("[ >> " + message + "] ", data);
    let parsedData: string = connection.encodeDataForConnection(data);
    let parsedMessage: string = ["SYS", message, ',', parsedData].join('');
    connection.sendString(parsedMessage);
}

const receivedSystemMessage = (message: string, data: any): void => {
    switch (message) {
        case 'joinedChannel':
            // Let the channel know it's joined, so it can process buffered items
            const channel = channels[data];
            if (channel) channel.channelConnected();
            else logError("Muck acknowledged joining a channel we weren't aware of! Channel: " + data);
            break;
        case 'notice':
            for (const callback of connectionErrorCallbacks) {
                try {
                    callback(data);
                } catch (e) {
                }
            }
            break;
        case 'test':
            logDebug("Mwi-Websocket Test message received. Data=" + data);
            break;
        case 'ping': //This is actually http only, websockets do it at a lower level
            sendSystemMessage('pong', data);
            break;
        default:
            logError("Unrecognized system message received: " + message);
    }
}

const receivedChannelMessage = (channelName: string, message: string, data: any): void => {
    const channel = channels[channelName];
    if (channel) channel.receiveMessage(message, data);
    else
        logError("Received message on channel we're not aware of! Channel = " + channelName);
}

/**
 * Returns a channel interface to talk to a channel, joining it if required.
 */
export const channel = (channelName: string): ChannelInterface => {
    if (channelName in channels) {
        const channel = channels[channelName];
        if (channel) return channel.interface;
    }
    logDebug('New Channel - ' + channelName);
    let newChannel: Channel = new Channel(channelName);
    channels[channelName] = newChannel;
    //Only send join request if we have a connection, as the connection process will also handle joins
    if (connectionState === ConnectionState.connected) sendSystemMessage('joinChannels', channelName);
    return newChannel.interface;
}

//#endregion Message and Channel Handling

//#region Player Handling

/**
 * Present player's database reference or null
 */
let playerDbref: number | null = null;

/**
 * Present player's name or null
 */
let playerName: string | null = null;

/**
 * Callbacks to be notified when the player gets changed
 */
let playerChangedCallbacks: PlayerChangedCallback[] = [];

/**
 * Register a callback to be notified when the active player changes
 * Will be called with (playerDbref, playerName).
 */
export const onPlayerChanged = (callback: PlayerChangedCallback): void => {
    playerChangedCallbacks.push(callback);
}

/**
 * Called internally to update player.
 */
export const updatePlayer = (newDbref: number | null, newName: string | null): void => {
    if (playerDbref === newDbref && playerName === newName) return;
    playerDbref = newDbref;
    playerName = newName;
    logDebug("Player updated: " + newName + '(' + newDbref + ')');
    for (const callback of playerChangedCallbacks) {
        try {
            callback(newDbref, newName);
        } catch (e) {

        }
    }
}

/**
 * Name of the present player. Empty string if no player.
 */
export const getPlayerName = (): string | null => {
    return playerName;
}

/**
 * Dbref of player represented as a number. -1 if no player.
 */
export const getPlayerDbref = (): number | null => {
    return playerDbref;
}

/**
 * Utility function to return whether a player exists
 */
export const isPlayerSet = (): boolean => {
    return playerDbref !== null;
}

//#endregion Player Handling


//#region System Notification handling

/**
 * Callbacks for when the system wants to send a notification
 */
let systemNotificationCallbacks: SystemNotificationCallback[] = [];

/**
 * Register a callback to be notified when there's a system notification
 */
export const onSystemNotification = (callback: SystemNotificationCallback): void => {
    systemNotificationCallbacks.push(callback);
}

//#endregion

//#region Error handling

/**
 * Callbacks to be notified when something goes wrong
 */
let connectionErrorCallbacks: ConnectionErrorCallback[] = [];

/**
 * Register a callback to be notified when there's an error
 */
export const onError = (callback: ConnectionErrorCallback): void => {
    connectionErrorCallbacks.push(callback);
}

/**
 * Called when there's an error we also want to send onto users of the library
 */
const dispatchError = (error: string): void => {
    logError("(dispatched) " + error);
    for (const callback of connectionErrorCallbacks) {
        try {
            callback(error);
        } catch (e) {
            // Not doing anything if a provided callback failed
        }
    }
}
//#endregion Error handling

/**
 * The bridge we'll pass to the connection so it can talk back to us
 */
let connectionBridge: ConnectionCoreBridge = {
    logDebug: logDebug,
    logError: logError,
    dispatchError: dispatchError,
    handleConnectionSuccess: handleConnectionSuccess,
    handleConnectionFailure: handleConnectionFailure,
    receivedStringFromConnection: receivedStringFromConnection,
    updateConnectionState: updateConnectionState,
    updatePlayer: updatePlayer
};

logDebug("Loaded...");