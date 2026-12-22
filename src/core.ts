import {
    type ConnectionCoreBridge,
    type ConnectionErrorCallback,
    type ConnectionOptions,
    ConnectionState,
    type ConnectionStateChangedCallback,
    type PlayerChangedCallback,
    type SystemNotificationCallback
} from "./defs";
import Connection from "./connection";
import ConnectionFaker from "./connection-faker";
import ConnectionWebSocket from "./connection-websocket";
import type ChannelInterface from "./channel-interface";
import Channel from "./channel";

export default class Core {
    /**
     * Message in the form MSG<Channel>,<Message>,<Data>
     */
    static msgRegExp: RegExp = /MSG(.*?),(.*?),(.*)/;

    /**
     * System message in the form SYS<Message>,<Data>
     */
    static sysRegExp: RegExp = /SYS(.*?),(.*)/;

    /**
     * Maximum connection retry delay (in milliseconds)
     */
    static maxConnectionDelay = 30000;

    /**
     * Whether debug mode is on
     */
    debug: boolean = false;

    /**
     * The bridge we'll pass to the connection so it can talk back to us
     */
    connectionBridge: ConnectionCoreBridge;

    /**
     * Utility function to format debug lines and omit if disabled
     */
    logDebug = (message: string): void => {
        if (this.debug) console.log("Mwi-Websocket DEBUG: " + message);
    }

    /**
     * Utility function to format errors
     */
    logError = (message: string): void => {
        console.error("Mwi-Websocket ERROR: " + message);
    }

    constructor() {
        this.connectionBridge = {
            logDebug: this.logDebug,
            logError: this.logError,
            dispatchError: this.dispatchError,
            dispatchSystemNotification: this.dispatchSystemNotification,
            handleConnectionSuccess: this.handleConnectionSuccess,
            handleConnectionFailure: this.handleConnectionFailure,
            receivedStringFromConnection: this.receivedStringFromConnection,
            updateConnectionState: this.updateConnectionState,
            updatePlayer: this.updatePlayer
        };
        this.logDebug("Loaded...");
    };

    init(options: ConnectionOptions) {
        if (options.faker)
            this.connection = new ConnectionFaker(this.connectionBridge, options);
        else
            this.connection = new ConnectionWebSocket(this.connectionBridge, options)
        if (options.debug)
            this.debug = true;
        this.queueConnection(false);
    };

    /**
     * Enables or disables printing debug information into the console
     */
    setDebug = (trueOrFalse: boolean): void => {
        this.debug = trueOrFalse;
        console.log("Console logging " + (trueOrFalse ? "Enabled" : "Disabled") + ".");
    }

    //#region Connection Handling

    /**
     * Our presently configured connection object. Only set if active.
     */
    connection: Connection | null = null;

    /**
     * Timeout mostly used to ensure we don't have multiple connection attempts
     */
    queuedConnectionTimeout: ReturnType<typeof setTimeout> | null = null;

    /**
     * Number of failed attempts, so we can slow down on the retries over time
     */
    connectionFailures: number = 0;

    /**
     * Utility function to unset any current connection timeout
     */
    clearConnectionTimeout = () => {
        if (this.queuedConnectionTimeout) {
            this.logDebug("Cancelling queued connection timeout");
            clearTimeout(this.queuedConnectionTimeout);
            this.queuedConnectionTimeout = null;
        }
    }

