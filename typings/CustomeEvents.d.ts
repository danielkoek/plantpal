declare type CustomNotificationDetail = {
  type: string; // good, warning, error
  title: string;
  description: Array<string>; // what to display
};
declare interface CustomChangeEvent<T extends EventTarget> extends Event {
  target: T;
}
declare interface KeyboardEvent<T extends EventTarget> extends KeyboardEvent {
  target: T;
}
