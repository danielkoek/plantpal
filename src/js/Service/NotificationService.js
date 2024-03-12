/**
 * Show a error
 * @param {string} error - what is the error to display
 * @param {string | null} title - optional title
 */
export const showError = (error, title = null) => {
  const notification = [];
  notification.push(error);
  sentNotification("error", notification, title);
};
/**
 * Show a warning
 * @param {string} warning - what is the warning to display
 * @param {string| null} title - optional title
 */
export const showWarning = (warning, title = null) => {
  const notification = [];
  notification.push(warning);
  sentNotification("warning", notification, title);
};
/**
 * Show information
 * @param {string} info - what is the information to display
 * @param {string |  null} title -  optional title
 */
export const showInfo = (info, title = null) => {
  const notification = [];
  notification.push(info);
  sentNotification("good", notification, title);
};
/**
 * Show details
 * @param {Array<string>} details - details to display
 * @param {string |  null} title - optional title
 */
export const showArrayOfErrors = (details, title = null) => {
  sentNotification("error", details, title);
};
/**
 * Show details
 * @param {Array<string>} details - details to display
 * @param {string |  null} title - optional title
 */
export const showArrayOfInfos = (details, title = null) => {
  sentNotification("good", details, title);
};
/**
 * @param {string} type - the type of notification
 * @param {Array<string>} description - text to display
 * @param {string |  null} title - text to display
 */
const sentNotification = (type, description, title) => {
  /**
   * @type {CustomEvent<CustomNotificationDetail>}
   */
  let notification = new CustomEvent("notification", {
    detail: { type: type, description: description, title: title ?? "" },
    bubbles: true,
    composed: true,
  });
  window.dispatchEvent(notification);
};
