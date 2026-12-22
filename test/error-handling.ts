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

describe('Error Hooks', () => {
    it("notifies registered error callbacks", () => {
        const callback = vi.fn();
        const error = "connection failed";
        vi.spyOn(websocket, "logError").mockImplementation(() => {});

        websocket.onError(callback);
        websocket.dispatchError(error);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(error);
    });

    it("notifies all registered error callbacks", () => {
        const firstCallback = vi.fn();
        const secondCallback = vi.fn();
        const error = "connection failed";
        vi.spyOn(websocket, "logError").mockImplementation(() => {});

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
        vi.spyOn(websocket, "logError").mockImplementation(() => {});

        websocket.onError(throwingCallback);
        websocket.onError(callback);
        websocket.dispatchError(error);

        expect(throwingCallback).toHaveBeenCalledOnce();
        expect(throwingCallback).toHaveBeenCalledWith(error);
        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(error);
    });
});