import type { NewCustomer } from '../api/toolshop-api-client';
import { cryptoRandomSource, pickCharacters, type RandomSource } from './random-source';

const lowerCaseLetters = 'abcdefghijkmnopqrstuvwxyz';
const upperCaseLetters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const digits = '23456789';
const symbols = '!@#$%^*_+=?';

/** Test accounts always use example.com, a domain reserved for examples (RFC 2606). */
export const testEmailDomain = 'example.com';

/**
 * Builds a new customer with safe defaults: a made-up example.com address and a random password
 * that meets the site's rule (upper case, lower case, digit and symbol, at least 8 characters).
 * Change only what a test cares about: `new CustomerBuilder().withFirstName('Ada').build()`.
 */
export class CustomerBuilder {
  readonly #random: RandomSource;
  #firstName = 'Test';
  #lastName = 'Customer';
  #email: string | undefined;
  #password: string | undefined;
  #dateOfBirth = '1990-01-15';

  public constructor(random: RandomSource = cryptoRandomSource) {
    this.#random = random;
  }

  public withFirstName(firstName: string): this {
    this.#firstName = firstName;
    return this;
  }

  public withLastName(lastName: string): this {
    this.#lastName = lastName;
    return this;
  }

  public withEmail(email: string): this {
    this.#email = email;
    return this;
  }

  public withPassword(password: string): this {
    this.#password = password;
    return this;
  }

  public withDateOfBirth(dateOfBirth: string): this {
    this.#dateOfBirth = dateOfBirth;
    return this;
  }

  public build(): NewCustomer {
    return {
      firstName: this.#firstName,
      lastName: this.#lastName,
      email: this.#email ?? this.#makeEmail(),
      password: this.#password ?? this.#makePassword(),
      dateOfBirth: this.#dateOfBirth,
      phone: '0123456789',
      address: {
        street: 'Test Street',
        houseNumber: '1',
        city: 'Testville',
        state: 'Test State',
        country: 'NL',
        postalCode: '1234AB',
      },
    };
  }

  #makeEmail(): string {
    return `customer.${pickCharacters(this.#random, lowerCaseLetters + digits, 12)}@${testEmailDomain}`;
  }

  #makePassword(): string {
    const required = [
      pickCharacters(this.#random, upperCaseLetters, 2),
      pickCharacters(this.#random, lowerCaseLetters, 6),
      pickCharacters(this.#random, digits, 2),
      pickCharacters(this.#random, symbols, 2),
    ].join('');
    return this.#shuffle(required);
  }

  #shuffle(text: string): string {
    const characters = Array.from(text);
    for (let index = characters.length - 1; index > 0; index -= 1) {
      const swapIndex = this.#random.nextBelow(index + 1);
      const current = characters[index] ?? '';
      characters[index] = characters[swapIndex] ?? '';
      characters[swapIndex] = current;
    }
    return characters.join('');
  }
}
