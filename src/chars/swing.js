// Hair, straps and coats that swing: swing-core.js (there is how to call it) with the page's three.js. On a second processor core: swing-far.js.
import * as THREE from 'three';
import { makeSwing } from './swing-core.js';

export const { addSwing, createSwing } = makeSwing(THREE);
