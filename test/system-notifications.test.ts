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