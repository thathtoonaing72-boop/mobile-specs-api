
import { IBrandDetails } from "../types";
import { getHtml } from "./parser.service";
import * as cheerio from "cheerio";
import { baseUrl } from "../server";

export async function getBrands(): Promise<Record<string, IBrandDetails>> {
  const url = `${baseUrl}/makers.php3`;

  const html = await getHtml(url);
  const $ = cheerio.load(html);

  const brands: Record<string, IBrandDetails> = {};

  // Search brand links across different possible page structures
  $("a[href$='.php']").each((_, element) => {
    const link = $(element);
    const href = link.attr("href");

    if (!href) return;

    // Accept only GSMArena brand pages
    const match = href.match(/([a-z0-9-]+-phones-(\d+))\.php$/i);

    if (!match) return;

    const brandSlug = match[1];
    const brandId = Number(match[2]);

    // Get brand name without the device count span
    const nameElement = link.clone();
    nameElement.find("span").remove();

    const brandName = nameElement.text().trim();

    if (!brandName || !brandId || !brandSlug) return;

    // Extract device count
    const countText = link.find("span").text();
    const countMatch = countText.match(/[\d,]+/);
    const deviceCount = countMatch
      ? Number(countMatch[0].replace(/,/g, ""))
      : 0;

    // Prevent duplicate brands
    if (brands[brandName]) return;

    brands[brandName] = {
      brand_id: brandId,
      brand_slug: brandSlug,
      device_count: deviceCount,
      detail_url: `/brands/${brandSlug}`,
    };
  });

  // Do not silently return an empty list
  if (Object.keys(brands).length === 0) {
    const pageTitle = $("title").text().trim();

    throw new Error(
      `No GSMArena brands found. Page title: "${pageTitle}". ` +
      "The website HTML may have changed or access may be blocked."
    );
  }

  return brands;
}
