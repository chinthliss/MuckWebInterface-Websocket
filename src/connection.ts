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
     * Send a string over the connection
     */
    abstract sendString(stringToSend: string): void;

}