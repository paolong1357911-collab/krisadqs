import { describe, expect, it, vi } from 'vitest';
import { preferredSteamCover, steamPortraitUrl } from '../lib/steam-cover';
describe('Steam portrait cover fallback', () => {
  it('uses the 600x900 library portrait for a valid app', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response('image', {headers:{'content-type':'image/jpeg'}}));
    const url = 'https://cdn.akamai.steamstatic.com/steam/apps/1245620/library_600x900.jpg';
    expect(steamPortraitUrl('1245620')).toBe(url);
    expect(await preferredSteamCover('1245620','https://example.com/header.jpg',request)).toBe(url);
  });
  it('uses the full header when the portrait is missing', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response('', {status:404}));
    expect(await preferredSteamCover('1245620','https://example.com/header.jpg',request)).toBe('https://example.com/header.jpg');
  });
  it('uses the header on failed or non-image responses', async () => {
    const request = vi.fn<typeof fetch>().mockRejectedValue(new Error('network'));
    expect(await preferredSteamCover('1245620','header',request)).toBe('header');
    request.mockResolvedValue(new Response('<html>',{headers:{'content-type':'text/html'}}));
    expect(await preferredSteamCover('1245620','header',request)).toBe('header');
  });
});
