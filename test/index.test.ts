import { describe, expect, it } from 'vitest';
import {helloWorld} from "../src";

describe('helloWorld', () => {
    it('returns a basic hello world', () => {
        expect(helloWorld()).toBe('Hello World!');
    });
});