import {afterEach, describe, expect, it, vi} from "vitest";
import websocket, {ConnectionState} from "../src";

describe("Core Functionality", () => {
    afterEach(() => {
        websocket.stop();
        vi.useRealTimers();
    });

    it("Starts successfully", () => {
        vi.useFakeTimers();
        websocket.start({faked: true});
        vi.runAllTimers();

        expect(websocket.getConnectionState()).toBe(ConnectionState.connected);
    });
});