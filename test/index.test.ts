import {beforeEach, afterEach, describe, expect, it, vi} from "vitest";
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
        const core = new Core();
        expect(core.getConnectionState()).toBe(ConnectionState.disconnected);
    });

    it("starts successfully", () => {
        vi.useFakeTimers();
        websocket.init({faker: true});
        vi.runAllTimers();
        expect(websocket.getConnectionState()).toBe(ConnectionState.connected);
    });

    it('stops successfully', () => {
        vi.useFakeTimers();
        websocket.init({ faker: true });
        vi.runAllTimers();
        websocket.shutdown();
        expect (websocket.getConnectionState()).to.equal(ConnectionState.shutdown);
    });

    it("notifies registered connection state callbacks", () => {
        const callback = vi.fn();

        websocket.onConnectionStateChanged(callback);
        // Registered callbacks are called immediately with the current state, so need to check and reset.
        expect(callback).toHaveBeenCalledWith(ConnectionState.disconnected);
        callback.mockClear();
        websocket.updateConnectionState(ConnectionState.connected);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(ConnectionState.connected);
    });

    it("notifies registered error callbacks", () => {
        const callback = vi.fn();
        const error = "connection failed";

        websocket.onError(callback);
        websocket.dispatchError(error);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(error);
    });

    it("notifies registered system notification callbacks", () => {
        const callback = vi.fn();
        const notification = "system notification";

        websocket.onSystemNotification(callback);
        websocket.dispatchSystemNotification(notification);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(notification);
    });

    it("handles player change notifications as expected", () => {
        expect(websocket.getPlayerDbref()).toBeNull();
        expect(websocket.getPlayerName()).toBeNull();
        expect(websocket.isPlayerSet()).toBeFalsy();

        const callback = vi.fn();
        const newPlayerDbref = 1;
        const newPlayerName = 'test';

        websocket.onPlayerChanged(callback);
        websocket.updatePlayer(newPlayerDbref, newPlayerName);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(newPlayerDbref, newPlayerName);
        expect(websocket.getPlayerDbref()).toBe(newPlayerDbref);
        expect(websocket.getPlayerName()).toBe(newPlayerName);
        expect(websocket.isPlayerSet()).toBeTruthy();

    });

});

describe("Data Encoding", () => {
    it('ensures non-ANSI single quotes get converted', () => {
        let originalValue = '\u2018\u2019\u201A';
        let json  = Connection.encodeDataForConnection(originalValue);
        expect(json).to.equal("\"'''\"");
        expect(JSON.parse(json)).toBeTypeOf('string');
    });

    it('ensure non-ANSI double quotes get converted', () => {
        let originalValue = '\u201C\u201D\u201E';
        let json  = Connection.encodeDataForConnection(originalValue);
        expect(json).to.equal('"\\"\\"\\""');
        expect(JSON.parse(json)).toBeTypeOf('string');
    });

});