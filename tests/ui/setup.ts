import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

/*
 * jsdom has no display value for <wbr> and treats it as a block, so accessible names and descriptions would get a space
 * at every break hint ("did= did:plc:abc"). Browsers compute it as inline and read the value whole (checked in
 * Chromium): give jsdom the browser's value.
 */
const wbr = document.createElement('style');
wbr.textContent = 'wbr { display: inline; }';
document.head.appendChild(wbr);

afterEach(() => cleanup());
