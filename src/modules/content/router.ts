import { Router } from 'express';
import { DEMO_BLOG_POSTS, getBlogPostBySlug } from '../../data/demoCatalog';
import { paginateItems } from '../../lib/catalog';
import { blogQuerySchema, contactFormSchema, slugParamSchema } from '../../schemas';
import { sendError, sendSuccess, validateBody, validateParams, validateQuery } from '../shared/http';

export const contentRouter = Router();

contentRouter.get('/blog', validateQuery(blogQuerySchema), (req, res) => {
  const query = res.locals.query as { page: number; limit: number; category?: string };
  const items = query.category
    ? DEMO_BLOG_POSTS.filter((post) => post.categorySlug === query.category)
    : DEMO_BLOG_POSTS;
  const paged = paginateItems(items, query.page, query.limit);
  sendSuccess(req, res, paged.items, 200, paged.pagination);
});

contentRouter.get('/blog/:slug', validateParams(slugParamSchema), (req, res) => {
  const { slug } = res.locals.params as { slug: string };
  const post = getBlogPostBySlug(slug);
  if (!post) {
    sendError(req, res, 404, 'POST_NOT_FOUND', `Blog post "${slug}" was not found.`);
    return;
  }
  sendSuccess(req, res, post);
});

contentRouter.post('/contact', validateBody(contactFormSchema), (req, res) => {
  // Phase 1 validates the payload and returns an acknowledgement without persisting to DB.
  sendSuccess(req, res, {
    accepted: true,
    note: 'Contact inquiry validated (Phase 1 preview — email dispatch not yet connected).',
  }, 202);
});