    /**
     * Get the amount of time (in milliseconds) to wait before reconnecting
     */
    nextReconnectDelay = (): number => {
        return Math.pow(2, (this.connectionFailures - 1)) * 1000
    }
    /**
     * Used as entry point for both new connections and reconnects
     */
    queueConnection = (useDelay: boolean = true) => {
        if (this.queuedConnectionTimeout) return; // Already queued
        if (!this.connection) {
            this.logError("Attempt to queue the next connection when no connection has been configured.");
            throw "Attempt to queue the next connection when no connection has been configured.";
        }
        let delay = 0;
        // Try after 1s, 2s, 4s, 8s, etc up to max delay, if this isn't the first connection failure.
        if (useDelay && this.connectionFailures) delay = Math.min(Core.maxConnectionDelay, this.nextReconnectDelay());
        this.queuedConnectionTimeout = setTimeout(this.connect, delay);
        if (delay) {
            this.updateConnectionState(ConnectionState.queued);
            this.logDebug(`Queueing connection for ${delay}ms`);
        } else {
            // Need to set it manually here for order, as the connection won't do it until it triggers
            this.updateConnectionState(ConnectionState.connecting);
            this.logDebug(`Connecting immediately`);
        }
    }

    /**
     * Start a connection attempt on the currently configured connection
     * This should only be run through queueConnection
     */
    connect = () => {
        if (!this.connection) {
            this.logError("Attempt to start a connection when it hasn't been configured yet.");
            throw "Attempt to start a connection when it hasn't been configured yet."
        }
        this.logDebug("Starting connection.");
        this.updateConnectionState(ConnectionState.connecting);
        this.connection.connect();
    }

    /**
     * Shutdown and delete the connection completely. Will stop any further attempts to connect.
     */
    shutdown = () => {
        if (!this.connection) {
            this.logDebug("Attempt to stop a connection when there isn't one.");
            return;
        }
        this.logDebug("Stopping connection.");
        this.clearConnectionTimeout();
        this.updateConnectionState(ConnectionState.shutdown);
        this.updatePlayer(null, null);
        for (const channelName in this.channels) {
            const channel = this.channels[channelName];
            if (channel) channel.channelDisconnected()
        }
        this.connection.disconnect();
        this.connection = null;
    }

    /**
     * Called by the connection. If the fault wasn't fatal, a reconnect is queued.
     */
    handleConnectionFailure = (errorMessage: string, fatal: boolean = false): void => {
        this.clearConnectionTimeout(); // If the connection failed, it definitely isn't pending
        this.connectionFailures++;
        this.dispatchError(errorMessage);

        if (!this.connection) return; // Connection has already stopped
        // Start again unless the problem was fatal
        if (fatal) {
            this.logError("Fatal connection error - cancelling any further attempt to connect.");
            stop();
        } else {
            this.queueConnection()
        }
        // Ensure internal notifications come after the more important connection ones
        this.updatePlayer(null, null);
        for (const channelName in this.channels) {
            const channel = this.channels[channelName];
            if (channel) channel.channelDisconnected();
        }

    }

    /**
     * Called by the connection. Also stops any queued connections and resets failed count.
     * Does not handle setting player-dbref/player-name since that can vary on connection.
     */
    handleConnectionSuccess = () => {
        this.logDebug("Resetting failed count due to success.");
        this.clearConnectionTimeout();
        this.connectionFailures = 0;

        let channelsToJoin: string[] = [];
        for (const channelName in this.channels) {
            const channel = this.channels[channelName];
            if (channel && !channel.isChannelJoined()) channelsToJoin.push(channelName);
        }
        if (channelsToJoin.length > 0) this.sendSystemMessage('joinChannels', channelsToJoin);

    }

    //#endregion Connection Handling

    //#region Connection State Handling

    /**
     * Current connection status
     */
    connectionState: ConnectionState = ConnectionState.disconnected;

    /**
     * Callbacks to be notified when the connection status gets changed
     */
    connectionStateChangedCallbacks: ConnectionStateChangedCallback[] = [];

    /**
     * Registers a new callback that'll be informed of changes to the connection status.
     * The passed callback will immediately be called with the present status too.
     */
    onConnectionStateChanged = (callback: ConnectionStateChangedCallback): void => {
        this.connectionStateChangedCallbacks.push(callback);
        callback(this.connectionState);
    }

