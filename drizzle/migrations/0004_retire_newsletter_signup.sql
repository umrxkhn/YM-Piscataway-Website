REVOKE ALL ON TABLE public.newsletter_subscribers FROM anon, authenticated;
DROP POLICY IF EXISTS "Anyone can subscribe" ON public.newsletter_subscribers;
DROP POLICY IF EXISTS "No public reads" ON public.newsletter_subscribers;
COMMENT ON TABLE public.newsletter_subscribers IS 'DEPRECATED: newsletter retired and replaced by static Our Merch section; no public signup or email service';