/**
 * @interface
 */
export class Manager {
  regexToTest;
  /**
   * @param {RegExp} regexToTest url to check
   * */
  constructor(regexToTest) {
    this.regexToTest = regexToTest;
  }
  /**
   * @param {Request} _request
   * @param {Env} _env
   * @returns {Promise<Response>} - Response object
   */
  // eslint-disable-next-line no-unused-vars
  async handle(_request, _env) {
    return new Response("Base manager used", { status: 500 });
  }
  /**
   * check if the url is needed for this manager.
   * @param {URL} url url to check
   * @returns {boolean} It does need to be proxied
   */
  test(url) {
    if (this.regexToTest) return this.regexToTest.test(url.pathname);
    else return true;
  }
}
