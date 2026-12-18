import {
    ConnectionState,
    ConnectionOptions,
    ConnectionStateChangedCallback
} from "./defs";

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
 * Returns the present connection state.
 */
export const getConnectionState = (): ConnectionState => {
    return connectionState;
}

//#endregion Connection State Handling