    /**
     * Called internally to update connection state
     */
    updateConnectionState = (newStatus: ConnectionState): void => {
        if (this.connectionState === newStatus) return;
        this.logDebug('Connection status changed to ' + newStatus + ' (from ' + this.connectionState + ')');
        this.connectionState = newStatus;

        //Callbacks
        for (const callback of this.connectionStateChangedCallbacks) {
            try {
                callback(newStatus);
            } catch (e) {

            }
        }
    };

    /**
     * Returns the present connection state.
     */
    getConnectionState = (): ConnectionState => {
        return this.connectionState;
    }

    //#endregion Connection State Handling

    //#region Message and Channel Handling

    /**
     * A lookup list of registered channels
     */
    channels: { [channelName: string]: Channel } = {};

    /**
     * Attempts to parse the given JSON
     */
    tryToParseJson = (json: string | null): any => {
        if (!json) return null;
        try {
            return JSON.parse(json);
        } catch {
            this.logError("Couldn't parse the following JSON: " + json);
        }
    }

    /**
     * Used by the present connection to pass back a raw string for processing
     */
    receivedStringFromConnection = (stringReceived: string): void => {
        if (stringReceived.indexOf('MSG') === 0) {
            let channel: string, message: string, data: any;
            try {
                let dataAsJson: string | null;
                [, channel, message, dataAsJson] = stringReceived.match(Core.msgRegExp) || [null, '', '', null];
                data = this.tryToParseJson(dataAsJson);
            } catch (e) {
                this.logError("Failed to parse string as incoming channel message: " + stringReceived);
                console.log(e);
                return;
            }
            if (message === '') {
                this.logError("Incoming channel message had an empty message: " + stringReceived);
                return;
            }
            if (this.debug) console.log("[ << " + channel + "." + message + "] ", data);
            this.receivedChannelMessage(channel, message, data);
            return;
        }
        if (stringReceived.indexOf('SYS') === 0) {
            let message: string, data: any;
            try {
                let dataAsJson: string | null;
                [, message, dataAsJson] = stringReceived.match(Core.sysRegExp) || [null, '', null];
                data = this.tryToParseJson(dataAsJson);
            } catch (e) {
                this.logError("Failed to parse string as incoming system message: " + stringReceived);
                return;
            }
            if (message === '') {
                this.logError("Incoming system message had an empty message: " + stringReceived);
                return;
            }
            if (this.debug) console.log("[ << " + message + "] ", data);
            this.receivedSystemMessage(message, data);
            return;
        }
        this.logError("Don't know what to do with the string: " + stringReceived);
    };

    sendChannelMessage = (channel: string, message: string, data: any): void => {
        if (!this.connection) {
            this.logDebug(`Attempt to send a channel message whilst not connected: ${channel}:${message}`);
            return;
        }
        if (this.debug) console.log("[ >> " + channel + "." + message + "] ", data);
        let parsedData: string = Connection.encodeDataForConnection(data);
        let parsedMessage: string = ["MSG", channel, ',', message, ',', parsedData].join('');
        this.connection.sendString(parsedMessage);
    }

    sendSystemMessage = (message: string, data: any): void => {
        if (!this.connection) {
            this.logDebug(`Attempt to send a system message whilst not connected: ${message}`);
            return;
        }
        if (this.debug) console.log("[ >> " + message + "] ", data);
        let parsedData: string = Connection.encodeDataForConnection(data);
        let parsedMessage: string = ["SYS", message, ',', parsedData].join('');
        this.connection.sendString(parsedMessage);
    }

    receivedSystemMessage = (message: string, data: any): void => {
        switch (message) {
            case 'joinedChannel':
                // Let the channel know it's joined, so it can process buffered items
                const channel = this.channels[data];
                if (channel) channel.channelConnected();
                else this.logError("Muck acknowledged joining a channel we weren't aware of! Channel: " + data);
                break;
            case 'notice':
                this.dispatchSystemNotification(data)
                break;
            case 'test':
                this.logDebug("Mwi-Websocket Test message received. Data=" + data);
                break;
            /*
        case 'ping': //This is actually http only, websockets do it at a lower level
            this.sendSystemMessage('pong', data);
            break;
             */
            default:
                this.logError("Unrecognized system message received: " + message);
        }
    }

