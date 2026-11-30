import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

const wbr = document.createElement('style');
wbr.textContent = 'wbr { display: inline; }';
document.head.appendChild(wbr);

afterEach(() => cleanup());
