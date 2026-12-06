/**
 * Wire types: the API's JSON exactly as the OpenAPI description names it (snake_case).
 * Only this folder may use snake_case. The client turns these into camelCase domain types.
 * Source: https://api.practicesoftwaretesting.com/docs?api-docs.json ("Toolshop API" 5.0.0)
 */

export interface RegisterUserWire {
  readonly first_name: string;
  readonly last_name: string;
  readonly email: string;
  readonly password: string;
  readonly dob: string;
  readonly phone: string;
  readonly address: {
    readonly street: string;
    readonly house_number: string;
    readonly city: string;
    readonly state: string;
    readonly country: string;
    readonly postal_code: string;
  };
}

export interface LoginWire {
  readonly email: string;
  readonly password: string;
}

export interface AddCartItemWire {
  readonly product_id: string;
  readonly quantity: number;
}
