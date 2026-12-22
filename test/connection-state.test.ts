import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {ConnectionState} from "../src";
import Core from "../src/core";

let websocket: Core;

beforeEach(() => {
    // Ensure each test uses a fresh instance
    websocket = new Core();
});

afterEach(() => {
    vi.useRealTimers();
});

describe("Connection State Hooks", () => {
    it("should call with current state on registering", () => {
        const callback = vi.fn();

        websocket.onConnectionStateChanged(callback);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(ConnectionState.disconnected);

    });

    it("should call with new state on change", () => {
        const callback = vi.fn();

        websocket.onConnectionStateChanged(callback);
        // Registered callbacks are called immediately with the current state, so need to check and reset.
        expect(callback).toHaveBeenCalledWith(ConnectionState.disconnected);
        callback.mockClear();
        websocket.updateConnectionState(ConnectionState.connected);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(ConnectionState.connected);
    });

    it("reports connection lifecycle states as expected", () => {
        vi.useFakeTimers();
        const states: ConnectionState[] = [];

        websocket.onConnectionStateChanged((state) => states.push(state));
        websocket.init({faker: true});
        vi.runAllTimers();
        websocket.shutdown();

        expect(states).toEqual([
            ConnectionState.disconnected,
            ConnectionState.connecting,
            ConnectionState.connected,
            ConnectionState.shutdown
        ]);
    });

    it("reports queued, connecting, and connected states during a retry", () => {
        vi.useFakeTimers();
        const states: ConnectionState[] = [];
        const errorCallback = vi.fn();
        vi.spyOn(websocket, "logError").mockImplementation(() => {});

        websocket.onConnectionStateChanged((state) => states.push(state));
        websocket.onError(errorCallback);
        websocket.init({faker: true});
        vi.runAllTimers();

        websocket.handleConnectionFailure("temporary connection failure", false);

        expect(errorCallback).toHaveBeenCalledOnce();
        expect(errorCallback).toHaveBeenCalledWith("temporary connection failure");
        expect(websocket.getConnectionState()).toBe(ConnectionState.queued);
        expect(states).toEqual([
            ConnectionState.disconnected,
            ConnectionState.connecting,
            ConnectionState.connected,
            ConnectionState.queued
        ]);

        vi.advanceTimersByTime(websocket.nextReconnectDelay() - 1);
        expect(websocket.getConnectionState()).toBe(ConnectionState.queued);

        vi.advanceTimersByTime(1);
        expect(websocket.getConnectionState()).toBe(ConnectionState.connected);
        expect(websocket.connectionFailures).toBe(0);
        expect(states).toEqual([
            ConnectionState.disconnected,
            ConnectionState.connecting,
            ConnectionState.connected,
            ConnectionState.queued,
            ConnectionState.connecting,
            ConnectionState.connected
        ]);
    });

});