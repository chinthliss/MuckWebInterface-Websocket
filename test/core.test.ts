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