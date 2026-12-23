/*
iPhone frame ported from Magic UI: https://magicui.design/docs/components/iphone

MIT License

Copyright (c) Magic UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const roundedRect = (x, y, width, height, radius) => {
  const right = x + width, bottom = y + height;
  const [a, b, c, d, e, f, g, h] = [1.5287, 1.0885, 0.8684, 0.6315, 0.3728, 0.1691, 0.0749, 0].map(r => r * radius);
  return [
    `M${x + a} ${y}H${right - a}`,
    `C${right - b} ${y} ${right - c} ${y + h} ${right - d} ${y + g}`,
    `C${right - e} ${y + f} ${right - f} ${y + e} ${right - g} ${y + d}`,
    `C${right} ${y + c} ${right} ${y + b} ${right} ${y + a}V${bottom - a}`,
    `C${right} ${bottom - b} ${right} ${bottom - c} ${right - g} ${bottom - d}`,
    `C${right - f} ${bottom - e} ${right - e} ${bottom - f} ${right - d} ${bottom - g}`,
    `C${right - c} ${bottom} ${right - b} ${bottom} ${right - a} ${bottom}H${x + a}`,
    `C${x + b} ${bottom} ${x + c} ${bottom} ${x + d} ${bottom - g}`,
    `C${x + e} ${bottom - f} ${x + f} ${bottom - e} ${x + g} ${bottom - d}`,
    `C${x} ${bottom - c} ${x} ${bottom - b} ${x} ${bottom - a}V${y + a}`,
    `C${x} ${y + b} ${x} ${y + c} ${x + g} ${y + d}`,
    `C${x + f} ${y + e} ${x + e} ${y + f} ${x + d} ${y + g}`,
    `C${x + c} ${y} ${x + b} ${y} ${x + a} ${y}Z`,
  ].join("");
};
const SCREEN = roundedRect(17, 15, 402, 874, 62);
const RIM = roundedRect(2.5, 1.5, 431, 901, 76) + roundedRect(11, 10, 414, 884, 67.5);
const BEZEL = roundedRect(7, 6, 422, 892, 71.5);

// Each phone needs its own gradient ids: a gradient inside a hidden phone would not paint.
const phoneFrame = id => `<svg class="frame" viewBox="0 0 436 904" fill="none" aria-hidden="true">
<defs><linearGradient id="${id}-rim" x2="0" y2="1"><stop stop-color="#c9c5bd"/><stop offset=".02" stop-color="#8b8780"/><stop offset=".055" stop-color="#efece6"/><stop offset=".15" stop-color="#a8a49c"/><stop offset=".5" stop-color="#8f8b83"/><stop offset=".88" stop-color="#aeaaa2"/><stop offset=".95" stop-color="#e6e3dc"/><stop offset=".985" stop-color="#7d7972"/><stop offset="1" stop-color="#b9b5ad"/></linearGradient>
<linearGradient id="${id}-key"><stop stop-color="#d6d2ca"/><stop offset=".4" stop-color="#a5a199"/><stop offset="1" stop-color="#66635d"/></linearGradient></defs>
<g fill="url(#${id}-key)" stroke="#6d6a64" stroke-width=".6"><rect x=".5" y="164" width="5" height="33" rx="1.5"/><rect x=".5" y="231" width="5" height="64" rx="1.5"/><rect x=".5" y="312" width="5" height="64" rx="1.5"/><rect x="430.5" y="262" width="5" height="104" rx="1.5" transform="rotate(180 433 314)"/></g>
<path d="${RIM}" fill="url(#${id}-rim)" fill-rule="evenodd" stroke="#77736c" stroke-width=".8"/>
<path d="M2.5 92h6M427.5 92h6M2.5 812h6M427.5 812h6" stroke="#6b6861" stroke-width="4" stroke-opacity=".7"/>
<path d="${BEZEL + SCREEN}" fill="#050506" fill-rule="evenodd"/><path d="${BEZEL}" stroke="#2c2b29" stroke-width="1.5"/>
<rect x="189" y="8" width="58" height="2" rx="1" fill="#1c1c1e"/><rect x="155" y="29" width="126" height="37" rx="18.5" fill="#000"/>
<circle cx="262" cy="47.5" r="7" fill="#0b0c13"/><circle cx="262" cy="47.5" r="4" fill="#121a2e"/><circle cx="260.6" cy="46" r="1.4" fill="#41517c"/></svg>`;

const STATUS = `<div class="status-bar" aria-hidden="true"><span>9:41</span><svg viewBox="0 0 78 14" fill="currentColor"><rect y="9" width="3.500" height="4" rx="1"/><rect x="5" y="6.500" width="3.500" height="6.500" rx="1"/><rect x="10" y="3.500" width="3.500" height="9.500" rx="1"/><rect x="15" y="1" width="3.500" height="12" rx="1"/><path d="M33 13l2.600-3.100a4 4 0 0 0-5.200 0z"/><path fill="none" stroke="currentColor" stroke-width="1.900" d="M28 7.700a7.500 7.500 0 0 1 10 0M25.300 4.700a11.500 11.500 0 0 1 15.400 0"/><rect x="49" y="1" width="24" height="12" rx="3.600" fill="none" stroke="currentColor" opacity=".45"/><rect x="51" y="3" width="20" height="8" rx="2"/><path d="M74.500 5v4a2.200 2.200 0 0 0 0-4z" opacity=".5"/></svg></div>`;

/** Wraps an element in a phone. The screen inside is always 402 x 874 and scales with the frame. */
function putInPhone(content, id) {
  const phone = document.createElement("div");
  phone.className = "iphone";
  phone.innerHTML = `<div class="screen-area"><div class="screen">${STATUS}<i class="home" aria-hidden="true"></i></div></div>${phoneFrame(id)}`;
  content.replaceWith(phone);
  phone.querySelector(".status-bar").after(content);
}
