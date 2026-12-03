import { inkOn } from './site-accent';
/* Text style for a button filled with a brand colour: dark text on light colours, white (from the CSS) otherwise. */
export const btnInk = (hex) => (/^#[0-9a-f]{6}$/i.test(hex || '') && inkOn(hex) !== '#ffffff' && inkOn(hex) !== '#fff' ? { color: inkOn(hex), textShadow: 'none' } : undefined);
