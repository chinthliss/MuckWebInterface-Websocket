import {type ConnectionCoreBridge, type ConnectionOptions, ConnectionState} from "./defs";
import Connection from "./connection";

/**
 * A fake connection for testing purposes
 */
export default class ConnectionFaker extends Connection {

    constructor(coreBridge: ConnectionCoreBridge, options: ConnectionOptions = {}) {
        super(coreBridge, options);
    }

    connect(): void {
        this.core.updateConnectionState(ConnectionState.connected);
        this.core.handleConnectionSuccess();
        this.core.updatePlayer(1, 'TestPlayer');
    }

    disconnect(): void {

    }

    /**
     * Additional function to allow the faker to send text with the same formatting the muck does
     */
    static encodeDataForConnection(data: any): string {
        if (typeof data === 'undefined') return '';

        let json: string = JSON.stringify(data);
        // Attempt to try to replace certain Unicode special characters with ANSI ones.
        // Note that we're already JSON so any replacements must take that into account
        json = json
            .replace(/[\u2018\u2019\u201A]/g, "'") // Single-quotes
            .replace(/[\u201C\u201D\u201E]/g, '\\"') // Double-quotes
            .replace(/\u2026/g, "...") // Ellipsis
            .replace(/[\u2013\u2014]/g, "-") // Dash
            .replace(/\u02C6/g, "^")
            .replace(/\u2039/g, "<")
            .replace(/\u203A/g, ">")
            .replace(/[\u02DC\u00A0]/g, " ")
        return json;
    }

    sendString(stringToSend: string): void {

        if (stringToSend.startsWith('SYS')) {
            let [message, data] = stringToSend.split(',', 2);
            message = message ? message.slice(3) : '';
            data = data ? JSON.parse(data) : {};
            //Respond to join requests as if joined
            if (message === 'joinChannels') {
                setTimeout(() => this.core.receivedStringFromConnection('SYSjoinedChannel,' + ConnectionFaker.encodeDataForConnection(data)));

            }
        }

        if (stringToSend.startsWith('MSG')) {
            let [channel, message, data] = stringToSend.split(',', 3);
            channel = channel ? channel.slice(3) : '';
            data = data ? JSON.parse(data) : {};
            //Reflect anything that has 'reflect' as the message
            if (message === 'reflect') {
                setTimeout(() => this.core.receivedStringFromConnection('MSG' + channel + ',reflected,' + ConnectionFaker.encodeDataForConnection(data)));
            }
        }
    }

}