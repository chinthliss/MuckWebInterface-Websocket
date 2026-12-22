import type {ConnectionCoreBridge, ConnectionOptions} from "./defs";

export default abstract class Connection {

    /**
     * The interface this connection uses to send things back to the core process
     */
    core: ConnectionCoreBridge;

    /**
     * The options passed in to the constructor
     */
    connectionOptions: ConnectionOptions;

    protected constructor(coreBridge: ConnectionCoreBridge, options: ConnectionOptions = {}) {
        this.core = coreBridge;
        this.connectionOptions = options;
    }

    /**
     * Start up the connection
     */
    abstract connect(): void;

    /**
     * Stop the connection
     */
    abstract disconnect(): void;

    /**
     * Handle special characters the muck doesn't support.
     * Static for testing purposes.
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

    /**
     * Send a string over the connection
     */
    abstract sendString(stringToSend: string): void;

}