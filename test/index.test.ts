import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {ConnectionState} from "../src";
import Core from "../src/core";
import Connection from "../src/connection";

let websocket: Core;

beforeEach(() => {
    // Ensure each test uses a fresh instance
    websocket = new Core();
});

afterEach(() => {
    vi.useRealTimers();
});

describe("Core Functionality", () => {

    it("is in the expected state at startup.", () => {
        expect(websocket.getConnectionState()).toBe(ConnectionState.disconnected);
    });

    it("starts successfully", () => {
        vi.useFakeTimers();
        websocket.init({faker: true});
        vi.runAllTimers();
        expect(websocket.getConnectionState()).toBe(ConnectionState.connected);
    });

    it('stops successfully', () => {
        vi.useFakeTimers();
        websocket.init({faker: true});
        vi.runAllTimers();
        websocket.shutdown();
        expect(websocket.getConnectionState()).toBe(ConnectionState.shutdown);
    });

});

describe("Data Encoding", () => {
    it('ensures non-ANSI single quotes get converted', () => {
        let originalValue = '\u2018\u2019\u201A';
        let json = Connection.encodeDataForConnection(originalValue);
        expect(json).toBe("\"'''\"");
    });

    it('ensure non-ANSI double quotes get converted', () => {
        let originalValue = '\u201C\u201D\u201E';
        let json = Connection.encodeDataForConnection(originalValue);
        expect(json).toBe('"\\"\\"\\""');
    });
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

describe('Error Hooks', () => {
    it("notifies registered error callbacks", () => {
        const callback = vi.fn();
        const error = "connection failed";

        websocket.onError(callback);
        websocket.dispatchError(error);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(error);
    });

    it("notifies all registered error callbacks", () => {
        const firstCallback = vi.fn();
        const secondCallback = vi.fn();
        const error = "connection failed";

        websocket.onError(firstCallback);
        websocket.onError(secondCallback);
        websocket.dispatchError(error);

        expect(firstCallback).toHaveBeenCalledOnce();
        expect(firstCallback).toHaveBeenCalledWith(error);
        expect(secondCallback).toHaveBeenCalledOnce();
        expect(secondCallback).toHaveBeenCalledWith(error);
    });

    it("continues notifying callbacks when one throws", () => {
        const throwingCallback = vi.fn(() => {
            throw new Error("callback failed");
        });
        const callback = vi.fn();
        const error = "connection failed";

        websocket.onError(throwingCallback);
        websocket.onError(callback);
        websocket.dispatchError(error);

        expect(throwingCallback).toHaveBeenCalledOnce();
        expect(throwingCallback).toHaveBeenCalledWith(error);
        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(error);
    });
});

describe('System Notification Hooks', () => {
    it("notifies registered system notification callbacks", () => {
        const callback = vi.fn();
        const notification = "system notification";

        websocket.onSystemNotification(callback);
        websocket.dispatchSystemNotification(notification);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(notification);
    });

    it("notifies all registered system notification callbacks", () => {
        const firstCallback = vi.fn();
        const secondCallback = vi.fn();
        const notice = "Notice!";

        websocket.onSystemNotification(firstCallback);
        websocket.onSystemNotification(secondCallback);
        websocket.dispatchSystemNotification(notice);

        expect(firstCallback).toHaveBeenCalledOnce();
        expect(firstCallback).toHaveBeenCalledWith(notice);
        expect(secondCallback).toHaveBeenCalledOnce();
        expect(secondCallback).toHaveBeenCalledWith(notice);
    });

    it("continues notifying callbacks when one throws", () => {
        const throwingCallback = vi.fn(() => {
            throw new Error("callback failed");
        });
        const callback = vi.fn();
        const notice = "Notice!";

        websocket.onSystemNotification(throwingCallback);
        websocket.onSystemNotification(callback);
        websocket.dispatchSystemNotification(notice);

        expect(throwingCallback).toHaveBeenCalledOnce();
        expect(throwingCallback).toHaveBeenCalledWith(notice);
        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(notice);
    });
});

describe('Player Change Hooks', () => {
    it("handles updating the player and notifying as expected", () => {
        expect(websocket.getPlayerDbref()).toBeNull();
        expect(websocket.getPlayerName()).toBeNull();
        expect(websocket.isPlayerSet()).toBe(false);

        const callback = vi.fn();
        const newPlayerDbref = 1;
        const newPlayerName = 'test';

        websocket.onPlayerChanged(callback);
        websocket.updatePlayer(newPlayerDbref, newPlayerName);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(newPlayerDbref, newPlayerName);
        expect(websocket.getPlayerDbref()).toBe(newPlayerDbref);
        expect(websocket.getPlayerName()).toBe(newPlayerName);
        expect(websocket.isPlayerSet()).toBe(true);
    });

    it("handles clearing the player and notifying as expected", () => {
        const newPlayerDbref = 1;
        const newPlayerName = 'test';
        websocket.updatePlayer(newPlayerDbref, newPlayerName);

        const callback = vi.fn();
        websocket.onPlayerChanged(callback);
        websocket.updatePlayer(null, null);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(null, null);
        expect(websocket.getPlayerDbref()).toBe(null);
        expect(websocket.getPlayerName()).toBe(null);
        expect(websocket.isPlayerSet()).toBe(false);
    });

    it("clears the player after shutdown", () => {
        vi.useFakeTimers();
        websocket.init({faker: true});
        vi.runAllTimers();
        websocket.updatePlayer(1, 'test');

        const callback = vi.fn();
        websocket.onPlayerChanged(callback);
        websocket.shutdown();

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(null, null);
        expect(websocket.getPlayerDbref()).toBeNull();
        expect(websocket.getPlayerName()).toBeNull();
        expect(websocket.isPlayerSet()).toBe(false);
    });

    it("clears the player after a connection failure", () => {
        vi.useFakeTimers();
        websocket.init({faker: true});
        vi.runAllTimers();
        websocket.updatePlayer(1, 'test');

        const callback = vi.fn();
        websocket.onPlayerChanged(callback);
        websocket.handleConnectionFailure("connection failure", false);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(null, null);
        expect(websocket.getPlayerDbref()).toBeNull();
        expect(websocket.getPlayerName()).toBeNull();
        expect(websocket.isPlayerSet()).toBe(false);

        websocket.shutdown();
    });

});

describe('Channels and Channel-based Messages', () => {

    it('should be able to request a channel interface', () => {
        const channel = websocket.channel('test');

        expect(channel.name()).toBe('test');
    });

    it('should get the same channel interface on a second request', () => {
        const firstChannel = websocket.channel('test');
        const secondChannel = websocket.channel('test');

        expect(firstChannel).toBe(secondChannel);
    });

    it('should be able to send and receive messages on a channel', () => {
        vi.useFakeTimers();
        websocket.init({faker: true});
        const channel = websocket.channel('test');
        const data = {value: 'test'};
        const sendChannelMessage = vi.spyOn(websocket, 'sendChannelMessage');
        const receiveChannelMessage = vi.spyOn(websocket, 'receivedChannelMessage');

        channel.send('reflect', data);
        vi.runAllTimers();

        expect(sendChannelMessage).toHaveBeenCalledOnce();
        expect(sendChannelMessage).toHaveBeenCalledWith('test', 'reflect', data);
        expect(receiveChannelMessage).toHaveBeenCalledOnce();
        expect(receiveChannelMessage).toHaveBeenCalledWith('test', 'reflected', data);
    });

    it('should be able to use a monitor callback', () => {
        vi.useFakeTimers();
        websocket.init({faker: true});
        const channel = websocket.channel('test');
        const callback = vi.fn();

        channel.any(callback);
        channel.send('reflect');
        vi.runAllTimers();

        expect(callback).toHaveBeenCalledTimes(2); // Both directions should have triggered
    });

    it('should queue messages before connection', () => {
        const channel = websocket.channel('test');
        const actualChannel = websocket.channels['test'];
        expect(actualChannel?.joiningMessageBuffer).toHaveLength(0);

        channel.send('test');

        expect(actualChannel?.joiningMessageBuffer).toHaveLength(1);
    });

    it('should send queued messages after connection', () => {
        vi.useFakeTimers();
        const callback = vi.fn();
        const channel = websocket.channel('test');
        const actualChannel = websocket.channels['test'];
        channel.on('reflected', callback);
        channel.send('reflect');

        websocket.init({faker: true});
        vi.runAllTimers();

        expect(actualChannel?.joiningMessageBuffer).toHaveLength(0);
        expect(callback).toHaveBeenCalledOnce();
    });

});