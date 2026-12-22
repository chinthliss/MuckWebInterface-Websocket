import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import Core from "../src/core";

let websocket: Core;

beforeEach(() => {
    // Ensure each test uses a fresh instance
    websocket = new Core();
});

afterEach(() => {
    vi.useRealTimers();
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
        vi.spyOn(websocket, "logError").mockImplementation(() => {});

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