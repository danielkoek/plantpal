/**
 * Gets the item given the key
 * @param {string} key - Under what name is the item stored
 * @returns {any | null} Item found
 */
export const getSessionData = key => {
  if (!sessionStorage) return null;
  let data = sessionStorage.getItem(key);
  if (data == null) return null;
  try {
    let jsonObject = JSON.parse(data);
    return jsonObject;
  } catch (e) {
    console.warn(key);
    console.warn(data);
    console.warn(e);
    console.warn("Removing data");
    removeSessionData(key);
  }
  return null;
};
/**
 * Removes the item given the key
 * @param {string} key - Under what name is the item stored
 */
export const removeSessionData = key => {
  if (!sessionStorage) return null;
  sessionStorage.removeItem(key);
};
/**
 * Sets a object into local storage, it will always override
 * @param {string} key - key to store it in
 * @param { object} toSet - the object you want to save
 */
export const setSessionData = (key, toSet) => {
  if (!sessionStorage || toSet == null) return;
  sessionStorage.setItem(key, JSON.stringify(toSet));
};
/**
 * Gets the item given the key
 * @param {string} key - Under what name is the item stored
 * @returns {any | null} Item found
 */
export const getLocalStorage = key => {
  if (!localStorage) return null;
  let data = localStorage.getItem(key);
  if (data == null) return null;
  try {
    return JSON.parse(data);
  } catch (e) {
    console.warn(key);
    console.warn(data);
    console.warn(e);
    console.warn("Removing data");
    removeLocalStorage(key);
  }
  return null;
};
/**
 * Removes the item given the key
 * @param {string} key - Under what name is the item stored
 */
export const removeLocalStorage = key => {
  if (!localStorage) return null;
  localStorage.removeItem(key);
};
/**
 * Sets a object into local storage, it will always override
 * @param {string} key - key to store it in
 * @param { object} toSet - the object you want to save
 */
export const setLocalStorage = (key, toSet) => {
  if (!localStorage) return;
  localStorage.setItem(key, JSON.stringify(toSet));
};
