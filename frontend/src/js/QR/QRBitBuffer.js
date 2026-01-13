export default class QRBitBuffer {
  /**
   * @type {number[]}
   */
  buffer = [];
  length = 0;
  /**
   * @param {number} index
   */
  get(index) {
    var bufIndex = Math.floor(index / 8);
    return ((this.buffer[bufIndex] >>> (7 - (index % 8))) & 1) == 1;
  }
  /**
   * @param {number} num
   * @param {number} length
   */
  put(num, length) {
    for (var i = 0; i < length; i++) {
      this.putBit(((num >>> (length - i - 1)) & 1) == 1);
    }
  }
  getLengthInBits() {
    return this.length;
  }
  /**
   * @param {boolean} bit
   */
  putBit(bit) {
    var bufIndex = Math.floor(this.length / 8);
    if (this.buffer.length <= bufIndex) {
      this.buffer.push(0);
    }
    if (bit) {
      this.buffer[bufIndex] |= 0x80 >>> (this.length % 8);
    }
    this.length++;
  }
}
