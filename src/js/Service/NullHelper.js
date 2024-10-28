/**
 * @param {string|number|null|undefined} propertyValue
 * @returns {boolean}
 */
export const IsNotNull = propertyValue =>
  //!=null since we want this loosely parsed
  propertyValue !== "-" && propertyValue !== "" && propertyValue != null;

/**
 * @param {string|number} propertyValue
 * @returns {boolean}
 */
export const IsNull = propertyValue =>
  propertyValue === "-" || propertyValue === "" || propertyValue == null;
/**
 * @param {Array<string|number>} pv
 * @returns {boolean}
 */
export const IsAnyNull = pv => pv.some(x => IsNull(x));
/**
 * @param {Array<string|number>} pv
 * @returns {boolean}
 */
export const AreAllNull = pv => pv.every(x => IsNull(x));
