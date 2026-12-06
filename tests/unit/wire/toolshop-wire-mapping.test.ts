import { describe, expect, test } from 'vitest';

import { toAddCartItemWire, toRegisterUserWire } from '../../../src/api/wire/toolshop-wire-mapping';
import { CustomerBuilder } from '../../../src/data/customer-builder';

describe('wire mapping', () => {
  test('a new customer becomes the registration body, field by field', () => {
    const customer = new CustomerBuilder()
      .withFirstName('Ada')
      .withLastName('Lovelace')
      .withEmail('ada@example.com')
      .withPassword('Secret-Password-1')
      .build();

    expect(toRegisterUserWire(customer)).toEqual({
      first_name: 'Ada',
      last_name: 'Lovelace',
      email: 'ada@example.com',
      password: 'Secret-Password-1',
      dob: '1990-01-15',
      phone: '0123456789',
      address: {
        street: 'Test Street',
        house_number: '1',
        city: 'Testville',
        state: 'Test State',
        country: 'NL',
        postal_code: '1234AB',
      },
    });
  });

  test('a cart item becomes product_id and quantity', () => {
    expect(toAddCartItemWire('product-1', 3)).toEqual({ product_id: 'product-1', quantity: 3 });
  });
});
