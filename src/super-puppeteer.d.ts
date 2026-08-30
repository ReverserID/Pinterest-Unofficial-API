/**
 * Ambient declaration for the OPTIONAL `super-puppeteer` dependency.
 *
 * The package is plain JS with no types and is only installed when users
 * opt into browser-driven login (`client.auth.loginWithPuppeteer`). This
 * declaration keeps the SDK typechecking without it present and documents
 * the small surface we consume.
 */

declare module "super-puppeteer" {
  export interface SuperPuppeteerLaunchOptions {
    headless?: boolean;
    proxy?: string;
    forceQuicOn?: string[];
    stealth?: {
      webrtc?: boolean;
      extraEvasions?: unknown[];
    };
    puppeteer?: Record<string, unknown>;
    launcher?: unknown;
    [key: string]: unknown;
  }

  export interface SuperPuppeteerPage {
    goto(
      url: string,
      opts?: { waitUntil?: string; timeout?: number },
    ): Promise<unknown>;
    type(
      selector: string,
      value: string,
      opts?: { delay?: number },
    ): Promise<void>;
    click(selector: string): Promise<void>;
    cookies(): Promise<Array<{ name: string; value: string }>>;
    waitForSelector(
      selector: string,
      opts?: { timeout?: number },
    ): Promise<unknown>;
    /** Returns an element handle or null when nothing matches. */
    $(selector: string): Promise<unknown | null>;
    [key: string]: unknown;
  }

  export interface SuperPuppeteerBrowser {
    close(): Promise<void>;
    [key: string]: unknown;
  }

  export interface SuperPuppeteerLaunchResult {
    browser: SuperPuppeteerBrowser;
    page: SuperPuppeteerPage;
  }

  export function launch(
    opts?: SuperPuppeteerLaunchOptions,
  ): Promise<SuperPuppeteerLaunchResult>;
  export function launchStealth(
    opts?: SuperPuppeteerLaunchOptions,
  ): Promise<SuperPuppeteerLaunchResult>;
  export function connect(
    wsEndpoint: string,
    opts?: { launcher?: unknown },
  ): Promise<SuperPuppeteerBrowser>;
  export function applyStealth(
    page: unknown,
    opts?: Record<string, unknown>,
  ): Promise<void>;
}