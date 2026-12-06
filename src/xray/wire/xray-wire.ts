/** The sign in body exactly as Xray Cloud's interface names its fields (docs/decisions/0008). */
export interface XrayAuthenticationBody {
  readonly client_id: string;
  readonly client_secret: string;
}

export function authenticationBody(clientId: string, clientSecret: string): XrayAuthenticationBody {
  return { client_id: clientId, client_secret: clientSecret };
}
