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

    sendString(stringToSend: string): void {

        if (stringToSend.startsWith('SYS')) {
            let [message, data] = stringToSend.split(',', 2);
            message = message ? message.slice(3) : '';
            data = data ? JSON.parse(data) : {};
            //Respond to join requests as if joined
            if (message === 'joinChannels') {
                setTimeout(() => this.core.receivedStringFromConnection('SYSjoinedChannel,' + Connection.encodeDataForConnection(data)));

            }
        }

        if (stringToSend.startsWith('MSG')) {
            let [channel, message, data] = stringToSend.split(',', 3);
            channel = channel ? channel.slice(3) : '';
            data = data ? JSON.parse(data) : {};
            //Reflect anything that has 'reflect' as the message
            if (message === 'reflect') {
                setTimeout(() => this.core.receivedStringFromConnection('MSG' + channel + ',reflected,' + Connection.encodeDataForConnection(data)));
            }
        }
    }

}