    receivedChannelMessage = (channelName: string, message: string, data: any): void => {
        const channel = this.channels[channelName];
        if (channel) channel.receiveMessage(message, data);
        else
            this.logError("Received message on channel we're not aware of! Channel = " + channelName);
    }

    /**
     * Returns a channel interface to talk to a channel, joining it if required.
     */
    channel = (channelName: string): ChannelInterface => {
        if (channelName in this.channels) {
            const channel = this.channels[channelName];
            if (channel) return channel.interface;
        }
        this.logDebug('New Channel - ' + channelName);
        let newChannel: Channel = new Channel(this, channelName);
        this.channels[channelName] = newChannel;
        //Only send join request if we have a connection, as the connection process will also handle joins
        if (this.connectionState === ConnectionState.connected) this.sendSystemMessage('joinChannels', channelName);
        return newChannel.interface;
    }

    //#endregion Message and Channel Handling

    //#region Player Handling

    /**
     * Present player's database reference or null
     */
    playerDbref: number | null = null;

    /**
     * Present player's name or null
     */
    playerName: string | null = null;

    /**
     * Callbacks to be notified when the player gets changed
     */
    playerChangedCallbacks: PlayerChangedCallback[] = [];

    /**
     * Register a callback to be notified when the active player changes
     * Will be called with (playerDbref, playerName).
     */
    onPlayerChanged = (callback: PlayerChangedCallback): void => {
        this.playerChangedCallbacks.push(callback);
    }

    /**
     * Called internally to update player.
     */
    updatePlayer = (newDbref: number | null, newName: string | null): void => {
        if (this.playerDbref === newDbref && this.playerName === newName) return;
        this.playerDbref = newDbref;
        this.playerName = newName;
        this.logDebug("Player updated: " + newName + '(' + newDbref + ')');
        for (const callback of this.playerChangedCallbacks) {
            try {
                callback(newDbref, newName);
            } catch (e) {

            }
        }
    }

    /**
     * Name of the present player or null if no player is set
     */
    getPlayerName = (): string | null => {
        return this.playerName;
    }

    /**
     * Dbref of player represented as a number or null if no player is set
     */
    getPlayerDbref = (): number | null => {
        return this.playerDbref;
    }

    /**
     * Utility function to return whether a player exists
     */
    isPlayerSet = (): boolean => {
        return this.playerDbref !== null;
    }

    //#endregion Player Handling

    //#region System Notification handling

    /**
     * Callbacks for when the system wants to send a notification
     */
    systemNotificationCallbacks: SystemNotificationCallback[] = [];

    /**
     * Register a callback to be notified when there's a system notification
     */
    onSystemNotification = (callback: SystemNotificationCallback): void => {
        this.systemNotificationCallbacks.push(callback);
    }

    dispatchSystemNotification = (notification: string): void => {
        this.logDebug("System Notification: " + notification);
        for (const callback of this.systemNotificationCallbacks) {
            try {
                callback(notification);
            } catch (e) {
                // Not doing anything if a provided callback failed
            }
        }
    }
    //#endregion

    //#region Error handling

    /**
     * Callbacks to be notified when something goes wrong
     */
    connectionErrorCallbacks: ConnectionErrorCallback[] = [];

    /**
     * Register a callback to be notified when there's an error
     */
    onError = (callback: ConnectionErrorCallback): void => {
        this.connectionErrorCallbacks.push(callback);
    }

    /**
     * Called when there's an error we also want to send onto users of the library
     */
    dispatchError = (error: string): void => {
        this.logError("(dispatched) " + error);
        for (const callback of this.connectionErrorCallbacks) {
            try {
                callback(error);
            } catch (e) {
                // Not doing anything if a provided callback failed
            }
        }
    }
    //#endregion Error handling
}