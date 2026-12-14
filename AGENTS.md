# Architecture

- Keep the original single-page community site unchanged; implement Wrapped as standalone React routes without the site navbar or footer.
- Store Wrapped chapter content, participants, attendance, personalities, and matches in Lovable Cloud with RLS; expose personal attendance only through verified-email access.
- Keep administrator authorization in `public.user_roles` and check it through `public.has_role`; never trust client-provided role claims.
- Generate Instagram Story summaries with the browser Canvas API so sharing works without another backend service.
