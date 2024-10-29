import QRMath from "./QRMath.js";
export default class QRPolynomial {
  // @ts-ignore
  constructor(num, shift) {
    this.qrMath = new QRMath();
    if (num.length == undefined) {
      throw new Error(num.length + "/" + shift);
    }
    var offset = 0;
    while (offset < num.length && num[offset] == 0) {
      offset++;
    }
    this.num = new Array(num.length - offset + shift);
    for (var i = 0; i < num.length - offset; i++) {
      this.num[i] = num[i + offset];
    }
  }
  /**
   * @param {number} index
   */
  get(index) {
    return this.num[index];
  }
  getLength() {
    return this.num.length;
  }
  /**
   * @param {{ getLength: () => number; get: (arg0: number) => any; }} e
   * @returns {QRPolynomial}
   */
  multiply(e) {
    var num = new Array(this.getLength() + e.getLength() - 1);
    for (var i = 0; i < this.getLength(); i++) {
      for (var j = 0; j < e.getLength(); j++) {
        num[i + j] ^= this.qrMath.gexp(
          this.qrMath.glog(this.get(i)) + this.qrMath.glog(e.get(j))
        );
      }
    }
    return new QRPolynomial(num, 0);
  }
  /**
   * @param {{ getLength: () => number; get: (arg0: number) => any; }} e
   * @returns {QRPolynomial}
   */
  mod(e) {
    if (this.getLength() - e.getLength() < 0) {
      return this;
    }
    var ratio = this.qrMath.glog(this.get(0)) - this.qrMath.glog(e.get(0));
    var num = new Array(this.getLength());
    for (let i = 0; i < this.getLength(); i++) {
      num[i] = this.get(i);
    }
    for (let i = 0; i < e.getLength(); i++) {
      num[i] ^= this.qrMath.gexp(this.qrMath.glog(e.get(i)) + ratio);
    }
    return new QRPolynomial(num, 0).mod(e);
  }
}
