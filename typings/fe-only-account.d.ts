declare type AccessToken = {
  access_token: string;
  token_type: string;
  expires_in: ?number;
};
declare type jwt = {
  email: string;
  LoginName: string;
  oid: string;
  exp: number;
  ["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]: Array<string>;
};
declare type LoginDetails = {
  AccessToken?: string;
  Expires?: number;
  RedirectUrl?: string;
  CodeVerifier?: string;
  LoginName?: string;
  Roles?: Array<string>;
};
