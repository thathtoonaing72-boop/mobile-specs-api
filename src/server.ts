
import Fastify from 'fastify';
import { ParserService } from './parser/parser.service';
import { getPhoneDetails } from './parser/parser.phone-details';
import { getBrands } from './parser/parser.brands';

export const baseUrl = 'https://www.gsmarena.com';

const server = Fastify({
  logger: true,
});

const parserService = new ParserService();

// API Home
server.get('/', async () => {
  return {
    status: true,
    name: 'Mobile Specs API',
    source: 'GSMArena',
    endpoints: [
      '/brands',
      '/brands/:brandSlug',
      '/latest',
      '/top-by-interest',
      '/top-by-fans',
      '/search?query=Redmi%209A',
      '/:slug',
    ],
  };
});

// Get all brands
server.get('/brands', async (request, reply) => {
  try {
    const data = await getBrands();

    return {
      status: true,
      count: Object.keys(data).length,
      data,
    };
  } catch (error: any) {
    request.log.error(error);

    return reply.status(502).send({
      status: false,
      error: 'Unable to retrieve brands from GSMArena',
      message: error.message,
    });
  }
});

// Get phones by brand
server.get('/brands/:brandSlug', async (request, reply) => {
  try {
    const { brandSlug } = request.params as {
      brandSlug: string;
    };

    if (!brandSlug) {
      return reply.status(400).send({
        status: false,
        error: 'Brand slug is required',
      });
    }

    const data = await parserService.getPhonesByBrand(brandSlug);

    return {
      status: true,
      count: data.length,
      data,
    };
  } catch (error: any) {
    request.log.error(error);

    return reply.status(502).send({
      status: false,
      error: 'Unable to retrieve brand phones',
      message: error.message,
    });
  }
});

// Get latest phones
server.get('/latest', async (request, reply) => {
  try {
    const data = await parserService.getLatestPhones();

    return {
      status: true,
      count: data.length,
      data,
    };
  } catch (error: any) {
    request.log.error(error);

    return reply.status(502).send({
      status: false,
      error: 'Unable to retrieve latest phones',
      message: error.message,
    });
  }
});

// Top phones by interest
server.get('/top-by-interest', async (request, reply) => {
  try {
    const data = await parserService.getTopByInterest();

    return {
      status: true,
      count: data.length,
      data,
    };
  } catch (error: any) {
    request.log.error(error);

    return reply.status(502).send({
      status: false,
      error: 'Unable to retrieve top phones by interest',
      message: error.message,
    });
  }
});

// Top phones by fans
server.get('/top-by-fans', async (request, reply) => {
  try {
    const data = await parserService.getTopByFans();

    return {
      status: true,
      count: data.length,
      data,
    };
  } catch (error: any) {
    request.log.error(error);

    return reply.status(502).send({
      status: false,
      error: 'Unable to retrieve top phones by fans',
      message: error.message,
    });
  }
});

// Search phones
server.get('/search', async (request, reply) => {
  try {
    const { query } = request.query as {
      query?: string;
    };

    if (!query || !query.trim()) {
      return reply.status(400).send({
        status: false,
        error: 'Query parameter is required',
      });
    }

    const data = await parserService.search(query.trim());

    return {
      status: true,
      count: data.length,
      data,
    };
  } catch (error: any) {
    request.log.error(error);

    return reply.status(502).send({
      status: false,
      error: 'Phone search failed',
      message: error.message,
    });
  }
});

// Get phone details
server.get('/:slug', async (request, reply) => {
  try {
    const { slug } = request.params as {
      slug: string;
    };

    if (
      !slug ||
      slug.includes('.') ||
      slug.includes('/')
    ) {
      return reply.status(404).send({
        status: false,
        error: 'Valid phone slug is required',
      });
    }

    const data = await getPhoneDetails(slug);

    return {
      status: true,
      data,
    };
  } catch (error: any) {
    request.log.error(error);

    return reply.status(502).send({
      status: false,
      error: 'Unable to retrieve phone details',
      message: error.message,
    });
  }
});

// Start server
const start = async () => {
  try {
    const port = Number(process.env.PORT) || 4000;

    await server.listen({
      port,
      host: '0.0.0.0',
    });

    server.log.info(`Mobile Specs API running on port ${port}`);
  } catch (error) {
    server.log.error(error);
    process.exit(1);
  }
};

start();
