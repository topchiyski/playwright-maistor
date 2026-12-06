import { describe, expect, test } from 'vitest';

import { CustomerBuilder, testEmailDomain } from '../../src/data/customer-builder';
import type { RandomSource } from '../../src/data/random-source';

/** A random source that walks a fixed sequence, so the builder's output is predictable. */
function sequenceSource(numbers: readonly number[]): RandomSource {
  let position = 0;
  return {
    nextBelow: (limit) => {
      const value = numbers[position % numbers.length] ?? 0;
      position += 1;
      return value % limit;
    },
  };
}

describe('CustomerBuilder', () => {
  test('makes an example.com address by default', () => {
    const customer = new CustomerBuilder().build();

    expect(customer.email).toMatch(new RegExp(`^customer\\.[a-z0-9]{12}@${testEmailDomain.replace('.', '\\.')}$`));
  });

  test('makes a password that meets the site rule', () => {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const password = new CustomerBuilder().build().password;

      expect(password).toHaveLength(12);
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/\d/);
      expect(password).toMatch(/[!@#$%^*_+=?]/);
    }
  });

  test('makes a different address and password each time', () => {
    const first = new CustomerBuilder().build();
    const second = new CustomerBuilder().build();

    expect(first.email).not.toBe(second.email);
    expect(first.password).not.toBe(second.password);
  });

  test('is predictable with a fixed random source', () => {
    const first = new CustomerBuilder(sequenceSource([3, 1, 4, 1, 5, 9])).build();
    const second = new CustomerBuilder(sequenceSource([3, 1, 4, 1, 5, 9])).build();

    expect(first).toEqual(second);
  });

  test('changes only what a test asks for', () => {
    const customer = new CustomerBuilder()
      .withFirstName('Ada')
      .withLastName('Lovelace')
      .withEmail('ada@example.com')
      .withPassword('Secret-Password-1')
      .withDateOfBirth('1985-12-10')
      .build();

    expect(customer).toEqual(
      expect.objectContaining({
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        password: 'Secret-Password-1',
        dateOfBirth: '1985-12-10',
      }),
    );
    expect(customer.address.country).toBe('NL');
  });
});
