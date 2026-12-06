import type { NewCustomer } from '../toolshop-api-client';
import type { AddCartItemWire, RegisterUserWire } from './toolshop-wire';

/** Turns a domain customer (camelCase) into the registration body the API expects (snake_case). */
export function toRegisterUserWire(customer: NewCustomer): RegisterUserWire {
  return {
    first_name: customer.firstName,
    last_name: customer.lastName,
    email: customer.email,
    password: customer.password,
    dob: customer.dateOfBirth,
    phone: customer.phone,
    address: {
      street: customer.address.street,
      house_number: customer.address.houseNumber,
      city: customer.address.city,
      state: customer.address.state,
      country: customer.address.country,
      postal_code: customer.address.postalCode,
    },
  };
}

export function toAddCartItemWire(productId: string, quantity: number): AddCartItemWire {
  return { product_id: productId, quantity };
}
