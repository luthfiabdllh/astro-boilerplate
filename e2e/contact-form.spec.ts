import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const form = (page: Page, heading: string) => page.getByRole('form', { name: heading });

async function fill(
  page: Page,
  { name = 'Ani Lestari', message = 'Kami ingin demo Nimbus untuk tim produk.' } = {},
) {
  await page.getByLabel('Nama', { exact: true }).fill(name);
  await page.getByLabel('Email kerja').fill('ani@example.test');
  await page.getByLabel('Pesan', { exact: true }).fill(message);
  await page.getByRole('checkbox').check();
}

test.describe('contact form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?utm_source=newsletter#kontak');
  });

  test('shows localized errors and focuses the first invalid field', async ({ page }) => {
    await page.getByRole('button', { name: 'Kirim pesan' }).click();
    await expect(page.getByText('Masukkan nama Anda (minimal 2 karakter).')).toBeVisible();
    await expect(page.getByText('Centang persetujuan untuk melanjutkan.')).toBeVisible();
    await expect(page.getByLabel('Nama', { exact: true })).toBeFocused();
    await expect(page.getByLabel('Nama', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  });

  test('sends a valid enquiry and confirms in place', async ({ page }) => {
    await fill(page);
    await page.getByRole('button', { name: 'Kirim pesan' }).click();
    await expect(page.getByTestId('contact-success')).toBeVisible();
    await expect(page.getByTestId('contact-success')).toContainText('Terima kasih!');
    // No field ever leaks into the URL
    expect(page.url()).not.toContain('ani%40example.test');
  });

  test('answers bots that fill the honeypot exactly like people', async ({ page }) => {
    await fill(page);
    await page.locator('input[name=website]').fill('https://spam.example', { force: true });
    await page.getByRole('button', { name: 'Kirim pesan' }).click();
    await expect(page.getByTestId('contact-success')).toBeVisible();
  });

  test('works in English', async ({ page }) => {
    await page.goto('/en#contact');
    await expect(form(page, 'Talk to our team')).toBeVisible();
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('Tick the box to continue.')).toBeVisible();
  });
});
