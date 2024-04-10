/**
 * @param {string} str
 * @returns {Uint8Array}
 */
export const decodeBase64Url = str => {
  return decodeBase64(str.replace(/_|-/g, m => ({ _: "/", "-": "+" })[m] ?? m));
};

/**
 * Description placeholder
 * @date 4/10/2024 - 7:09:31 PM
 *
 * @param {ArrayBufferLike} buf
 * @returns {string}
 */
export const encodeBase64Url = buf =>
  encodeBase64(buf).replace(/\/|\+/g, m => ({ "/": "_", "+": "-" })[m] ?? m);

/**
 * This approach is written in MDN.
 * btoa does not support utf-8 characters. So we need a little bit hack.
 * @param {ArrayBufferLike} buf
 * @returns {string}
 */
export const encodeBase64 = buf => {
  let binary = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0, len = bytes.length; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

/**
 * atob does not support utf-8 characters. So we need a little bit hack.
 * @param {string} str
 * @returns {Uint8Array}
 */
export const decodeBase64 = str => {
  const binary = atob(str);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  const half = binary.length / 2;
  for (let i = 0, j = binary.length - 1; i <= half; i++, j--) {
    bytes[i] = binary.charCodeAt(i);
    bytes[j] = binary.charCodeAt(j);
  }
  return bytes;
};
