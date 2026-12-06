/**
 * Typed configuration, read once from environment variables and checked at start.
 * A missing or malformed value fails with a plain message that names the variable.
 */

export interface AdministratorCredentials {
  readonly email: string;
  readonly password: string;
}

export interface FrameworkConfiguration {
  /** The sample site's web address, for example https://practicesoftwaretesting.com */
  readonly siteAddress: URL;
  /** The sample site's API address, for example https://api.practicesoftwaretesting.com */
  readonly apiAddress: URL;
  /** The documented demo administrator, used only to delete test accounts. Undefined when not set. */
  readonly administrator: AdministratorCredentials | undefined;
}

export type EnvironmentVariables = Readonly<Record<string, string | undefined>>;

export const defaultSiteAddress = 'https://practicesoftwaretesting.com';
export const defaultApiAddress = 'https://api.practicesoftwaretesting.com';

export class ConfigurationError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

function readOptionalText(variables: EnvironmentVariables, name: string): string | undefined {
  const value = variables[name]?.trim();
  return value === undefined || value === '' ? undefined : value;
}

function readAddress(variables: EnvironmentVariables, name: string, fallback: string): URL {
  const text = readOptionalText(variables, name) ?? fallback;
  let address: URL;
  try {
    address = new URL(text);
  } catch {
    throw new ConfigurationError(`${name} must be a full web address such as ${fallback}, but it is "${text}".`);
  }
  if (address.protocol !== 'https:' && address.protocol !== 'http:') {
    throw new ConfigurationError(`${name} must start with https:// or http://, but it is "${text}".`);
  }
  return address;
}

function readAdministrator(variables: EnvironmentVariables): AdministratorCredentials | undefined {
  const email = readOptionalText(variables, 'TOOLSHOP_ADMIN_EMAIL');
  const password = readOptionalText(variables, 'TOOLSHOP_ADMIN_PASSWORD');
  if (email === undefined && password === undefined) {
    return undefined;
  }
  if (email === undefined || password === undefined) {
    throw new ConfigurationError(
      'Set both TOOLSHOP_ADMIN_EMAIL and TOOLSHOP_ADMIN_PASSWORD, or neither. Only one of them is set.',
    );
  }
  if (!email.includes('@')) {
    throw new ConfigurationError('TOOLSHOP_ADMIN_EMAIL must be an email address.');
  }
  return { email, password };
}

/** Reads and checks the configuration. Pass `process.env` in real runs and a plain object in unit tests. */
export function readConfiguration(variables: EnvironmentVariables): FrameworkConfiguration {
  return {
    siteAddress: readAddress(variables, 'TOOLSHOP_BASE_URL', defaultSiteAddress),
    apiAddress: readAddress(variables, 'TOOLSHOP_API_URL', defaultApiAddress),
    administrator: readAdministrator(variables),
  };
}
