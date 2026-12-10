import { describe, expect, it } from "vitest";

import { xboxQueryVariants } from '../xbox';
describe('xboxQueryVariants', () => {
  it('añade «the» y el prefijo de consultas largas', () => {
    expect(xboxQueryVariants('hades')).toEqual(['hades', 'the hades']);
    expect(xboxQueryVariants('the witcher 3')).toEqual(['the witcher 3']);
    expect(xboxQueryVariants('red dead redemption 2')).toEqual(['red dead redemption 2', 'the red dead redemption 2', 'red dead']);
  });
});
