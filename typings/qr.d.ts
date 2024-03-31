/**
 * @typedef {Object} vOption
 * @property {string} text - QRCode link data
 * @property {number} width - default 256
 * @property {number} height - default 256
 * @property {number} typeNumber
 * @property {boolean} useSVG - useSVG or not
 * @property {string} colorDark - "#000000"
 * @property {string} colorLight - "#ffffff"
 * @property {number} correctLevel - [L|M|Q|H]
 */

declare type vOption = {
  text: string;
  width: number;
  height: number;
  useSVG: boolean;
  colorDark: string;
  colorLight: string;
  correctLevel: number;
};
