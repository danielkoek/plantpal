export class KeyValueError extends Error {
  /**
   * @param {string | undefined} message
   */
  constructor(message, status = 500) {
    super(message);
    // see: typescriptlang.org/docs/handbook/release-notes/typescript-2-2.html
    Object.setPrototypeOf(this, new.target.prototype); // restore prototype chain
    this.name = KeyValueError.name; // stack traces display correctly now
    this.status = status;
  }
  status;
}
export class MethodNotAllowedError extends KeyValueError {
  constructor(message = `Not a valid request method`, status = 405) {
    super(message, status);
  }
}
export class NotFoundError extends KeyValueError {
  constructor(message = `Not Found`, status = 404) {
    super(message, status);
  }
}
export class InternalError extends KeyValueError {
  constructor(message = `Internal Error in KV Asset Handler`, status = 500) {
    super(message, status);
  }
}
