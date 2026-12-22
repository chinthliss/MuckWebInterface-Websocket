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