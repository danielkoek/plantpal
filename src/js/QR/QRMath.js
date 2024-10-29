export default class QRMath {
  constructor() {
    this.EXP_TABLE = new Array(256);
    this.LOG_TABLE = new Array(256);
    for (var i = 0; i < 8; i++) {
      this.EXP_TABLE[i] = 1 << i;
    }
    for (var ii = 8; ii < 256; ii++) {
      this.EXP_TABLE[ii] =
        this.EXP_TABLE[ii - 4] ^
        this.EXP_TABLE[ii - 5] ^
        this.EXP_TABLE[ii - 6] ^
        this.EXP_TABLE[ii - 8];
    }
    for (var iii = 0; iii < 255; iii++) {
      this.LOG_TABLE[this.EXP_TABLE[iii]] = iii;
    }
  }
  /**
   * @param { number} n
   */
  glog(n) {
    if (n < 1) {
      throw new Error("glog(" + n + ")");
    }
    return this.LOG_TABLE[n];
  }
  /**
   * @param {number} n
   */
  gexp(n) {
    while (n < 0) {
      n += 255;
    }
    while (n >= 256) {
      n -= 255;
    }
    return this.EXP_TABLE[n];
  }
}
