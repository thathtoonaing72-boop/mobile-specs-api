
import axios from 'axios';
import * as cheerio from 'cheerio';
import { IPhoneListItem, ISearchResult } from '../types';
import { baseUrl } from '../server';

export async function getHtml(url: string): Promise<string> {
  try {
    const { data } = await axios.get(url, {
      timeout: 20000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept':
          'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://www.gsmarena.com/',
      },
    });

    return data;
  } catch (error: any) {
    console.error('GSMArena Request Failed:', {
      url,
      status: error.response?.status,
      message: error.message,
    });

    throw new Error(
      `GSMArena request failed (${error.response?.status || error.code || error.message})`
    );
  }
}

function parsePhoneList(html: string): IPhoneListItem[] {
  const $ = cheerio.load(html);
  const phones: IPhoneListItem[] = [];

  $('.makers ul li, .makers li').each((_, el) => {
    const link = $(el).find('a').first();
    const href = link.attr('href');

    if (!href) return;

    const slug = href
      .split('/')
      .pop()!
      .replace(/\.php.*$/, '');

    if (!slug) return;

    const name = $(el).find('span').text().trim() || link.text().trim();

    if (!name) return;

    phones.push({
      name,
      slug,
      imageUrl: $(el).find('img').attr('src'),
      detail_url: `/${slug}`,
    });
  });

  return phones;
}

export class ParserService {

  private async _parseStatsTable(
    captionText: string
  ): Promise<IPhoneListItem[]> {
    const html = await getHtml(`${baseUrl}/stats.php3`);
    const $ = cheerio.load(html);

    const topPhones: IPhoneListItem[] = [];

    const table = $('table').filter((_, el) => {
      return $(el).find('caption').text().includes(captionText);
    }).first();

    table.find('tr').each((index, el) => {
      const link = $(el).find('th a').first();
      const href = link.attr('href');

      if (!href) return;

      const slug = href
        .split('/')
        .pop()!
        .replace(/\.php.*$/, '');

      if (!slug) return;

      const hitsText = $(el)
        .find('td')
        .last()
        .prev()
        .text()
        .replace(/,/g, '');

      topPhones.push({
        rank: index + 1,
        name: link.text().trim(),
        slug,
        hits: parseInt(hitsText, 10) || 0,
        detail_url: `/${slug}`,
      });
    });

    return topPhones;
  }

  async getPhonesByBrand(
    brandSlug: string
  ): Promise<IPhoneListItem[]> {
    const slug = brandSlug.replace(/\.php$/, '');
    const html = await getHtml(`${baseUrl}/${slug}.php`);

    return parsePhoneList(html);
  }

  async getLatestPhones(): Promise<IPhoneListItem[]> {
    const html = await getHtml(`${baseUrl}/new.php3`);

    return parsePhoneList(html);
  }

  async getTopByInterest(): Promise<IPhoneListItem[]> {
    return this._parseStatsTable('By daily hits');
  }

  async getTopByFans(): Promise<IPhoneListItem[]> {
    return this._parseStatsTable('By total favorites');
  }

  async search(query: string): Promise<ISearchResult[]> {
    const encodedQuery = encodeURIComponent(query.trim());

    const url =
      `${baseUrl}/results.php3?sQuickSearch=yes&sName=${encodedQuery}`;

    console.log('Searching GSMArena:', url);

    const html = await getHtml(url);
    const phones = parsePhoneList(html);

    return phones.map((phone) => ({
      name: phone.name,
      slug: phone.slug,
      imageUrl: phone.imageUrl,
      detail_url: phone.detail_url,
    }));
  }
}
